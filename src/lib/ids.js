export function createCaseId(sequence) {
  return `ONB-${String(sequence).padStart(6, "0")}`;
}

export function createRecordId(prefix, sequence) {
  return `${prefix}_${String(sequence).padStart(6, "0")}`;
}
