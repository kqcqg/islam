import { formatRelativeTime } from './format.js';
import { getDateParts, getDayTimes } from './solar.js';

export function getNextPrayer(data, nowTs) {
  const timeline = [
    { key: 'midnight', name: 'Midnight', ts: data.midnight.yesterdayTs },
    { key: 'qiyam', name: 'Qiyam', ts: data.qiyam.yesterdayTs },
    { key: 'fajr', name: 'Fajr', ts: data.fajr.todayTs },
    { key: 'sunrise', name: 'Sunrise', ts: data.sunrise.todayTs },
    { key: 'dhuhr', name: 'Dhuhr', ts: data.dhuhr.todayTs },
    { key: 'asr', name: 'Asr', ts: data.asr.hanafiTs },
    { key: 'sunset', name: 'Sunset', ts: data.sunset.todayTs },
    { key: 'isha', name: 'Isha', ts: data.isha.todayTs },
    { key: 'midnight', name: 'Midnight', ts: data.midnight.todayTs },
    { key: 'qiyam', name: 'Qiyam', ts: data.qiyam.todayTs },
    { key: 'fajr', name: 'Fajr', ts: data.fajr.tomorrowTs },
    { key: 'sunrise', name: 'Sunrise', ts: data.sunrise.tomorrowTs }
  ];

  const validEvents = timeline.filter(function (event) {
    return Number.isFinite(event.ts);
  });
  if (validEvents.length === 0) {
    return { nextKey: null, text: 'Times unavailable' };
  }

  const nextEvent = validEvents.find(function (event) {
    return event.ts > nowTs;
  }) || validEvents[validEvents.length - 1];

  const relativeTime = formatRelativeTime(Math.max(0, nextEvent.ts - nowTs));
  const text = relativeTime === 'now'
    ? nextEvent.name + ' now'
    : nextEvent.name + ' ' + relativeTime;

  return { nextKey: nextEvent.key, text: text };
}

export function getDailyPrayerData(location, now, sunCalc = globalThis.SunCalc) {
  const timezone = location.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const lat = Number(location.lat);
  const lng = Number(location.lng);
  const { year, month, day } = getDateParts(now, timezone);

  const todayDate = new Date(Date.UTC(year, month, day, 12, 0, 0));
  const yesterdayDate = new Date(Date.UTC(year, month, day - 1, 12, 0, 0));
  const tomorrowDate = new Date(Date.UTC(year, month, day + 1, 12, 0, 0));

  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit'
  });

  const today = getDayTimes(lat, lng, todayDate, timeFormatter, sunCalc);
  const yesterday = getDayTimes(lat, lng, yesterdayDate, timeFormatter, sunCalc);
  const tomorrow = getDayTimes(lat, lng, tomorrowDate, timeFormatter, sunCalc);

  return {
    fajr: {
      today: today.fajr.text,
      todayTs: today.fajr.ts,
      tomorrow: tomorrow.fajr.text,
      tomorrowTs: tomorrow.fajr.ts
    },
    sunrise: {
      today: today.sunrise.text,
      todayTs: today.sunrise.ts,
      tomorrow: tomorrow.sunrise.text,
      tomorrowTs: tomorrow.sunrise.ts
    },
    dhuhr: {
      today: today.dhuhr.text,
      todayTs: today.dhuhr.ts
    },
    asr: {
      standard: today.asrStd.text,
      hanafi: today.asrHanafi.text,
      hanafiTs: today.asrHanafi.ts
    },
    sunset: {
      today: today.sunset.text,
      todayTs: today.sunset.ts
    },
    isha: {
      today: today.isha.text,
      todayTs: today.isha.ts
    },
    midnight: {
      yesterday: yesterday.midnight.text,
      yesterdayTs: yesterday.midnight.ts,
      today: today.midnight.text,
      todayTs: today.midnight.ts
    },
    qiyam: {
      yesterday: yesterday.qiyam.text,
      yesterdayTs: yesterday.qiyam.ts,
      today: today.qiyam.text,
      todayTs: today.qiyam.ts
    }
  };
}
