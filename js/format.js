export function formatRelativeTime(diffMs) {
  const totalMinutes = Math.floor(Math.max(0, diffMs) / 60000);
  if (totalMinutes === 0) return 'now';

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return 'in ' + minutes + 'm';
  if (minutes === 0) return 'in ' + hours + 'h';
  return 'in ' + hours + 'h ' + minutes + 'm';
}

export function formatCoords(lat, lng) {
  return Number(lat).toFixed(4) + ', ' + Number(lng).toFixed(4);
}

export function formatRukuLabel(rukuNumber, isDone) {
  return isDone ? rukuNumber + ' Done' : String(rukuNumber);
}

export function splitWords(text) {
  return text.trim().split(/\s+/).filter(Boolean);
}
