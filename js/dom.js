export function byId(id) {
  return document.getElementById(id);
}

export function cloneTemplate(id) {
  return byId(id).content.firstElementChild.cloneNode(true);
}

export function setRowState(row, isActive) {
  const tpl = cloneTemplate(isActive ? 'prayerRowActiveTemplate' : 'prayerRowTemplate');
  row.className = tpl.className;
  if (isActive) {
    row.setAttribute('aria-current', 'true');
  } else {
    row.removeAttribute('aria-current');
  }
}

export function syncTheme() {
  const media = window.matchMedia('(prefers-color-scheme: light)');
  function apply() {
    document.documentElement.setAttribute('data-bs-theme', media.matches ? 'light' : 'dark');
  }
  apply();
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', apply);
  }
}
