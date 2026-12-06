const { spawn } = require('child_process');

const MAX_CACHE_ENTRIES = 30;
const REQUEST_TIMEOUT_MS = 15000;
const MAX_RESTARTS = 5;

const WORKER_SCRIPT = `
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and
  $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]

function Await-WinRt([object]$WinRtTask, [Type]$ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer

while ($true) {
  $line = [Console]::In.ReadLine()
  if ($null -eq $line) { break }
  if ([string]::IsNullOrWhiteSpace($line)) { continue }

  $req = $null
  $reqId = $null
  try {
    $req = $line | ConvertFrom-Json
    $reqId = $req.id
    $cmd = [string]$req.cmd

    if ($cmd -eq 'quit') {
      break
    }

    if ($cmd -eq 'listVoices') {
      $defaultVoice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::DefaultVoice
      $defaultId = if ($defaultVoice) { $defaultVoice.Id } else { '' }
      $all = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
      $list = @()
      foreach ($v in $all) {
        $lang = [string]$v.Language
        $list += [PSCustomObject]@{
          name = [string]$v.DisplayName
          lang = $lang
          nativeId = [string]$v.Id
          voiceURI = 'winrt:' + [string]$v.Id
          localService = $true
          default = ([string]$v.Id -eq $defaultId)
          isArabic = ($lang -match '^ar\\b')
          engine = 'winrt'
        }
      }
      $resp = [PSCustomObject]@{
        id = $reqId
        ok = $true
        voices = @($list)
      }
      [Console]::Out.WriteLine(($resp | ConvertTo-Json -Depth 4 -Compress))
      [Console]::Out.Flush()
      continue
    }

    if ($cmd -eq 'synthesize') {
      $text = [string]$req.text
      if ([string]::IsNullOrWhiteSpace($text)) {
        throw 'Empty text'
      }

      $all = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
      $voiceId = [string]$req.voiceId
      $chosen = $null
      if (-not [string]::IsNullOrWhiteSpace($voiceId)) {
        $chosen = $all | Where-Object { $_.Id -eq $voiceId } | Select-Object -First 1
      }
      if (-not $chosen) {
        $chosen = $all | Where-Object { $_.Language -match '^ar\\b' } | Select-Object -First 1
      }
      if (-not $chosen) {
        $chosen = $all | Select-Object -First 1
      }
      if ($chosen) {
        $synth.Voice = $chosen
      }

      $rate = 0.95
      if ($null -ne $req.rate) {
        $rate = [Math]::Max(0.5, [Math]::Min(2.0, [double]$req.rate))
      }
      try {
        $synth.Options.SpeakingRate = $rate
      } catch {
        # Some voices/OS builds may reject SpeakingRate
      }

      $stream = $null
      $reader = $null
      try {
        $stream = Await-WinRt ($synth.SynthesizeTextToStreamAsync($text)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
        $size = [uint32]$stream.Size
        $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
        $loaded = 0
        while ($loaded -lt $size) {
          $remaining = [uint32]($size - $loaded)
          $chunk = Await-WinRt ($reader.LoadAsync($remaining)) ([uint32])
          if ($chunk -eq 0) { break }
          $loaded += $chunk
        }
        $bytes = New-Object byte[] $loaded
        if ($loaded -gt 0) {
          $reader.ReadBytes($bytes)
        }
        $b64 = [Convert]::ToBase64String($bytes)
        $resp = [PSCustomObject]@{
          id = $reqId
          ok = $true
          mimeType = 'audio/wav'
          audioBase64 = $b64
        }
        [Console]::Out.WriteLine(($resp | ConvertTo-Json -Depth 3 -Compress))
        [Console]::Out.Flush()
      } finally {
        if ($reader) { try { $reader.Dispose() } catch {} }
        if ($stream) { try { $stream.Dispose() } catch {} }
      }
      continue
    }

    throw ("Unknown command: " + $cmd)
  } catch {
    $errResp = [PSCustomObject]@{
      id = $reqId
      ok = $false
      error = $_.Exception.Message
    }
    [Console]::Out.WriteLine(($errResp | ConvertTo-Json -Depth 3 -Compress))
    [Console]::Out.Flush()
  }
}

if ($synth) {
  try { $synth.Dispose() } catch {}
}
`;

function toAsciiJson(obj) {
  return JSON.stringify(obj).replace(/[\u007f-\uffff]/g, (ch) => {
    return '\\u' + ('0000' + ch.charCodeAt(0).toString(16)).slice(-4);
  });
}

class WindowsTtsService {
  constructor() {
    this.isSupported = process.platform === 'win32';
    this.proc = null;
    this.stdoutBuffer = '';
    this.nextId = 1;
    this.pending = new Map();
    this.cache = new Map();
    this.destroyed = false;
    this.restartCount = 0;
  }

