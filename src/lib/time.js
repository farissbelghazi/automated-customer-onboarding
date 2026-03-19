export function nowIso() {
  return new Date().toISOString();
}

export function addDays(baseIso, days) {
  const date = new Date(baseIso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}
