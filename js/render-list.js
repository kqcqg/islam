import { cloneTemplate, setRowState } from './dom.js';
import { formatCoords } from './format.js';

export function renderSelect(selectEl, items, getLabel, getValue, selectedValue) {
  selectEl.replaceChildren();
  items.forEach(function (item, idx) {
    const option = cloneTemplate('optionTemplate');
    option.textContent = getLabel(item, idx);
    option.value = String(getValue(item, idx));
    selectEl.appendChild(option);
  });
  if (selectedValue !== undefined) {
    selectEl.value = String(selectedValue);
  }
}

export function renderSavedLocations(container, locations, activeIdx, editingIdx) {
  container.replaceChildren();

  if (locations.length === 0) {
    container.appendChild(cloneTemplate('savedLocEmptyTemplate'));
    return;
  }

  locations.forEach(function (loc, idx) {
    const item = cloneTemplate(idx === activeIdx ? 'savedLocActiveTemplate' : 'savedLocTemplate');
    item.querySelector('[data-slot="name"]').textContent = loc.name;
    item.querySelector('[data-slot="coords"]').textContent = formatCoords(loc.lat, loc.lng);
    const editBtn = item.querySelector('[data-action="edit"]');
    const isEditing = idx === editingIdx;
    editBtn.dataset.idx = String(idx);
    editBtn.textContent = isEditing ? 'Editing' : 'Edit';
    editBtn.disabled = isEditing;
    editBtn.setAttribute('aria-label', (isEditing ? 'Editing ' : 'Edit ') + loc.name);
    const delBtn = item.querySelector('[data-action="delete"]');
    delBtn.dataset.idx = String(idx);
    delBtn.setAttribute('aria-label', 'Delete ' + loc.name);
    container.appendChild(item);
  });
}

export function renderSchedule(slotElements, prayerRows, values, nextKey) {
  Object.keys(values).forEach(function (id) {
    if (slotElements[id]) {
      slotElements[id].textContent = values[id];
    }
  });

  prayerRows.forEach(function (row) {
    setRowState(row, nextKey !== null && row.getAttribute('data-key') === nextKey);
  });
}
