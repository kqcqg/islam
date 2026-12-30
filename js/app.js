import { readJson, writeJson, readStorage, writeStorage, clampIndex } from './storage.js';
import { formatRukuLabel } from './format.js';
import { getDailyPrayerData, getNextPrayer } from './schedule.js';
import { byId, cloneTemplate, syncTheme } from './dom.js';
import { createWordPlayer } from './audio.js';
import { fetchJson } from './fetch.js';
import { readHashNumber, writeHashNumber, onHashNumber } from './router.js';
import { requestCoords } from './geo.js';
import { renderSelect, renderSavedLocations, renderSchedule } from './render-list.js';
import { renderVerses, renderTafsirs, renderWords } from './render-text.js';

function initNamaz() {
  if (!window.SunCalc || typeof window.SunCalc.getTimes !== 'function') return;

  const KEY_LOCS = 'praytime_user_locations';
  const KEY_ACTIVE = 'praytime_active_loc_idx';
  const SLOT_IDS = [
    'fajrToday', 'fajrTomorrow',
    'sunriseToday', 'sunriseTomorrow',
    'dhuhrToday',
    'asrStd', 'asrHanafi',
    'sunsetToday',
    'ishaToday',
    'midnightYesterday', 'midnightToday',
    'qiyamYesterday', 'qiyamToday'
  ];

  const storedLocations = readJson(KEY_LOCS, []);
  const locations = Array.isArray(storedLocations) ? storedLocations : [];
  let activeIdx = clampIndex(readStorage(KEY_ACTIVE), locations.length);
  let editingIdx = null;

  const locationSelect = byId('locationSelect');
  const statusTimeDiffEl = byId('statusTimeDiff');
  const locationPanel = byId('locationPanel');
  const openLocModalBtn = byId('openLocModal');
  const addLocationForm = byId('addLocationForm');
  const savedLocationsList = byId('savedLocationsList');
  const useGpsBtn = byId('useGpsBtn');
  const locNameInput = byId('locName');
  const locLatInput = byId('locLat');
  const locLngInput = byId('locLng');
  const locFormTitle = byId('locFormTitle');
  const clearLocBtn = byId('clearLocBtn');
  const cancelEditBtn = byId('cancelEditBtn');
  const saveLocBtn = byId('saveLocBtn');
  const prayerRows = Array.from(byId('prayerList').querySelectorAll('[data-key]'));

  const slotElements = {};
  SLOT_IDS.forEach(function (id) {
    slotElements[id] = byId(id);
  });

  function saveLocations() {
    writeJson(KEY_LOCS, locations);
    writeStorage(KEY_ACTIVE, activeIdx);
  }

  function setupSelect() {
    if (locations.length === 0) {
      renderSelect(locationSelect, ['No location'], function (x) { return x; }, function () { return ''; });
      locationSelect.disabled = true;
      openLocModalBtn.textContent = 'Add';
      return;
    }

    locationSelect.disabled = false;
    openLocModalBtn.textContent = 'Edit';
    renderSelect(locationSelect, locations, function (loc) { return loc.name; }, function (_, idx) { return idx; }, activeIdx);
  }

  function render() {
    const activeLoc = locations[activeIdx];
    if (!activeLoc) {
      statusTimeDiffEl.textContent = 'Set location to view times';
      const empty = {};
      SLOT_IDS.forEach(function (id) { empty[id] = ''; });
      renderSchedule(slotElements, prayerRows, empty, null);
      return;
    }

    const now = new Date();
    const data = getDailyPrayerData(activeLoc, now);
    const nextInfo = getNextPrayer(data, now.getTime());

    statusTimeDiffEl.textContent = nextInfo.text;
    renderSchedule(slotElements, prayerRows, {
      fajrToday: data.fajr.today,
      fajrTomorrow: data.fajr.tomorrow,
      sunriseToday: data.sunrise.today,
      sunriseTomorrow: data.sunrise.tomorrow,
      dhuhrToday: data.dhuhr.today,
      asrStd: data.asr.standard,
      asrHanafi: data.asr.hanafi,
      sunsetToday: data.sunset.today,
      ishaToday: data.isha.today,
      midnightYesterday: data.midnight.yesterday,
      midnightToday: data.midnight.today,
      qiyamYesterday: data.qiyam.yesterday,
      qiyamToday: data.qiyam.today
    }, nextInfo.nextKey);
  }

  function flashGpsButton(message) {
    useGpsBtn.textContent = message;
    setTimeout(function () {
      useGpsBtn.textContent = 'Use GPS';
    }, 2000);
  }

  function syncFormMode() {
    const isEditing = editingIdx !== null && locations[editingIdx];
    locFormTitle.textContent = isEditing ? 'Editing: ' + locations[editingIdx].name : 'Add Location';
    cancelEditBtn.disabled = !isEditing;
    saveLocBtn.textContent = isEditing ? 'Save' : 'Add';
  }

  function resetLocationForm() {
    editingIdx = null;
    addLocationForm.reset();
    syncFormMode();
  }

  function refreshSavedList() {
    renderSavedLocations(savedLocationsList, locations, activeIdx, editingIdx);
  }

  clearLocBtn.addEventListener('click', function () {
    addLocationForm.reset();
    locNameInput.focus();
  });

  cancelEditBtn.addEventListener('click', function () {
    resetLocationForm();
    refreshSavedList();
  });

  locationPanel.addEventListener('show.bs.modal', function () {
    resetLocationForm();
    refreshSavedList();
  });

  locationSelect.addEventListener('change', function (event) {
    if (locations.length === 0) return;
    activeIdx = clampIndex(event.target.value, locations.length);
    saveLocations();
    render();
  });

  savedLocationsList.addEventListener('click', function (event) {
    const editBtn = event.target.closest('[data-action="edit"]');
    if (editBtn) {
      const idx = parseInt(editBtn.dataset.idx, 10);
      const loc = locations[idx];
      if (!loc) return;
      editingIdx = idx;
      locNameInput.value = loc.name;
      locLatInput.value = loc.lat;
      locLngInput.value = loc.lng;
      syncFormMode();
      refreshSavedList();
      addLocationForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      locNameInput.focus();
      return;
    }

    const delBtn = event.target.closest('[data-action="delete"]');
    if (!delBtn) return;

    const delIdx = parseInt(delBtn.dataset.idx, 10);
    locations.splice(delIdx, 1);
    if (editingIdx === delIdx) {
      resetLocationForm();
    } else if (editingIdx !== null && delIdx < editingIdx) {
      editingIdx -= 1;
      syncFormMode();
    }
    activeIdx = clampIndex(activeIdx, locations.length);
    saveLocations();
    setupSelect();
    refreshSavedList();
    render();
  });

  useGpsBtn.addEventListener('click', function () {
    useGpsBtn.textContent = 'Detecting...';
    requestCoords(
      function (lat, lng) {
        locLatInput.value = lat;
        locLngInput.value = lng;
        if (!locNameInput.value) locNameInput.value = 'GPS Location';
        useGpsBtn.textContent = 'Use GPS';
      },
      flashGpsButton
    );
  });

  addLocationForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const name = locNameInput.value.trim();
    const lat = parseFloat(locLatInput.value);
    const lng = parseFloat(locLngInput.value);
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const entry = {
      name: name,
      lat: Math.max(-90, Math.min(90, lat)),
      lng: Math.max(-180, Math.min(180, lng)),
      timezone: timezone
    };
    if (editingIdx !== null && locations[editingIdx]) {
      locations[editingIdx] = entry;
      activeIdx = editingIdx;
    } else {
      locations.push(entry);
      activeIdx = locations.length - 1;
    }
    saveLocations();

    resetLocationForm();
    setupSelect();
    refreshSavedList();
    render();
  });

  setupSelect();
  render();
  setInterval(render, 10000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') render();
  });
}

