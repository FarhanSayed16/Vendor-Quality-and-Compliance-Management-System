export function humanizeSqlIdentifier(name: string): string {
  const cleaned = name
    .replace(/_/g, " ")
    .replace(/\bppm\b/gi, "PPM")
    .replace(/\brma\b/gi, "RMA")
    .replace(/\bfpy\b/gi, "FPY")
    .replace(/\bid\b/gi, "ID")
    .replace(/\bpo\b/gi, "PO")
    .replace(/\bpct\b/gi, "%");
  return cleaned.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

export function formatCompactNumber(val: number, isCurrency = false): string {
  const prefix = isCurrency ? "$" : "";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}${prefix}${Math.round(abs / 100_000) / 10}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${prefix}${Math.round(abs / 100) / 10}k`;
  }
  return `${sign}${prefix}${Math.round(abs * 10) / 10}`;
}
