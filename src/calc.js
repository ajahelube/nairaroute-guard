// Pure route maths for NairaRoute Guard. No network, no DOM — unit tested.
export function quoteRoute(amountUsd, route) {
  const amount = Number(amountUsd);
  const rate = Number(route.rate);
  const feePct = Number(route.feePct) / 100;
  const fixed = Number(route.fixedFeeUsd || 0);
  if (!(amount > 0) || !(rate > 0) || feePct < 0 || feePct >= 1 || fixed < 0) return null;
  const afterFixed = amount - fixed;
  if (afterFixed <= 0) return null;
  const feeUsd = fixed + afterFixed * feePct;
  const netUsd = amount - feeUsd;
  const netNgn = netUsd * rate;
  return {
    ...route,
    feeUsd,
    netUsd,
    netNgn,
    effectiveRate: netNgn / amount,
    lostVsHeadlineNgn: amount * rate - netNgn,
  };
}

export function rankRoutes(amountUsd, routes) {
  return routes
    .map((r) => quoteRoute(amountUsd, r))
    .filter(Boolean)
    .sort((a, b) => b.netNgn - a.netNgn);
}

export const SAFETY_CHECKS = [
  { id: "memo", label: "Recipient confirmed whether a memo is required, and I copied it exactly", weight: 25 },
  { id: "address", label: "I compared the first and last 6 characters of the destination address", weight: 25 },
  { id: "quote", label: "The rate quote has not expired and the fee is shown before I send", weight: 20 },
  { id: "test", label: "For a new recipient, I will send a small test amount first", weight: 15 },
  { id: "name", label: "Bank account name matches the person or business I expect", weight: 15 },
];

export function safetyScore(checkedIds) {
  const total = SAFETY_CHECKS.reduce((s, c) => s + c.weight, 0);
  const got = SAFETY_CHECKS.filter((c) => checkedIds.includes(c.id)).reduce((s, c) => s + c.weight, 0);
  return Math.round((got / total) * 100);
}

export function receiptId(date = new Date()) {
  const stamp = date.toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  return `NRG-${stamp}`.slice(0, 28); // Stellar text memo limit
}
