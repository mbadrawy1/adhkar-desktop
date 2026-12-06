import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import LibraryPage from './pages/LibraryPage';
import NotificationSelectorPage from './pages/NotificationSelectorPage';
import PrayerTimesPage from './pages/PrayerTimesPage';
import CustomAdhkarPage from './pages/CustomAdhkarPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [appState, setAppState] = useState(null);
  const [cities, setCities] = useState([]);
  const [activePage, setActivePage] = useState('library');
  const [activeCategory, setActiveCategory] = useState('morning');

  const loadAll = useCallback(async () => {
    const [initial, cityList] = await Promise.all([
      window.adhkarAPI.getInitialState(),
      window.adhkarAPI.getCities(),
    ]);
    setAppState(initial);
    setCities(cityList || []);
  }, []);

  useEffect(() => {
    loadAll();

    const unsubState = window.adhkarAPI.onStateUpdated((nextState) => {
      setAppState(nextState);
    });

    const unsubVoices = window.adhkarAPI.onVoicesUpdated((voices) => {
      setAppState((prev) => (prev ? { ...prev, voices } : prev));
    });

    const unsubNavCat = window.adhkarAPI.onNavigateCategory((category) => {
      setActivePage('library');
      if (category) setActiveCategory(category);
    });

    const unsubReset = window.adhkarAPI.onProgressReset((dailyProgress) => {
      setAppState((prev) => (prev ? { ...prev, dailyProgress } : prev));
    });

    return () => {
      unsubState();
      unsubVoices();
      unsubNavCat();
      unsubReset();
    };
  }, [loadAll]);

  // Apply Dark/Light theme class to <html>
  const theme = appState?.settings?.theme || 'light';
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Refresh prayer schedule periodically so passed/next status stays accurate
  useEffect(() => {
    const timer = setInterval(async () => {
      const nextSchedule = await window.adhkarAPI.getPrayerSchedule();
      setAppState((prev) => (prev ? { ...prev, prayerSchedule: nextSchedule } : prev));
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const enabledPopupCount = useMemo(() => {
    if (!appState?.adhkar) return 0;
    return appState.adhkar.filter((x) => x.effectiveEnabledForPopup).length;
  }, [appState?.adhkar]);

  const isPaused = useMemo(() => {
    const p = appState?.schedulerState?.pausedUntil;
    if (p === 'indefinite') return true;
    if (typeof p === 'number' && Date.now() < p) return true;
    return false;
  }, [appState?.schedulerState]);

  if (!appState) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F7F5F0] text-emerald-800 dark:bg-[#0B1412] dark:text-emerald-200">
        <div className="text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
          <p className="text-sm font-bold">جاري تحميل أذكار...</p>
        </div>
      </div>
    );
  }

  const handleUpdateSettings = async (partial) => {
    await window.adhkarAPI.updateSettings(partial);
  };

  const handleDecrement = async (id) => {
    const nextProgress = await window.adhkarAPI.decrementProgress(id);
    setAppState((prev) => (prev ? { ...prev, dailyProgress: nextProgress } : prev));
  };

  const handleResetOne = async (id) => {
    const nextProgress = await window.adhkarAPI.resetDhikrProgress(id);
    setAppState((prev) => (prev ? { ...prev, dailyProgress: nextProgress } : prev));
  };

  const handleResetToday = async () => {
    const nextProgress = await window.adhkarAPI.resetTodayProgress();
    setAppState((prev) => (prev ? { ...prev, dailyProgress: nextProgress } : prev));
  };

  const handleToggleFavorite = async (id) => {
    const nextFavs = await window.adhkarAPI.toggleFavorite(id);
    setAppState((prev) => (prev ? { ...prev, favorites: nextFavs } : prev));
  };

  const handleSelectCustomAudio = async () => {
    const filePath = await window.adhkarAPI.selectAudioFile();
    if (filePath) {
      await handleUpdateSettings({ audio: { customAudioPath: filePath } });
    }
  };

  const handleSelectAdhanFile = async () => {
    const filePath = await window.adhkarAPI.selectAudioFile();
    if (filePath) {
      await handleUpdateSettings({ prayer: { customAdhanPath: filePath } });
    }
  };

  return (
    <div dir="rtl" className="islamic-pattern-bg flex h-screen w-screen overflow-hidden bg-[#F7F5F0] text-[#14201C] dark:bg-[#0B1412] dark:text-[#ECF4F1]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        enabledPopupCount={enabledPopupCount}
        isPaused={isPaused}
        onResume={() => window.adhkarAPI.resumeScheduler()}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          prayerSchedule={appState.prayerSchedule}
          theme={theme}
          muted={Boolean(appState.settings?.audio?.muted)}
          onToggleTheme={() =>
            handleUpdateSettings({ theme: theme === 'dark' ? 'light' : 'dark' })
          }
          onToggleMute={() =>
            handleUpdateSettings({
              audio: { muted: !appState.settings?.audio?.muted },
            })
          }
          onShowDhikrNow={() => window.adhkarAPI.showDhikrNow()}
          onGoToPrayer={() => setActivePage('prayer')}
        />

        <main className="flex-1 overflow-y-auto p-6">
          {activePage === 'library' && (
            <LibraryPage
              adhkar={appState.adhkar}
              favorites={appState.favorites}
              dailyProgress={appState.dailyProgress}
              fontSize={appState.settings?.fontSize || 21}
              activeCategory={activeCategory}
              onChangeCategory={setActiveCategory}
              prayerSchedule={appState.prayerSchedule}
              onDecrement={handleDecrement}
              onResetOne={handleResetOne}
              onResetToday={handleResetToday}
              onToggleFavorite={handleToggleFavorite}
              onSpeak={(text) => window.adhkarAPI.playDhikrTTS(text)}
              onOpenPrayerPage={() => setActivePage('prayer')}
            />
          )}

          {activePage === 'selector' && (
            <NotificationSelectorPage
              adhkar={appState.adhkar}
              onSetPopupSelection={(ids, enabled) =>
                window.adhkarAPI.setPopupSelection({ ids, enabled })
              }
              onQuickSelection={(mode) => window.adhkarAPI.applyQuickSelection(mode)}
              onTestNotification={() => window.adhkarAPI.testNotification()}
            />
          )}

          {activePage === 'prayer' && (
            <PrayerTimesPage
              prayerSchedule={appState.prayerSchedule}
              cities={cities}
              prayerSettings={appState.settings?.prayer}
              onUpdatePrayerSettings={(partial) =>
                handleUpdateSettings({ prayer: partial })
              }
              onSelectAdhanFile={handleSelectAdhanFile}
              onTestPrayerAlert={(key) => window.adhkarAPI.testPrayerAlert(key)}
            />
          )}

          {activePage === 'custom' && (
            <CustomAdhkarPage
              adhkar={appState.adhkar}
              onAddCustom={(item) => window.adhkarAPI.addCustomDhikr(item)}
              onUpdateCustom={(item) => window.adhkarAPI.updateCustomDhikr(item)}
              onDeleteCustom={(id) => window.adhkarAPI.deleteCustomDhikr(id)}
              onTogglePopup={(ids, enabled) =>
                window.adhkarAPI.setPopupSelection({ ids, enabled })
              }
              onSpeak={(text) => window.adhkarAPI.playDhikrTTS(text)}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              settings={appState.settings}
              voices={appState.voices}
              onUpdateSettings={handleUpdateSettings}
              onTestNotification={() => window.adhkarAPI.testNotification()}
              onRefreshVoices={() => window.adhkarAPI.refreshVoices()}
              onTestVoice={() => window.adhkarAPI.testVoice({})}
              onStopAudio={() => window.adhkarAPI.stopAudio()}
              onSelectCustomAudio={handleSelectCustomAudio}
              onOpenWindowsSpeechSettings={() =>
                window.adhkarAPI.openWindowsSpeechSettings()
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
