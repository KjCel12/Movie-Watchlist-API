export function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function cleanNonEmptyString(value) {
  return typeof value === "string" ? value.trim() : "";
}
