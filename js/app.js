/* Screens. All figures typed in are kept on this device only (localStorage). */
(() => {
const C = window.Calc, { STATES, CHECKED, TAX_YEAR } = window.RATES;
const KEY = 'loan-calculator-v1';

const ASSUME = { buffer: 3, rentPct: 80, otherPct: 80, cardPct: 3.8, floorOn: true, floorAdult: 2000, floorSecond: 1000, floorChild: 450, maxLvr: 95 };
const START = {
  tab: 'repay', example: true,
  purpose: 'live', type: 'established', state: 'NSW', firstHome: false, two: false, rateLive: 6.9, rateInvest: 7.2, term: 30,
  loan: 600000, freq: 'monthly', repType: 'pi', ioYears: 5, extra: 0, offset: 0,
  b1Salary: 100000, b1Other: 0, b1Help: false, b2Salary: 80000, b2Other: 0, b2Help: false,
  dependants: 0, living: 2800, cards: 0, otherLoans: 0, exLoan: 0, exRate: 6.9, exYears: 25, rentPaid: 0, newRent: 600, otherRent: 0,
  savings: 150000, comfort: 3500, useBank: true, costs: 3000, price: 750000,
  assume: { ...ASSUME }, saved: [],
};

let S = load();
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) return { ...START, ...d, assume: { ...ASSUME, ...d.assume }, saved: Array.isArray(d.saved) ? d.saved : [] };
  } catch { /* storage blocked or damaged: start fresh */ }
  return { ...START, assume: { ...ASSUME }, saved: [] };
}
let storageOk = true;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { storageOk = false; } }

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nf = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 });
const usd = (n) => (n < -0.5 ? '−$' : '$') + nf.format(Math.abs(Math.round(n)));
const pct = (n, d = 2) => `${+n.toFixed(d)}%`;
const short = (n) => (n >= 1e6 ? `$${+(n / 1e6).toFixed(2)}m` : n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const years = (p) => { const m = Math.round(p * 12), y = Math.floor(m / 12), r = m % 12; return [y ? `${y} year${y > 1 ? 's' : ''}` : '', r ? `${r} month${r > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ') || '0 months'; };
const PER = { monthly: 'a month', fortnightly: 'a fortnight', weekly: 'a week' };
const PURPOSE = { live: 'Live in', invest: 'Investment' };
const TYPE = { established: 'Established', new: 'New build', land: 'Vacant land' };
const rateOf = (s) => (s.purpose === 'invest' ? s.rateInvest : s.rateLive);
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2600); }

/* Keys may point into the assumptions ("assume.buffer") or at the rate for the chosen purpose ("@rate"). */
const realKey = (k) => (k === '@rate' ? (S.purpose === 'invest' ? 'rateInvest' : 'rateLive') : k);
const get = (k) => { k = realKey(k); return k.startsWith('assume.') ? S.assume[k.slice(7)] : S[k]; };
const set = (k, v) => { k = realKey(k); if (k.startsWith('assume.')) S.assume[k.slice(7)] = v; else S[k] = v; };

/* ---------- form pieces ---------- */
let uid = 0;
const num = (k, label, { pre = '', post = '', hint = '', max = 1e9, dp = 0, show = '' } = {}) => {
  const id = `f${++uid}`;
  return `<div class="field"${show ? ` data-show="${show}"` : ''}><label for="${id}"${k === '@rate' ? ' data-ratelabel' : ''}>${label}</label>
    <div class="box">${pre ? `<span aria-hidden="true">${pre}</span>` : ''}<input id="${id}" type="text" inputmode="decimal" autocomplete="off" data-k="${k}" data-num="${dp}" data-max="${max}"${hint ? ` aria-describedby="${id}h"` : ''}>${post ? `<span>${post}</span>` : ''}</div>
    ${hint ? `<p class="hint" id="${id}h">${hint}</p>` : ''}</div>`;
};
const money = (k, label, o = {}) => num(k, label, { pre: '$', ...o });
const seg = (k, label, opts, show = '') => {
  const n = `s${++uid}`;
  return `<fieldset${show ? ` data-show="${show}"` : ''}><legend>${label}</legend><div class="seg">${opts.map(([v, t]) => `<label><input type="radio" name="${n}" data-k="${k}" value="${v}"><span>${t}</span></label>`).join('')}</div></fieldset>`;
};
const check = (k, label, show = '') => `<label class="check"${show ? ` data-show="${show}"` : ''}><input type="checkbox" data-k="${k}"><span>${label}</span></label>`;
const pick = (k, label, opts) => { const id = `f${++uid}`; return `<div class="field"><label for="${id}">${label}</label><select id="${id}" data-k="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`; };

const purpose = () => seg('purpose', 'I’m buying to', [['live', 'Live in'], ['invest', 'Invest']]);
const type = () => seg('type', 'Property', [['established', 'Established'], ['new', 'New build'], ['land', 'Vacant land']]);
const rate = () => num('@rate', 'Interest rate', { post: '% a year', dp: 2, max: 30, hint: 'Live-in and investment rates are remembered separately.' });
const term = () => num('term', 'Loan term', { post: 'years', max: 40 });
const stateSel = () => pick('state', 'State or territory', Object.entries(STATES).map(([c, s]) => [c, s.name]));
const card = (title, body) => `<section class="card stack"><h2 style="margin:0">${title}</h2>${body}</section>`;
const shell = (id, inputs) => `<div class="view split" id="v-${id}"><section class="answer" aria-live="polite" data-out="answer"></section><div class="stack inputs">${inputs}</div><div class="stack results" data-out="results"></div></div>`;

const TABS = {
  repay: ['Repayments', '<path d="M4 6h16v13H4zM4 10h16M8 3v4M16 3v4M9 15h6"/>'],
  borrow: ['Borrowing', '<path d="M4 20h16M6 20V11M12 20V5M18 20v-7"/>'],
  afford: ['Afford', '<path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5"/>'],
  duty: ['Stamp duty', '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9.5 17l5-5M9.7 12.4h.01M14.3 16.8h.01"/>'],
  compare: ['Compare', '<path d="M4 4h7v16H4zM13 4h7v16h-7zM7 9h1M16 9h1M7 13h1M16 13h1"/>'],
};

const example = '<p class="note" data-example>These are example figures. Type over them with your own; they stay on this device.</p>';
const people = () => card('Who’s borrowing', `
  ${seg('two', 'Borrowers', [['false', 'One'], ['true', 'Two']])}
  <div class="person"><h3 data-show="two">Borrower 1</h3>${money('b1Salary', 'Salary before tax', { post: 'a year' })}${money('b1Other', 'Bonus, overtime or other income', { post: 'a year' })}${check('b1Help', 'Has a HELP or other study loan')}</div>
  <div class="person" data-show="two"><h3>Borrower 2</h3>${money('b2Salary', 'Salary before tax', { post: 'a year' })}${money('b2Other', 'Bonus, overtime or other income', { post: 'a year' })}${check('b2Help', 'Has a HELP or other study loan')}</div>
  ${num('dependants', 'Dependent children', { max: 15 })}`);

const VIEWS = {
  repay: () => shell('repay', example + card('Your loan', `${money('loan', 'Loan amount')}${purpose()}${rate()}${term()}
    ${seg('freq', 'Repay', [['weekly', 'Weekly'], ['fortnightly', 'Fortnightly'], ['monthly', 'Monthly']])}
    ${seg('repType', 'Repayment type', [['pi', 'Principal and interest'], ['io', 'Interest only']])}
    ${num('ioYears', 'Interest-only period', { post: 'years', max: 15, show: 'io' })}`)
    + card('Pay it off sooner', `${money('extra', 'Extra each repayment')}${money('offset', 'Money kept in an offset account')}`)),
  borrow: () => shell('borrow', example + card('Your purchase', `${purpose()}${type()}${money('newRent', 'Expected rent', { post: 'a week', show: 'rent' })}${money('rentPaid', 'Rent you’ll still pay to live elsewhere', { post: 'a week', show: 'invest' })}${rate()}${term()}`)
    + people()
    + card('Spending and debts', `${money('living', 'Living expenses', { post: 'a month', hint: 'Leave out rent, loans and credit cards.' })}${money('cards', 'Credit card limits, all cards', { hint: 'Banks count the limit, not what you owe.' })}${money('otherLoans', 'Car, personal and other loan repayments', { post: 'a month' })}
      <details><summary>Other property you own</summary><div class="stack">${money('exLoan', 'Home loans still owing')}<div class="pair">${num('exRate', 'Their rate', { post: '%', dp: 2, max: 30 })}${num('exYears', 'Years left', { post: 'years', max: 40 })}</div>${money('otherRent', 'Rent you receive from it', { post: 'a week' })}</div></details>`)),
  afford: () => shell('afford', example + card('Your money', `${money('savings', 'Savings for the purchase')}${money('comfort', 'Repayment you’re comfortable with', { post: 'a month' })}${money('costs', 'Legal, inspection and other fees', { hint: 'An estimate. Stamp duty is added for you.' })}${check('useBank', 'Also limit the loan to my borrowing power')}`)
    + card('What you’re buying', `${stateSel()}${purpose()}${type()}${check('firstHome', 'First home buyer', 'live')}${rate()}${term()}`)),
  duty: () => shell('duty', example + card('Your purchase', `${money('price', 'Property price')}${stateSel()}${purpose()}${type()}${check('firstHome', 'First home buyer', 'live')}`)),
  compare: () => `<div class="view" id="v-compare"><section class="card" data-out="quick"></section><section class="card" data-out="saved"></section></div>`,
};

/* ---------- results ---------- */
const rows = (list) => `<dl class="rows">${list.filter(Boolean).map(([a, b, cls]) => `<div${cls ? ` class="${cls}"` : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const answer = (q, a, sub) => `<p class="q">${q}</p><p class="a">${a}</p><p class="sub">${sub}</p>`;
const table = (head, body, cls = '') => `<div class="scroll"><table class="${cls}"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr${r.on ? ' class="on"' : ''}><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

function bankInput(s) {
  return {
    two: s.two, purpose: s.purpose, type: s.type, rate: rateOf(s), term: s.term, ioYears: 0, dependants: s.dependants,
    b1: { salary: s.b1Salary, other: s.b1Other, help: s.b1Help }, b2: { salary: s.b2Salary, other: s.b2Other, help: s.b2Help },
    living: s.living, cards: s.cards, otherLoans: s.otherLoans, exLoan: s.exLoan, exRate: s.exRate, exYears: s.exYears,
    rentPaid: s.rentPaid, newRent: s.type === 'land' ? 0 : s.newRent, otherRent: s.otherRent, assume: s.assume,
  };
}
const dutyFor = (s, value) => C.stampDuty({ state: s.state, value, purpose: s.purpose, type: s.type, firstHome: s.firstHome && s.purpose === 'live' });

function afford(s) {
  const byBudget = C.loanFromPayment(s.comfort, rateOf(s), s.term);
  const byBank = C.borrowingPower(bankInput(s)).loan;
  const loanCap = s.useBank ? Math.min(byBudget, byBank) : byBudget;
  const common = { savings: s.savings, loanCap, costs: s.costs, duty: (v) => dutyFor(s, v).duty };
  return { byBudget, byBank, loanCap, best: C.maxPrice({ ...common, maxLvr: s.assume.maxLvr }), safe: C.maxPrice({ ...common, maxLvr: Math.min(80, s.assume.maxLvr) }) };
}

const OUT = {
  repay(v) {
    const per = C.FREQ[S.freq], r = rateOf(S), io = S.repType === 'io' ? S.ioYears : 0;
    const opt = { loan: S.loan, rate: r, years: S.term, perYear: per, ioYears: io };
    const base = C.schedule(opt), now = C.schedule({ ...opt, extra: S.extra, offset: S.offset });
    const faster = S.extra > 0 || S.offset > 0;
    const first = io ? now.repayment : base.repayment;
    $('[data-out=answer]', v).innerHTML = answer(`Your ${io ? 'interest-only ' : ''}repayment`, usd(first + S.extra), `${PER[S.freq]}${S.extra ? `, including ${usd(S.extra)} extra` : ''}${io && base.afterIo ? `. Then ${usd(base.afterIo)} after ${years(io)}` : ` at ${pct(r)}`}`);
    const rateRows = [0, 0.5, 1, 2, 3].map((d) => {
      const x = C.schedule({ ...opt, rate: r + d }).repayment, b = base.repayment;
      return Object.assign([pct(r + d), usd(x), d ? `+${usd(x - b)}` : '–'], { on: d === 0 });
    });
    $('[data-out=results]', v).innerHTML =
      `<section class="card"><h2>Over the life of the loan</h2>${rows([['You borrow', usd(S.loan)], ['Total interest', usd(now.interest)], ['Total repaid', usd(now.paid), 'total'], ['Paid off in', years(now.years)],
        faster && ['Interest saved', usd(base.interest - now.interest)], faster && ['Time saved', years(Math.max(0, base.years - now.years))]])}</section>
      <section class="card"><h2>What you’ll still owe</h2>${chart(base, faster ? now : null)}
        <details><summary>Year by year</summary>${table(['Year', 'Interest', 'Paid off', 'Still owing'], now.yearly.slice(1).map((y) => [+y.year.toFixed(1), usd(y.interest), usd(y.principal), usd(y.balance)]))}</details></section>
      <section class="card"><h2>If your rate goes up</h2>${table(['Rate', `Repayment ${PER[S.freq]}`, 'Change'], rateRows)}</section>`;
    wireChart(v, base, faster ? now : null);
  },

  borrow(v) {
    const p = bankInput(S), b = C.borrowingPower(p), actual = C.payment(b.loan, p.rate, p.term);
    $('[data-out=answer]', v).innerHTML = b.loan > 0
      ? answer('You could borrow about', usd(b.loan), `${usd(actual)} a month at ${pct(p.rate)} over ${S.term} years`)
      : answer('You could borrow about', '$0', 'Your costs use up all the income a bank would count.');
    const notes = [];
    if (b.floorUsed) notes.push(`Your living expenses are below this app’s minimum of ${usd(b.living)} a month, so the minimum is used. Banks do the same with their own figure.`);
    if (b.dti >= 6) notes.push(`Your total debt would be ${b.dti.toFixed(1)} times your income. Banks can only make a limited share of loans at 6 times or more, so approval may be harder.`);
    if (S.purpose === 'invest' && b.lossIgnored) notes.push(S.type === 'land' ? 'Vacant land earns no rent, and its interest usually can’t reduce your tax, so neither is counted here.' : 'The rental loss gets no tax benefit here. For established homes bought after 12 May 2026, losses can’t reduce tax on wages from 1 July 2027. New builds can still get it.');
    const sens = [-1, -0.5, 0, 0.5, 1].filter((d) => p.rate + d > 0).map((d) => { const l = C.borrowingPower({ ...p, rate: p.rate + d }).loan; return Object.assign([pct(p.rate + d), usd(l), d ? (l - b.loan >= 0 ? '+' : '') + usd(l - b.loan) : '–'], { on: d === 0 }); });
    $('[data-out=results]', v).innerHTML =
      notes.map((n) => `<p class="note">${n}</p>`).join('') +
      `<section class="card"><h2>How a bank might see your month</h2>${rows([['Income after tax', usd(b.netMonthly)], ['Living expenses', usd(-b.living)], b.cards > 0 && ['Credit cards', usd(-b.cards)], b.otherLoans > 0 && ['Other loans', usd(-b.otherLoans)], b.existing > 0 && ['Existing home loans, tested higher', usd(-b.existing)], b.rentPaid > 0 && ['Rent you pay', usd(-b.rentPaid)],
        [`Left for a new loan`, usd(b.spare), 'total'], ['Rate the bank tests at', pct(b.testRate)], ['Total debt compared with income', b.gross ? `${b.dti.toFixed(1)} times` : '–']])}
        ${b.loan > 0 ? '<div class="btns" style="margin-top:12px"><button class="btn main" type="button" data-act="useLoan" data-v="' + b.loan + '">See repayments</button><button class="btn" type="button" data-act="go" data-v="afford">What can I afford?</button></div>' : ''}</section>
      <section class="card"><h2>If the rate changes</h2>${table(['Rate', 'You could borrow', 'Change'], sens)}</section>
      <p class="small">A guide only. Each bank has its own rules, so real offers can differ by a lot. Tax uses ${TAX_YEAR} rates. You can change the test rate, rent and card settings under Assumptions.</p>`;
  },

  afford(v) {
    const a = afford(S), m = a.best;
    if (!m || m.price < 10000) {
      $('[data-out=answer]', v).innerHTML = answer('You could buy up to about', '$0', 'Your savings don’t cover the deposit and costs yet.');
      $('[data-out=results]', v).innerHTML = `<p class="note">Try higher savings. You need at least ${pct(100 - S.assume.maxLvr)} of the price, plus stamp duty and fees.</p>`;
      return;
    }
    $('[data-out=answer]', v).innerHTML = answer('You could buy up to about', usd(m.price), `with a ${usd(m.loan)} loan in ${esc(STATES[S.state].name)}`);
    const capped = m.loan >= a.loanCap - 2500;
    const why = !capped ? `Your savings set this limit: the loan can’t be more than ${pct(S.assume.maxLvr)} of the price.` : S.useBank && a.byBank < a.byBudget ? `Your borrowing power sets this limit. Your comfortable repayment alone would support a ${usd(a.byBudget)} loan.` : 'Your comfortable repayment sets this limit.';
    const g = dutyFor(S, m.price).grant;
    $('[data-out=results]', v).innerHTML =
      (m.lvr > 80.01 ? `<p class="note">Your deposit would be under 20%, so the bank may also charge lenders mortgage insurance. That cost isn’t included here.${a.safe && a.safe.price >= 10000 ? ` To keep a 20% deposit, look up to about <b>${usd(a.safe.price)}</b>.` : ''}</p>` : '') +
      `<section class="card"><h2>How it adds up</h2>${rows([['Your savings', usd(S.savings)], ['Stamp duty', usd(-m.duty)], ['Other fees', usd(-S.costs)], ['Left for a deposit', usd(m.deposit), 'total'], ['Loan', usd(m.loan)], ['Price', usd(m.price), 'total'], ['Loan as a share of the price', pct(m.lvr, 1)], [`Repayment at ${pct(rateOf(S))}`, `${usd(C.payment(m.loan, rateOf(S), S.term))} a month`]])}
        <p class="small" style="margin-top:8px">${why}${g ? ` You may also get a ${usd(g.amount)} first home owner grant, not counted here.` : ''}</p>
        <div class="btns" style="margin-top:12px"><button class="btn main" type="button" data-act="useLoan" data-v="${Math.round(m.loan)}">See repayments</button><button class="btn" type="button" data-act="usePrice" data-v="${m.price}">See stamp duty</button></div></section>` +
      (S.useBank ? '<p class="small">Borrowing power uses the income and expenses on the Borrowing screen.</p>' : '');
  },

  duty(v) {
    const d = dutyFor(S, S.price), s = STATES[S.state];
    $('[data-out=answer]', v).innerHTML = answer(`Stamp duty in ${s.name}`, usd(d.duty), `${d.reason}${d.duty > 0 ? `, ${pct((d.duty / S.price) * 100)} of the price` : ''}`);
    const other = { ...S, purpose: S.purpose === 'live' ? 'invest' : 'live' }, od = dutyFor(other, S.price);
    const all = Object.keys(STATES).map((c) => Object.assign([STATES[c].name, usd(dutyFor({ ...S, state: c }, S.price).duty)], { on: c === S.state }));
    $('[data-out=results]', v).innerHTML =
      (d.grant ? `<p class="note"><b>${usd(d.grant.amount)} first home owner grant:</b> ${d.grant.certain ? 'you may qualify.' : 'you may qualify once you build.'} ${d.grant.note}</p>` : '') +
      `<section class="card"><h2>The details</h2>${rows([['Property price', usd(S.price)], ['Standard duty', usd(d.general)], d.saving > 0.5 && ['Your saving', usd(-d.saving)], ['Duty to pay', usd(d.duty), 'total'], ['Price plus duty', usd(S.price + d.duty)], [S.purpose === 'live' ? 'If it were an investment' : 'If you lived in it', usd(od.duty)]])}</section>
      <section class="card"><h2>Same price in every state</h2>${table(['State or territory', 'Stamp duty'], all)}</section>
      <p class="small">Rates checked ${CHECKED} on official sites. <a href="${s.source}" target="_blank" rel="noopener">Check with ${s.agency}</a>. For Australian citizens and permanent residents buying in their own names. Foreign buyers pay more. Off-the-plan, pensioner and house-and-land concessions aren’t included.</p>`;
  },

  compare() {
    const col = (s) => { const b = C.borrowingPower(bankInput(s)), a = afford(s); return { s, b, a, r: rateOf(s) }; };
    const lines = [
      ['Interest rate', (c) => pct(c.r)], ['Could borrow', (c) => usd(c.b.loan)],
      ['Could buy up to', (c) => (c.a.best ? usd(c.a.best.price) : '$0')],
      ['Stamp duty on property price', (c) => usd(dutyFor(c.s, c.s.price).duty)],
      ['Monthly repayment on loan amount', (c) => usd(C.payment(c.s.loan, c.r, c.s.term))],
    ];
    const grid = (cols, names, more = []) => table(['', ...names], [...more, ...lines].map(([t, f]) => [t, ...cols.map(f)]), 'cmp');
    const same = (p) => ({ ...S, purpose: p });
    $('[data-out=quick]').innerHTML = `<h2>Live in or invest?</h2><p class="small" style="margin-bottom:8px">Your current figures both ways: ${usd(S.price)} ${TYPE[S.type].toLowerCase()} in ${STATES[S.state].name}, ${usd(S.loan)} loan. ${S.type === 'land' ? '' : `Investment counts ${usd(S.newRent)} a week in rent received`}${S.type === 'land' ? 'Investment counts' : ' and'} ${usd(S.rentPaid)} a week you’d pay to live elsewhere. Change these on the Borrowing screen.</p>${grid([col(same('live')), col(same('invest'))], ['Live in', 'Investment'])}`;
    const sv = S.saved;
    $('[data-out=saved]').innerHTML = `<h2>Saved scenarios</h2>
      <form class="stack" data-form="save"><div class="field"><label for="scn">Name for your current figures</label><div class="box"><input id="scn" type="text" maxlength="40" autocomplete="off" placeholder="e.g. Unit in Brisbane"></div></div><div class="btns"><button class="btn main" type="submit">Save scenario</button></div></form>
      ${sv.length ? `<div style="margin-top:16px">${grid(sv.map((x) => col({ ...START, ...x.data, assume: { ...ASSUME, ...x.data.assume } })), sv.map((x) => esc(x.name)), [
        ['Purpose', (c) => PURPOSE[c.s.purpose]], ['Property', (c) => `${TYPE[c.s.type]}, ${c.s.state}`], ['Property price', (c) => usd(c.s.price)], ['Loan amount', (c) => usd(c.s.loan)], ['Borrowers', (c) => (c.s.two ? 'Two' : 'One')],
      ])}</div><div class="stack" style="margin-top:14px">${sv.map((x, i) => `<div class="btns" style="align-items:center;justify-content:space-between"><span>${esc(x.name)}</span><span class="btns"><button class="btn" type="button" data-act="openScn" data-v="${i}" aria-label="Open ${esc(x.name)}">Open</button><button class="btn" type="button" data-act="delScn" data-v="${i}" aria-label="Delete ${esc(x.name)}">Delete</button></span></div>`).join('')}</div>`
        : '<p class="small" style="margin-top:12px">Nothing saved yet. Save one, change your figures, then save another to see them side by side.</p>'}`;
  },
};

/* ---------- balance chart ---------- */
const W = 560, H = 210, L = 0, R = 4, T = 10, B = 26;
function scales(base) { const max = base.yearly[0].balance || 1, yrs = Math.max(1, base.years); return { max, yrs, x: (y) => L + (y / yrs) * (W - L - R), y: (b) => T + (1 - b / max) * (H - T - B) }; }
function chart(base, fast) {
  const { max, yrs, x, y } = scales(base);
  const path = (s) => s.yearly.map((p, i) => `${i ? 'L' : 'M'}${x(p.year).toFixed(1)} ${y(p.balance).toFixed(1)}`).join('');
  const step = yrs <= 10 ? 2 : yrs <= 20 ? 5 : 10, xt = [];
  for (let t = 0; t <= yrs; t += step) xt.push(t);
  const main = fast || base;
  return `${fast ? '<p class="legend"><span><i style="background:var(--series-1)"></i>With extra or offset</span><span><i style="background:var(--series-2)"></i>Without</span></p>' : ''}
  <div class="chart" tabindex="0" role="img" aria-label="Balance falls from ${usd(max)} to zero in ${years(main.years)}. Figures are in the year by year table.">
  <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    ${[0, 0.5, 1].map((f) => `<line x1="${L}" x2="${W - R}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="var(--grid)" vector-effect="non-scaling-stroke"/>`).join('')}
    <path d="${path(main)}L${x(main.years)} ${y(0)}L${L} ${y(0)}Z" fill="var(--series-1)" opacity=".1"/>
    ${fast ? `<path d="${path(base)}" fill="none" stroke="var(--series-2)" stroke-width="2" vector-effect="non-scaling-stroke"/>` : ''}
    <path d="${path(main)}" fill="none" stroke="var(--series-1)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <line class="cross" y1="${T}" y2="${H - B}" stroke="var(--soft)" vector-effect="non-scaling-stroke" visibility="hidden"/>
  </svg>
  <div class="lab" aria-hidden="true">${[0, 0.5, 1].map((f) => `<span style="top:${(y(max * f) / H) * 100}%;left:-46px;transform:translateY(-50%)">${short(max * f)}</span>`).join('')}${xt.map((t) => `<span style="left:${(x(t) / W) * 100}%;bottom:0;transform:translateX(${t === 0 ? '0' : t === yrs ? '-100%' : '-50%'})">${t === 0 ? 'Now' : `${t} yrs`}</span>`).join('')}</div>
  <div class="tip" hidden></div></div>`;
}
function wireChart(v, base, fast) {
  const el = $('.chart', v), tip = $('.tip', el), cross = $('.cross', el), { yrs, x } = scales(base);
  const at = (s, yr) => (s.yearly.find((p) => Math.abs(p.year - yr) < 0.001) || { balance: yr >= s.years ? 0 : s.yearly.at(-1).balance }).balance;
  let cur = 0;
  const show = (yr) => {
    cur = Math.min(Math.round(yrs), Math.max(0, Math.round(yr)));
    const px = x(Math.min(cur, yrs)), f = px / W;
    cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('visibility', 'visible');
    tip.hidden = false;
    tip.innerHTML = `<b>${cur ? `After ${cur} year${cur > 1 ? 's' : ''}` : 'Today'}</b>${fast ? `${usd(at(fast, cur))} owing<br>${usd(at(base, cur))} without extra` : `${usd(at(base, cur))} owing`}`;
    const w = el.clientWidth, tw = tip.offsetWidth; tip.style.left = `${Math.min(w - tw, Math.max(0, f * w + (f > 0.5 ? -tw - 10 : 10)))}px`;
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
  const move = (e) => { const r = el.getBoundingClientRect(); show((((e.clientX - r.left) / r.width) * W - L) / (W - L - R) * yrs); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerdown', move);
  el.addEventListener('pointerleave', hide); el.addEventListener('blur', hide);
  el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(cur + (e.key === 'ArrowRight' ? 1 : -1)); } });
}

/* ---------- wiring ---------- */
const fmtIn = (el, v) => { el.value = +el.dataset.num ? String(v) : nf.format(v); };
function sync(root = document) {
  for (const el of $$('[data-k]', root)) {
    const v = get(el.dataset.k);
    if (el.type === 'radio') el.checked = String(v) === el.value;
    else if (el.type === 'checkbox') el.checked = !!v;
    else if (el.tagName === 'SELECT') el.value = v;
    else if (el !== document.activeElement) fmtIn(el, v);
  }
  const vis = { two: S.two, invest: S.purpose === 'invest', live: S.purpose === 'live', rent: S.purpose === 'invest' && S.type !== 'land', io: S.repType === 'io' };
  for (const el of $$('[data-show]', root)) el.hidden = !vis[el.dataset.show];
  for (const el of $$('[data-ratelabel]', root)) el.textContent = S.purpose === 'invest' ? 'Investment interest rate' : 'Live-in interest rate';
}
function refresh() { sync(); OUT[S.tab]($(`#v-${S.tab}`)); save(); }
function show(tab, top = true) {
  S.tab = TABS[tab] ? tab : 'repay';
  $('#main').innerHTML = VIEWS[S.tab]();
  for (const el of $$('[data-example]')) el.hidden = !S.example; // only on opening a screen, so nothing jumps while typing
  for (const b of $$('.tabs button')) b.toggleAttribute('aria-current', false), b.dataset.tab === S.tab && b.setAttribute('aria-current', 'page');
  document.title = `${TABS[S.tab][0]} – Loan Calculator`;
  refresh();
  if (top) window.scrollTo(0, 0);
}

function parse(el) {
  const n = parseFloat(el.value.replace(/[^0-9.]/g, ''));
  return Math.min(+el.dataset.max, Math.max(0, Number.isFinite(n) ? n : 0));
}
document.addEventListener('input', (e) => {
  const el = e.target, k = el.dataset && el.dataset.k;
  if (!k) return;
  let v;
  if (el.type === 'checkbox') v = el.checked;
  else if (el.type === 'radio') v = el.value === 'true' ? true : el.value === 'false' ? false : el.value;
  else if (el.tagName === 'SELECT') v = el.value;
  else { v = parse(el); if (k === 'dependants') v = Math.floor(v); }
  set(k, v);
  S.example = false;
  refresh();
});
document.addEventListener('focusin', (e) => { if (e.target.matches('input[data-num]')) { const el = e.target; el.value = el.value.replace(/,/g, ''); if (el.value === '0') el.value = ''; setTimeout(() => el === document.activeElement && el.select(), 0); } });
document.addEventListener('focusout', (e) => { if (e.target.matches('input[data-num]')) fmtIn(e.target, get(e.target.dataset.k)); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[data-num]')) e.target.blur(); });
document.addEventListener('submit', (e) => {
  if (e.target.dataset.form !== 'save') return;
  e.preventDefault();
  const { saved, tab, example: _, ...data } = S;
  S.saved.push({ name: $('#scn').value.trim() || `Scenario ${S.saved.length + 1}`, data: JSON.parse(JSON.stringify(data)) });
  refresh(); toast(storageOk ? 'Scenario saved' : 'Saved until you close this page: storage is blocked');
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab],[data-act]');
  if (!b) return;
  if (b.dataset.tab) return show(b.dataset.tab);
  const v = b.dataset.v;
  ({
    go: () => show(v),
    useLoan: () => { S.loan = +v; S.example = false; show('repay'); },
    usePrice: () => { S.price = +v; S.example = false; show('duty'); },
    openScn: () => { const x = S.saved[+v]; S = { ...S, ...JSON.parse(JSON.stringify(x.data)), saved: S.saved, example: false }; show('repay'); toast(`Opened ${x.name}`); },
    delScn: () => { const x = S.saved[+v]; if (confirm(`Delete “${x.name}”?`)) { S.saved.splice(+v, 1); refresh(); } },
    reset: () => { S.assume = { ...ASSUME }; refresh(); toast('Assumptions reset'); },
    clear: () => { if (confirm('Clear all your figures and saved scenarios from this device?')) { S = { ...START, assume: { ...ASSUME }, saved: [] }; dlg.close(); show('repay'); } },
    close: () => dlg.close(),
  })[b.dataset.act]?.();
});

/* ---------- assumptions ---------- */
const dlg = $('#settings');
dlg.innerHTML = `<div class="stack"><div class="btns" style="justify-content:space-between;align-items:center"><h2 id="settingsTitle">Assumptions</h2><button class="btn main" type="button" data-act="close">Done</button></div>
  <p class="small">These control the borrowing power and affordability estimates. The starting values are typical, not any one bank’s rules.</p>
  ${num('assume.buffer', 'Safety margin added to your rate', { post: '%', dp: 2, max: 10, hint: 'The regulator, APRA, requires banks to use at least 3%.' })}
  <div class="pair">${num('assume.rentPct', 'Rent counted', { post: '%', max: 100 })}${num('assume.otherPct', 'Bonus and other income counted', { post: '%', max: 100 })}</div>
  <div class="pair">${num('assume.cardPct', 'Card limit counted each month', { post: '%', dp: 2, max: 10 })}${num('assume.maxLvr', 'Largest loan, share of price', { post: '%', max: 100 })}</div>
  ${check('assume.floorOn', 'Use minimum living expenses')}
  <div class="pair">${money('assume.floorAdult', 'First adult, a month')}${money('assume.floorSecond', 'Second adult')}${money('assume.floorChild', 'Each child')}</div>
  <p class="small">Banks don’t publish their exact minimums, so these are rough figures.</p>
  <div class="btns"><button class="btn" type="button" data-act="reset">Reset assumptions</button><button class="btn" type="button" data-act="clear">Clear all my figures</button></div></div>`;
$('#openSettings').addEventListener('click', () => { sync(dlg); dlg.showModal(); });
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

$('.tabs').innerHTML = Object.entries(TABS).map(([k, [t, i]]) => `<button type="button" data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg><span>${t}</span></button>`).join('');
show(S.tab, false);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
