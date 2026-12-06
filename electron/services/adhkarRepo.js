const fs = require('fs');
const path = require('path');

function stripTashkeel(text) {
  return String(text || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
}

class AdhkarRepo {
  constructor(store, dataPath = null) {
    this.store = store;
    this.dataPath = dataPath || path.join(__dirname, '../../src/data/adhkar.json');
    this.builtInAdhkar = this.loadBuiltIn();
  }

  loadBuiltIn() {
    try {
      const raw = fs.readFileSync(this.dataPath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error('Failed to load built-in adhkar.json:', err);
      return [];
    }
  }

  getAllAdhkar() {
    const data = this.store.getData();
    const overrides = data.popupOverrides || {};
    const customList = Array.isArray(data.customAdhkar) ? data.customAdhkar : [];

    const combined = [
      ...this.builtInAdhkar.map((item) => ({
        ...item,
        isCustom: false,
      })),
      ...customList.map((item) => ({
        ...item,
        category: 'custom',
        isCustom: true,
      })),
    ];

    return combined.map((item) => {
      const effectiveEnabled =
        Object.prototype.hasOwnProperty.call(overrides, item.id)
          ? Boolean(overrides[item.id])
          : Boolean(item.enabledForPopup);
      return {
        ...item,
        effectiveEnabledForPopup: effectiveEnabled,
      };
    });
  }

  getEnabledPopupAdhkar() {
    return this.getAllAdhkar().filter((item) => item.effectiveEnabledForPopup);
  }

  setPopupEnabled(ids, enabled) {
    const data = this.store.getData();
    const overrides = { ...(data.popupOverrides || {}) };
    for (const id of ids) {
      overrides[id] = Boolean(enabled);
    }
    data.popupOverrides = overrides;
    this.store.save();
    return this.getAllAdhkar();
  }

  applyQuickSelection(mode) {
    const all = this.getAllAdhkar();
    const data = this.store.getData();
    const overrides = { ...(data.popupOverrides || {}) };

    if (mode === 'all') {
      for (const item of all) {
        overrides[item.id] = true;
      }
    } else if (mode === 'none') {
      for (const item of all) {
        overrides[item.id] = false;
      }
    } else if (mode === 'short') {
      for (const item of all) {
        const cleanLen = stripTashkeel(item.text).trim().length;
        overrides[item.id] = cleanLen <= 115;
      }
    }

    data.popupOverrides = overrides;
    this.store.save();
    return this.getAllAdhkar();
  }

  addCustomDhikr(payload) {
    const data = this.store.getData();
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newItem = {
      id,
      category: 'custom',
      title: String(payload.title || 'ذكر مخصص').trim(),
      text: String(payload.text || '').trim(),
      count: Math.max(1, Math.min(1000, Number(payload.count) || 1)),
      virtue: String(payload.virtue || '').trim(),
      enabledForPopup: payload.enabledForPopup !== false,
      isCustom: true,
    };
    data.customAdhkar = [newItem, ...(data.customAdhkar || [])];
    data.popupOverrides = {
      ...(data.popupOverrides || {}),
      [id]: newItem.enabledForPopup,
    };
    this.store.save();
    return newItem;
  }

  updateCustomDhikr(payload) {
    const data = this.store.getData();
    const list = data.customAdhkar || [];
    const idx = list.findIndex((item) => item.id === payload.id);
    if (idx === -1) return null;
    const updated = {
      ...list[idx],
      title: String(payload.title || list[idx].title).trim(),
      text: String(payload.text || list[idx].text).trim(),
      count: Math.max(1, Math.min(1000, Number(payload.count) || 1)),
      virtue: String(payload.virtue ?? list[idx].virtue).trim(),
      enabledForPopup:
        payload.enabledForPopup !== undefined
          ? Boolean(payload.enabledForPopup)
          : list[idx].enabledForPopup,
    };
    list[idx] = updated;
    data.customAdhkar = list;
    if (payload.enabledForPopup !== undefined) {
      data.popupOverrides = {
        ...(data.popupOverrides || {}),
        [updated.id]: updated.enabledForPopup,
      };
    }
    this.store.save();
    return updated;
  }

  deleteCustomDhikr(id) {
    const data = this.store.getData();
    data.customAdhkar = (data.customAdhkar || []).filter((item) => item.id !== id);
    if (data.popupOverrides && Object.prototype.hasOwnProperty.call(data.popupOverrides, id)) {
      delete data.popupOverrides[id];
    }
    if (Array.isArray(data.favorites)) {
      data.favorites = data.favorites.filter((fid) => fid !== id);
    }
    if (data.dailyProgress && data.dailyProgress.counts) {
      delete data.dailyProgress.counts[id];
    }
    this.store.save();
    return true;
  }
}

module.exports = {
  AdhkarRepo,
  stripTashkeel,
};
