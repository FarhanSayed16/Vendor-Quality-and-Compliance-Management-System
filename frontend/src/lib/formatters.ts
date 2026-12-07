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

export function formatInr(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  return `${sign}\u20B9${abs.toLocaleString("en-IN")}`;
}

export function formatCompactNumber(val: number, isCurrency = false): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (isCurrency) {
    if (abs >= 1_00_00_000) {
      return `${sign}\u20B9${Math.round(abs / 100_000) / 100}Cr`;
    }
    if (abs >= 1_00_000) {
      return `${sign}\u20B9${Math.round(abs / 1_000) / 100}L`;
    }
    if (abs >= 1_000) {
      return `${sign}\u20B9${Math.round(abs / 100) / 10}k`;
    }
    return `${sign}\u20B9${Math.round(abs * 10) / 10}`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${Math.round(abs / 100_000) / 10}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 100) / 10}k`;
  }
  return `${sign}${Math.round(abs * 10) / 10}`;
}