function initQuran() {
  const KEY_CURRENT = 'quran_current_ruku';
  const KEY_COMPLETED = 'quran_completed_rukus';
  const DEFAULT_TOTAL = 558;

  const storedCompleted = readJson(KEY_COMPLETED, []);
  const completed = new Set(Array.isArray(storedCompleted) ? storedCompleted : []);
  let rukus = [];
  const player = createWordPlayer();

  const prevBtn = byId('prevBtn');
  const nextBtn = byId('nextBtn');
  const rukuSelect = byId('rukuSelect');
  const markCompleteBtn = byId('markCompleteBtn');
  const portionHeader = byId('portionHeader');
  const versesList = byId('versesList');
  const translationCard = byId('translationCard');
  const translationBody = byId('translationBody');
  const tafsirCard = byId('tafsirCard');
  const tafsirBody = byId('tafsirBody');

  function getTotal() {
    return rukus.length > 0 ? rukus.length : DEFAULT_TOTAL;
  }

  function getInitialRuku() {
    const fromHash = readHashNumber(getTotal());
    if (fromHash !== null) return fromHash;
    const saved = parseInt(readStorage(KEY_CURRENT), 10);
    return !Number.isNaN(saved) && saved >= 1 && saved <= DEFAULT_TOTAL ? saved : 1;
  }

  let currentRuku = getInitialRuku();

  function updateControls() {
    rukuSelect.value = String(currentRuku);
    prevBtn.disabled = currentRuku <= 1;
    nextBtn.disabled = currentRuku >= getTotal();

    const isDone = completed.has(currentRuku);
    const btnTpl = cloneTemplate(isDone ? 'markBtnActiveTemplate' : 'markBtnTemplate');
    markCompleteBtn.className = btnTpl.className;
    markCompleteBtn.setAttribute('aria-pressed', String(isDone));

    Array.from(rukuSelect.options).forEach(function (option) {
      const rukuData = rukus[parseInt(option.value, 10) - 1];
      if (rukuData) {
        option.textContent = formatRukuLabel(rukuData.ruku_number, completed.has(rukuData.ruku_number));
      }
    });
  }

  function goToRuku(num, skipHashUpdate) {
    player.pause();
    currentRuku = Math.max(1, Math.min(getTotal(), Number.isFinite(num) ? num : 1));
    writeStorage(KEY_CURRENT, currentRuku);
    if (!skipHashUpdate) writeHashNumber(currentRuku);

    if (rukus.length > 0) {
      const ruku = rukus[currentRuku - 1];
      portionHeader.textContent = ruku.header_text;
      renderVerses(versesList, translationBody, ruku.verses);
      translationCard.hidden = translationBody.children.length === 0;
      renderTafsirs(tafsirBody, ruku.tafsirs);
      tafsirCard.hidden = tafsirBody.children.length === 0;
      updateControls();
      window.scrollTo(0, 0);
    }
  }

  prevBtn.addEventListener('click', function () { goToRuku(currentRuku - 1); });
  nextBtn.addEventListener('click', function () { goToRuku(currentRuku + 1); });
  rukuSelect.addEventListener('change', function (event) { goToRuku(parseInt(event.target.value, 10)); });

  markCompleteBtn.addEventListener('click', function () {
    if (completed.has(currentRuku)) {
      completed.delete(currentRuku);
    } else {
      completed.add(currentRuku);
    }
    writeJson(KEY_COMPLETED, Array.from(completed));
    updateControls();
  });

  versesList.addEventListener('click', function (event) {
    const element = event.target.closest('[data-audio]');
    if (element) player.play(element);
  });

  onHashNumber(getTotal, function (hashNum) {
    if (hashNum !== currentRuku) goToRuku(hashNum, true);
  });

  fetchJson('../asset/data-quran.json').then(function (data) {
    rukus = data;
    renderSelect(
      rukuSelect,
      rukus,
      function (ruku) { return formatRukuLabel(ruku.ruku_number, completed.has(ruku.ruku_number)); },
      function (ruku) { return ruku.ruku_number; }
    );
    goToRuku(currentRuku);
  });
}