  ensureWorker() {
    if (!this.isSupported || this.destroyed) {
      return null;
    }
    if (this.proc && !this.proc.killed && this.proc.exitCode === null) {
      return this.proc;
    }
    if (this.restartCount >= MAX_RESTARTS) {
      return null;
    }

    const encoded = Buffer.from(WORKER_SCRIPT, 'utf16le').toString('base64');
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      }
    );

    this.proc = child;
    this.stdoutBuffer = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      this.stdoutBuffer += chunk;
      let idx;
      while ((idx = this.stdoutBuffer.indexOf('\n')) !== -1) {
        const line = this.stdoutBuffer.slice(0, idx).trim();
        this.stdoutBuffer = this.stdoutBuffer.slice(idx + 1);
        if (!line) continue;
        this.handleLine(line);
      }
    });

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (errText) => {
      const msg = String(errText || '').trim();
      if (msg) {
        console.warn('[WindowsTtsService stderr]', msg);
      }
    });

    const rejectAllPending = (reason) => {
      for (const [id, entry] of this.pending.entries()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(reason));
        this.pending.delete(id);
      }
    };

    child.on('error', (err) => {
      if (this.proc === child) {
        this.proc = null;
      }
      this.restartCount += 1;
      rejectAllPending(err ? err.message : 'WinRT TTS worker error');
    });

    child.on('exit', (code) => {
      if (this.proc === child) {
        this.proc = null;
      }
      if (!this.destroyed) {
        this.restartCount += 1;
      }
      rejectAllPending(`WinRT TTS worker exited (code ${code})`);
    });

    return child;
  }

  handleLine(line) {
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      return;
    }
    const id = parsed && parsed.id;
    if (!id || !this.pending.has(id)) return;
    const entry = this.pending.get(id);
    this.pending.delete(id);
    clearTimeout(entry.timer);

    if (parsed.ok) {
      this.restartCount = 0;
      entry.resolve(parsed);
    } else {
      entry.reject(new Error(parsed.error || 'WinRT TTS command failed'));
    }
  }

  sendRequest(payload) {
    if (!this.isSupported) {
      return Promise.reject(new Error('WindowsTtsService is only supported on Windows'));
    }
    if (this.destroyed) {
      return Promise.reject(new Error('WindowsTtsService is destroyed'));
    }

    const child = this.ensureWorker();
    if (!child || !child.stdin || child.stdin.destroyed) {
      return Promise.reject(new Error('Unable to start WinRT TTS worker'));
    }

    const id = this.nextId++;
    const message = { ...payload, id };

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('WinRT TTS request timed out'));
        }
      }, REQUEST_TIMEOUT_MS);

      this.pending.set(id, { resolve, reject, timer });

      try {
        child.stdin.write(toAsciiJson(message) + '\n', 'utf8');
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  async listVoices() {
    if (!this.isSupported) return [];
    const res = await this.sendRequest({ cmd: 'listVoices' });
    const raw = Array.isArray(res.voices) ? res.voices : res.voices ? [res.voices] : [];
    return raw.map((v) => ({
      name: String(v.name || ''),
      lang: String(v.lang || ''),
      nativeId: String(v.nativeId || ''),
      voiceURI: String(v.voiceURI || `winrt:${v.nativeId || ''}`),
      localService: true,
      default: Boolean(v.default),
      isArabic: /^ar\b/i.test(String(v.lang || '')),
      engine: 'winrt',
    }));
  }

  async synthesize({ text, voiceId = '', rate = 0.95 }) {
    if (!this.isSupported) {
      throw new Error('WindowsTtsService is only supported on Windows');
    }
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      throw new Error('Cannot synthesize empty text');
    }

    const clampedRate = Math.max(0.5, Math.min(2.0, Number(rate) || 0.95));
    const cacheKey = `${voiceId || 'auto-ar'}|${clampedRate.toFixed(2)}|${cleanText}`;

    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      // Refresh LRU position
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, cached);
      return cached;
    }

    const res = await this.sendRequest({
      cmd: 'synthesize',
      text: cleanText,
      voiceId: String(voiceId || ''),
      rate: clampedRate,
    });

    if (!res.audioBase64) {
      throw new Error('WinRT TTS returned empty audio');
    }

    const buffer = Buffer.from(res.audioBase64, 'base64');
    this.cache.set(cacheKey, buffer);
    if (this.cache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
    return buffer;
  }

  destroy() {
    this.destroyed = true;
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(new Error('WindowsTtsService destroyed'));
      this.pending.delete(id);
    }
    const child = this.proc;
    this.proc = null;
    if (child && !child.killed) {
      try {
        if (child.stdin && !child.stdin.destroyed) {
          child.stdin.write(toAsciiJson({ id: 0, cmd: 'quit' }) + '\n', 'utf8');
          child.stdin.end();
        }
      } catch {
        // ignore
      }
      setTimeout(() => {
        try {
          if (!child.killed && child.exitCode === null) {
            child.kill();
          }
        } catch {
          // ignore
        }
      }, 400);
    }
  }
}

module.exports = { WindowsTtsService };
