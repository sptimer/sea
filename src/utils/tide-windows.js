const WINDOW_BEFORE_MIN = 90;
const WINDOW_AFTER_MIN = 30;

// 把 "HH:MM" + "YYYY-MM-DD" 解析为本地（+08:00）时间的 Date 对象。
// 烟台位于 UTC+8，潮汐表给的是本地时间。我们显式构造 ISO 字符串带 +08:00 偏移。
function parseLocalDateTime(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr}:00+08:00`);
}

function addMinutes(date, mins) {
  return new Date(date.getTime() + mins * 60_000);
}

export function computeTideWindows(tides, dateStr) {
  return tides
    .filter((t) => t.type === 'low')
    .map((low) => {
      const lowAt = parseLocalDateTime(dateStr, low.time);
      return {
        start: addMinutes(lowAt, -WINDOW_BEFORE_MIN),
        end: addMinutes(lowAt, WINDOW_AFTER_MIN),
        lowTime: low.time,
        height: low.height
      };
    });
}

export function classifyWindow(window, now = new Date()) {
  if (now < window.start) return 'upcoming';
  if (now > window.end) return 'past';
  return 'active';
}
