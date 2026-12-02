// Tiện ích tính toán mốc thời gian theo múi giờ Việt Nam (UTC+7 / Asia/Ho_Chi_Minh)
// Đảm bảo hệ thống luôn reset nhiệm vụ ngày đúng 00:00 đêm (24:00) giờ Việt Nam trên mọi thiết bị.

const VN_TZ = 'Asia/Ho_Chi_Minh';

export interface VnTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateKey: string; // YYYY-MM-DD
}

export function getVietnamTimeParts(date: Date = new Date()): VnTimeParts {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: VN_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
    const year = Number(get('year'));
    const month = Number(get('month'));
    const day = Number(get('day'));
    const rawHour = Number(get('hour'));
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number(get('minute'));
    const second = Number(get('second'));
    const dateKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { year, month, day, hour, minute, second, dateKey };
  } catch {
    // Fallback UTC+7 thủ công nếu môi trường thiếu Intl timeZone
    const vnMs = date.getTime() + 7 * 60 * 60 * 1000;
    const vnDate = new Date(vnMs);
    const year = vnDate.getUTCFullYear();
    const month = vnDate.getUTCMonth() + 1;
    const day = vnDate.getUTCDate();
    const hour = vnDate.getUTCHours();
    const minute = vnDate.getUTCMinutes();
    const second = vnDate.getUTCSeconds();
    const dateKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { year, month, day, hour, minute, second, dateKey };
  }
}

export function getVietnamDateKey(date: Date = new Date()): string {
  return getVietnamTimeParts(date).dateKey;
}

export function getTimeUntilVietnamMidnight(date: Date = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  label: string;
} {
  const { hour, minute, second } = getVietnamTimeParts(date);
  const secondsPassedToday = hour * 3600 + minute * 60 + second;
  const totalSecondsInDay = 24 * 3600;
  const remaining = Math.max(0, totalSecondsInDay - secondsPassedToday);
  const hours = Math.floor(remaining / 3600) % 24;
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  return {
    hours,
    minutes,
    seconds,
    label: `Reset 00:00 (VN) — Còn ${hours}g ${minutes}p`,
  };
}

export function getVietnamEndOfDayIso(date: Date = new Date()): string {
  const { year, month, day } = getVietnamTimeParts(date);
  // 23:59:59.999 UTC+7 tương ứng -7 giờ ở UTC
  const utcMs = Date.UTC(year, month - 1, day, 23 - 7, 59, 59, 999);
  return new Date(utcMs).toISOString();
}
