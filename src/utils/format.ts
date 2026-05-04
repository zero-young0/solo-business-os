export const currency = new Intl.NumberFormat("ko-KR", {
  style: "currency",
  currency: "KRW",
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number) {
  return currency.format(value);
}

export function formatShortCurrency(value: number) {
  if (Math.abs(value) >= 100000000) return `${Math.round(value / 100000000)}억`;
  if (Math.abs(value) >= 10000) return `${Math.round(value / 10000)}만`;
  return formatCurrency(value);
}

export function getCurrentMonthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}
