export function parseHashNumber(hash, max) {
  const num = parseInt(hash.slice(1), 10);
  return !Number.isNaN(num) && num >= 1 && num <= max ? num : null;
}

export function readHashNumber(max) {
  return parseHashNumber(window.location.hash, max);
}

export function writeHashNumber(num) {
  window.location.hash = String(num);
}

export function onHashNumber(getMax, callback) {
  window.addEventListener('hashchange', function () {
    const num = readHashNumber(getMax());
    if (num !== null) callback(num);
  });
}
