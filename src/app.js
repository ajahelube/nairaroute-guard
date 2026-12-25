import { rankRoutes, SAFETY_CHECKS, safetyScore, receiptId } from "./calc.js";

const HORIZON = "https://horizon-testnet.stellar.org";
const ngn = (n) => "₦" + Math.round(n).toLocaleString("en-NG");
const state = { best: null, score: 0, txHash: null, receipt: receiptId() };

const routes = [
  { name: "Stellar anchor (SEP-24)", rate: 1495, feePct: 0.8, fixedFeeUsd: 0 },
  { name: "Exchange P2P", rate: 1520, feePct: 0, fixedFeeUsd: 1.5 },
  { name: "OTC / WhatsApp vendor", rate: 1535, feePct: 2.5, fixedFeeUsd: 0 },
  { name: "DEX path payment + off-ramp", rate: 1505, feePct: 0.4, fixedFeeUsd: 0.2 },
];

const tbody = document.querySelector("#routes tbody");
routes.forEach((r, i) => {
  const tr = document.createElement("tr");
  tr.innerHTML = `<td>${r.name}</td>
    <td><input data-i="${i}" data-k="rate" type="number" step="any" value="${r.rate}"></td>
    <td><input data-i="${i}" data-k="feePct" type="number" step="any" value="${r.feePct}"></td>
    <td><input data-i="${i}" data-k="fixedFeeUsd" type="number" step="any" value="${r.fixedFeeUsd}"></td>
    <td data-out="net"></td><td data-out="eff"></td><td data-out="lost"></td>`;
  tbody.appendChild(tr);
});

function renderReceipt() {
  const amount = document.querySelector("#amount").value;
  document.querySelector("#receipt").textContent =
`NairaRoute Guard receipt ${state.receipt}
Amount: ${amount} USDC
Best route: ${state.best ? state.best.name : "—"}
Net received: ${state.best ? ngn(state.best.netNgn) : "—"} (effective ${state.best ? ngn(state.best.effectiveRate) : "—"}/$)
Safety score: ${state.score}/100
Stellar testnet proof: ${state.txHash ? `https://stellar.expert/explorer/testnet/tx/${state.txHash}` : "not run yet"}`;
}

function renderRoutes() {
  const amount = Number(document.querySelector("#amount").value);
  const ranked = rankRoutes(amount, routes);
  state.best = ranked[0] || null;
  [...tbody.rows].forEach((tr, i) => {
    const q = ranked.find((r) => r.name === routes[i].name);
    tr.classList.toggle("best", !!q && q === state.best);
    tr.querySelector('[data-out="net"]').textContent = q ? ngn(q.netNgn) : "—";
    tr.querySelector('[data-out="eff"]').textContent = q ? ngn(q.effectiveRate) : "—";
    tr.querySelector('[data-out="lost"]').textContent = q ? ngn(q.lostVsHeadlineNgn) : "—";
  });
  document.querySelector("#verdict").textContent = state.best
    ? `Best net route: ${state.best.name} — ${ngn(state.best.netNgn)} lands, not the headline ${ngn(amount * state.best.rate)}.`
    : "Enter a valid amount and rates.";
  renderReceipt();
}

tbody.addEventListener("input", (e) => {
  const { i, k } = e.target.dataset;
  if (i !== undefined) { routes[Number(i)][k] = Number(e.target.value); renderRoutes(); }
});
document.querySelector("#amount").addEventListener("input", renderRoutes);

const checksEl = document.querySelector("#checks");
SAFETY_CHECKS.forEach((c) => {
  const div = document.createElement("label");
  div.className = "check";
  div.innerHTML = `<input type="checkbox" value="${c.id}"><span>${c.label} <small>(${c.weight} pts)</small></span>`;
  checksEl.appendChild(div);
});
checksEl.addEventListener("change", () => {
  const checked = [...checksEl.querySelectorAll("input:checked")].map((i) => i.value);
  state.score = safetyScore(checked);
  const fill = document.querySelector("#meterFill");
  fill.style.width = state.score + "%";
  fill.style.background = state.score >= 80 ? "var(--accent)" : "var(--warn)";
  document.querySelector("#score").textContent =
    state.score >= 80 ? `Safety score ${state.score}/100 — safe to send.` :
    `Safety score ${state.score}/100 — do not send yet. The unchecked items are where money gets lost.`;
  renderReceipt();
});

document.querySelector("#demoBtn").addEventListener("click", async (e) => {
  const out = document.querySelector("#demoOut");
  e.target.disabled = true;
  try {
    out.textContent = "Loading Stellar SDK…";
    const { Keypair, Horizon, TransactionBuilder, Networks, Operation, Asset, Memo, BASE_FEE } =
      await import("@stellar/stellar-sdk");
    const server = new Horizon.Server(HORIZON);
    const sender = Keypair.random();
    const recipient = Keypair.random();
    out.textContent = `Funding testnet accounts via Friendbot…\nSender: ${sender.publicKey()}\nRecipient: ${recipient.publicKey()}`;
    await Promise.all([
      fetch(`https://friendbot.stellar.org?addr=${sender.publicKey()}`),
      fetch(`https://friendbot.stellar.org?addr=${recipient.publicKey()}`),
    ]);
    const account = await server.loadAccount(sender.publicKey());
    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
      .addOperation(Operation.payment({ destination: recipient.publicKey(), asset: Asset.native(), amount: "1" }))
      .addMemo(Memo.text(state.receipt))
      .setTimeout(60)
      .build();
    tx.sign(sender);
    const res = await server.submitTransaction(tx);
    state.txHash = res.hash;
    out.innerHTML = `✅ Payment confirmed on Stellar testnet.\nReceipt memo: ${state.receipt}\nTransaction: <a href="https://stellar.expert/explorer/testnet/tx/${res.hash}" target="_blank" rel="noopener">${res.hash}</a>`;
    renderReceipt();
  } catch (err) {
    out.textContent = "Testnet proof failed: " + (err?.response?.data?.extras?.result_codes?.transaction || err.message || err);
  } finally {
    e.target.disabled = false;
  }
});

document.querySelector("#lookupBtn").addEventListener("click", async () => {
  const key = document.querySelector("#lookupKey").value.trim();
  const out = document.querySelector("#lookupOut");
  if (!/^G[A-Z2-7]{55}$/.test(key)) { out.textContent = "That is not a valid Stellar public key."; return; }
  out.textContent = "Loading…";
  try {
    const r = await fetch(`${HORIZON}/accounts/${key}`);
    if (!r.ok) throw new Error("Account not found on testnet (it may be unfunded or a mainnet account).");
    const a = await r.json();
    out.textContent = a.balances.map((b) =>
      `${b.asset_type === "native" ? "XLM" : b.asset_code}: ${b.balance}`).join("\n");
  } catch (err) { out.textContent = err.message; }
});

document.querySelector("#copyBtn").addEventListener("click", async (e) => {
  await navigator.clipboard.writeText(document.querySelector("#receipt").textContent);
  e.target.textContent = "Copied ✅";
  setTimeout(() => (e.target.textContent = "Copy receipt"), 2000);
});

renderRoutes();
