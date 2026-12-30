function extractDateParts(formatter, date) {
  const parts = formatter.formatToParts(date);
  const result = {};
  for (let i = 0; i < parts.length; i++) {
    result[parts[i].type] = Number(parts[i].value);
  }
  return result;
}

export function getDateParts(dateObj, timezone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });
  const parts = extractDateParts(formatter, dateObj);
  return { year: parts.year, month: parts.month - 1, day: parts.day };
}

export function findAsrTime(lat, lng, noon, sunset, shadowFactor, sunCalc = globalThis.SunCalc) {
  if (!(noon instanceof Date) || !(sunset instanceof Date)) return null;
  const noonAlt = sunCalc.getPosition(noon, lat, lng).altitude;
  if (!Number.isFinite(noonAlt) || noonAlt <= 0) return null;
  const targetAlt = Math.atan(1 / (shadowFactor + 1 / Math.tan(noonAlt)));
  let lo = noon.getTime();
  let hi = sunset.getTime();
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (sunCalc.getPosition(new Date(mid), lat, lng).altitude > targetAlt) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return new Date((lo + hi) / 2);
}

export function getDayTimes(lat, lng, date, timeFormatter, sunCalc = globalThis.SunCalc) {
  const times = sunCalc.getTimes(date, lat, lng);
  const nextDate = new Date(date.getTime() + 86400000);
  const nextTimes = sunCalc.getTimes(nextDate, lat, lng);
  const sunsetTs = times.sunset instanceof Date ? times.sunset.getTime() : NaN;
  const nextFajrTs = nextTimes.nightEnd instanceof Date ? nextTimes.nightEnd.getTime() : NaN;
  const nightMs = nextFajrTs - sunsetTs;
  const midnight = Number.isFinite(nightMs) ? new Date(sunsetTs + nightMs / 2) : null;
  const qiyam = Number.isFinite(nightMs) ? new Date(sunsetTs + (nightMs * 2) / 3) : null;
  const asrStd = findAsrTime(lat, lng, times.solarNoon, times.sunset, 1, sunCalc);
  const asrHanafi = findAsrTime(lat, lng, times.solarNoon, times.sunset, 2, sunCalc);

  function toSlot(d) {
    if (!(d instanceof Date) || Number.isNaN(d.getTime())) {
      return { text: '', ts: NaN };
    }
    return { text: timeFormatter.format(d), ts: d.getTime() };
  }

  return {
    fajr: toSlot(times.nightEnd),
    sunrise: toSlot(times.sunrise),
    dhuhr: toSlot(times.solarNoon),
    asrStd: toSlot(asrStd),
    asrHanafi: toSlot(asrHanafi),
    sunset: toSlot(times.sunset),
    isha: toSlot(times.night),
    midnight: toSlot(midnight),
    qiyam: toSlot(qiyam)
  };
}
