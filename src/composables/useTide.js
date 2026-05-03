import yantai from '@/data/tides/yantai.json';
import penglai from '@/data/tides/penglai.json';
import longkou from '@/data/tides/longkou.json';
import weihaiWest from '@/data/tides/weihai-west.json';
import { computeTideWindows } from '@/utils/tide-windows.js';

const STATIONS = {
  ...yantai,
  ...penglai,
  ...longkou,
  ...weihaiWest
};

export function getTodayTides(stationId, dateStr) {
  const station = STATIONS[stationId];
  if (!station) return [];
  return station.data[dateStr] || [];
}

export function getTideWindowsForSpot(spot, dateStr) {
  const tides = getTodayTides(spot.tideStation, dateStr);
  return computeTideWindows(tides, dateStr);
}

export function todayDateStr(now = new Date()) {
  // 烟台时区 +08:00
  const local = new Date(now.getTime() + 8 * 3600_000);
  return local.toISOString().slice(0, 10);
}
