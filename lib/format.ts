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
// EUR for tiny amounts: "0.0003" must not render as "0.00".
export function fmtEurExact(n: number): string {
  if (n === 0) return "\u20AC0";
  if (n < 0.01) return "\u20AC" + n.toFixed(5).replace(/0+$/, "").replace(/\.$/, "");
  return "\u20AC" + n.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}
export function fmtMs(ms: number): string {
  return ms >= 1000 ? (ms / 1000).toFixed(1) + " s" : ms + " ms";
}
export function deltaPct(base: number, other: number): string {
  if (base === 0) return other === 0 ? "0%" : "n/a";
  const d = ((other - base) / base) * 100;
  return (d >= 0 ? "+" : "") + d.toFixed(0) + "%";
}
