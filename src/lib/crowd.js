// Returns 'morning' | 'afternoon' | 'evening' for the current local time.
export function getTimeOfDay(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

// Live-feeling crowd level for a place: prefers time-of-day data, falls back to the base level.
export function getLiveCrowdLevel(place) {
  const tod = getTimeOfDay();
  if (place && place.crowdByTime && place.crowdByTime[tod]) return place.crowdByTime[tod];
  return (place && place.crowdLevel) || 'medium';
}