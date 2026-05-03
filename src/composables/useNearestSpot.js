import { haversineKm } from '@/utils/distance.js';

export function sortSpotsByDistance(userLat, userLng, spots) {
  return spots
    .map((s) => ({ ...s, distKm: haversineKm(userLat, userLng, s.lat, s.lng) }))
    .sort((a, b) => a.distKm - b.distKm);
}

export function findNearestSpot(userLat, userLng, spots) {
  if (!spots || spots.length === 0) return null;
  return sortSpotsByDistance(userLat, userLng, spots)[0];
}
