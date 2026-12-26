/* Pure calculations: no screen code here, so every function can be tested on its own (see tests.html). */
(() => {
const { STATES, TAX } = window.RATES;

const FREQ = { monthly: 12, fortnightly: 26, weekly: 52 };

/* ---------- Repayments ---------- */

function payment(principal, ratePct, years, perYear = 12) {
  const n = Math.round(years * perYear);
  if (!(principal > 0) || n <= 0) return 0;
  const i = ratePct / 100 / perYear;
  return i === 0 ? principal / n : (principal * i) / (1 - Math.pow(1 + i, -n));
}

function loanFromPayment(pay, ratePct, years, perYear = 12) {
  const n = Math.round(years * perYear);
  if (!(pay > 0) || n <= 0) return 0;
  const i = ratePct / 100 / perYear;
  return i === 0 ? pay * n : (pay * (1 - Math.pow(1 + i, -n))) / i;
}

/* Runs the loan period by period. ioYears = interest-only years at the start. */
function schedule({ loan, rate, years, perYear = 12, ioYears = 0, extra = 0, offset = 0 }) {
  const n = Math.round(years * perYear);
  const ioN = Math.min(Math.round(ioYears * perYear), Math.max(0, n - 1));
  const i = rate / 100 / perYear;
  const pi = payment(loan, rate, (n - ioN) / perYear, perYear);
  const io = loan * i;
  let bal = loan, interest = 0, paid = 0, periods = 0;
  const yearly = [{ year: 0, balance: loan, interest: 0, principal: 0 }];
  let yInt = 0, yPrin = 0;
  while (bal > 0.005 && periods < n) {
    const int = Math.max(0, bal - offset) * i;
    const inIo = periods < ioN;
    let pay = (inIo ? int : pi) + extra;
    if (periods === n - 1 || pay > bal + int) pay = bal + int;
    const prin = pay - int;
    bal -= prin; interest += int; paid += pay; yInt += int; yPrin += prin; periods++;
    if (periods % perYear === 0 || bal <= 0.005) {
      yearly.push({ year: periods / perYear, balance: Math.max(0, bal), interest: yInt, principal: yPrin });
      yInt = 0; yPrin = 0;
    }
  }
  return { repayment: ioN ? Math.max(0, loan - offset) * i : pi, afterIo: ioN ? pi : null, ioFull: io, interest, paid, periods, years: periods / perYear, yearly };
}

/* ---------- Income tax ---------- */

function incomeTax(taxable) {
  if (!(taxable > 0)) return 0;
  let band = TAX.bands[0];
  for (const b of TAX.bands) if (taxable > b[0]) band = b;
  const gross = band[1] + (taxable - band[0]) * band[2];
  let lito = 0;
  if (taxable <= 37500) lito = 700;
  else if (taxable <= 45000) lito = 700 - (taxable - 37500) * 0.05;
  else if (taxable <= 66667) lito = Math.max(0, 325 - (taxable - 45000) * 0.015);
  return Math.max(0, gross - lito);
}

function medicare(taxable) {
  if (taxable <= TAX.medicareLower) return 0;
  return Math.min(taxable * TAX.medicareRate, (taxable - TAX.medicareLower) * 0.1);
}

function helpRepayment(income) {
  const h = TAX.help;
  if (income <= h.t1) return 0;
  if (income <= h.t2) return (income - h.t1) * h.r1;
  if (income <= h.t3) return h.base2 + (income - h.t2) * h.r2;
  return income * h.flat;
}

/* ---------- Stamp duty ---------- */

function bandDuty(value, bands, per100) {
  let band = bands[0];
  for (const b of bands) if (value > b[0]) band = b;
  const over = band[1] === null ? value : value - band[0];
  const units = per100 ? Math.ceil(over / 100 - 1e-9) : over / 100;
  return (band[1] === null ? 0 : band[1]) + units * band[2];
}

function generalDuty(code, value) {
  const s = STATES[code];
  if (s.formula) { // Northern Territory
    if (value <= 525000) { const v = value / 1000; return 0.06571441 * v * v + 15 * v; }
    return value * (value < 3000000 ? 0.0495 : value < 5000000 ? 0.0575 : 0.0595);
  }
  return Math.max(s.min || 0, bandDuty(value, s.bands, s.per100));
}

const QLD_FHB = [[710000, 17350], [720000, 15615], [730000, 13880], [740000, 12145], [750000, 10410], [760000, 8675], [770000, 6940], [780000, 5205], [790000, 3470], [800000, 1735]];

function firstHomeDuty(code, value, type, ownerDuty, general) {
  const land = type === 'land';
  switch (code) {
    case 'NSW': {
      const [lo, hi] = land ? [350000, 450000] : [800000, 1000000];
      if (value <= lo) return 0;
      if (value >= hi) return ownerDuty;
      return general - (generalDuty('NSW', lo) * (hi - value)) / (hi - lo);
    }
    case 'VIC':
      if (value <= 600000) return 0;
      return value < 750000 ? (general * (value - 600000)) / 150000 : ownerDuty;
    case 'QLD': {
      if (type !== 'established') return 0;
      const step = QLD_FHB.find(([below]) => value < below);
      return step ? Math.max(0, ownerDuty - step[1]) : ownerDuty;
    }
    case 'WA': {
      const [lo, hi, rate] = land ? [450000, 550000, 20.14] : [600000, 800000, 16.15];
      if (value <= lo) return 0;
      return value <= hi ? Math.ceil((value - lo) / 100 - 1e-9) * rate : ownerDuty;
    }
    case 'SA': return type === 'established' ? ownerDuty : 0;
    case 'ACT': return 0;
    default: return ownerDuty; // TAS relief ended 30 June 2026; NT has none
  }
}

/* type: 'established' | 'new' | 'land'. purpose: 'live' | 'invest'. */
function stampDuty({ state, value, purpose, type, firstHome }) {
  const s = STATES[state];
  if (!(value > 0)) return { duty: 0, general: 0, saving: 0, reason: '', grant: null };
  const general = generalDuty(state, value);
  let duty = general, reason = 'Standard rate';
  if (purpose === 'live') {
    const c = s.live;
    if (c && !(c.upTo && value > c.upTo) && !(c.homesOnly && type === 'land')) {
      duty = Math.min(general, bandDuty(value, c.bands, s.per100));
      if (duty < general) reason = 'Live-in rate';
    }
    if (firstHome) {
      const fh = firstHomeDuty(state, value, type, duty, general);
      if (fh < duty) { duty = fh; reason = fh === 0 ? 'First home buyer: no duty' : 'First home buyer rate'; }
    }
  }
  let grant = null;
  const g = s.grant;
  if (g && purpose === 'live' && firstHome && type !== 'established') {
    if (type === 'land') grant = { amount: g.amount, certain: false, note: g.note };
    else if (!(g.max && value > g.max) && !(g.below && value >= g.below)) grant = { amount: g.amount, certain: true, note: g.note };
  }
  return { duty, general, saving: general - duty, reason, grant };
}

/* ---------- Borrowing power ---------- */

/* Household cash flow per month if `loan` is taken out, tested at the assessment rate. */
function cashflow(p, loan) {
  const a = p.assume;
  const people = p.two ? [p.b1, p.b2] : [p.b1];
  const invest = p.purpose === 'invest';
  const testRate = p.rate + a.buffer;
  const countedNewRent = invest ? p.newRent * 52 * (a.rentPct / 100) : 0;
  const countedOtherRent = p.otherRent * 52 * (a.rentPct / 100);
  const newRentNet = countedNewRent - (invest ? loan * (p.rate / 100) : 0);
  // Rental losses reduce wage tax only for new builds; not for established homes bought now, or vacant land.
  let rental = countedOtherRent + newRentNet;
  const lossIgnored = rental < 0 && p.type !== 'new';
  if (lossIgnored) rental = 0;
  let net = 0, tax = 0, gross = 0;
  const share = rental / people.length;
  for (const b of people) {
    const work = b.salary + b.other * (a.otherPct / 100);
    const taxable = Math.max(0, work + share);
    const t = incomeTax(taxable) + medicare(taxable) + (b.help ? helpRepayment(work + Math.max(0, share)) : 0);
    tax += t; net += work - t; gross += b.salary + b.other;
  }
  net += countedNewRent + countedOtherRent;
  const adults = people.length;
  const floor = a.floorOn ? a.floorAdult + (adults - 1) * a.floorSecond + p.dependants * a.floorChild : 0;
  const living = Math.max(p.living, floor);
  const cards = p.cards * (a.cardPct / 100);
  const existing = payment(p.exLoan, p.exRate + a.buffer, p.exYears || 25);
  const rentPaid = invest ? (p.rentPaid * 52) / 12 : 0;
  const commitments = cards + existing + p.otherLoans + rentPaid;
  const spare = net / 12 - living - commitments;
  const newLoan = payment(loan, testRate, p.term - (p.ioYears || 0));
  const grossAll = gross + (invest ? p.newRent * 52 : 0) + p.otherRent * 52;
  return {
    netMonthly: net / 12, taxMonthly: tax / 12, living, floorUsed: floor > p.living, cards, existing, otherLoans: p.otherLoans, rentPaid,
    commitments, spare, newLoan, surplus: spare - newLoan, testRate, gross: grossAll,
    dti: grossAll > 0 ? (loan + p.exLoan + p.cards) / grossAll : 0, lossIgnored,
  };
}

function borrowingPower(p) {
  if (cashflow(p, 0).surplus <= 0) return { loan: 0, ...cashflow(p, 0) };
  let lo = 0, hi = 20000000;
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (cashflow(p, m).surplus >= 0) lo = m; else hi = m; }
  const loan = Math.floor(lo / 1000) * 1000;
  return { loan, ...cashflow(p, loan) };
}

/* ---------- What I can afford ---------- */

/* Highest price where savings + loan cover price, duty and costs, within the loan limit and maximum LVR. */
function maxPrice({ savings, loanCap, maxLvr, costs, duty }) {
  const need = (price) => price + duty(price) + costs - savings;
  const ok = (price) => { const n = need(price); return n <= loanCap && n <= price * (maxLvr / 100); };
  if (!ok(1000)) return null;
  let lo = 1000, hi = 50000000;
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
  const price = Math.floor(lo / 1000) * 1000;
  const loan = Math.max(0, need(price));
  return { price, duty: duty(price), loan, lvr: (loan / price) * 100, deposit: price - loan };
}

window.Calc = { FREQ, payment, loanFromPayment, schedule, incomeTax, medicare, helpRepayment, stampDuty, cashflow, borrowingPower, maxPrice };
})();
