export function fmtEur(n: number, digits = 2): string {
  return "\u20AC" + n.toLocaleString("en-IE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function fmtInt(n: number): string {
  return n.toLocaleString("en-IE");
}
export function fmtTokens(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "k";
  return String(n);
}