function initDua() {
  const KEY_ACTIVE = 'dua-active-index';
  const KEY_COUNTS = 'dua-counts';
  const selectEl = byId('duaPicker');
  const titleEl = byId('duaTitle');
  const arabicEl = byId('duaArabic');
  const translationEl = byId('duaTranslation');
  const countBtn = byId('duaCountBtn');
  const countEl = byId('duaCount');
  const resetBtn = byId('duaResetBtn');
  const storedCounts = readJson(KEY_COUNTS, {});
  const counts = storedCounts && typeof storedCounts === 'object' ? storedCounts : {};
  let items = [];
  let activeIdx = 0;

  function updateCount() {
    countEl.textContent = String(counts[activeIdx] || 0);
  }

  function renderDua(index) {
    const item = items[index];
    activeIdx = index;
    titleEl.textContent = item.section_title_text;
    renderWords(arabicEl, item.arabic_prayer_text);
    translationEl.textContent = item.english_translation_text;
    updateCount();
  }

  countBtn.addEventListener('click', function () {
    counts[activeIdx] = (counts[activeIdx] || 0) + 1;
    writeJson(KEY_COUNTS, counts);
    updateCount();
  });

  resetBtn.addEventListener('click', function () {
    counts[activeIdx] = 0;
    writeJson(KEY_COUNTS, counts);
    updateCount();
  });

  fetchJson('../asset/data-dua.json').then(function (data) {
    items = data;
    const initialIdx = clampIndex(readStorage(KEY_ACTIVE), items.length);
    renderSelect(selectEl, items, function (item) { return item.section_title_text; }, function (_, idx) { return idx; }, initialIdx);
    renderDua(initialIdx);

    selectEl.addEventListener('change', function (event) {
      const idx = clampIndex(event.target.value, items.length);
      writeStorage(KEY_ACTIVE, idx);
      renderDua(idx);
    });
  });
}

function init() {
  syncTheme();
  const page = document.body.dataset.page;
  if (page === 'namaz') initNamaz();
  if (page === 'quran') initQuran();
  if (page === 'dua') initDua();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
