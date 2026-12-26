/*
 * Government rates used by the calculators. This is the ONLY file to edit when
 * a budget changes stamp duty, grants or income tax.
 *
 * bands: [from, base, ratePer100] - duty = base + ratePer100 for each $100 (or part) above `from`.
 */
(() => {
const CHECKED = '27 December 2026';
const TAX_YEAR = '2026–27';

const TAX = {
  // Resident rates 2026-27, ato.gov.au
  bands: [[0, 0, 0], [18200, 0, 0.15], [45000, 4020, 0.30], [135000, 31020, 0.37], [190000, 51370, 0.45]],
  // Medicare levy 2%, shading in at 10c per $1 above the lower threshold (2025-26 thresholds, latest published)
  medicareRate: 0.02, medicareLower: 28011, medicareUpper: 35013,
  // Study loans (HELP) 2026-27
  help: { t1: 69528, t2: 129717, t3: 186050, r1: 0.15, base2: 9028, r2: 0.17, flat: 0.10 },
};

const STATES = {
  NSW: {
    name: 'New South Wales',
    source: 'https://www.revenue.nsw.gov.au/taxes-duties-levies-royalties/transfer-duty/understanding-transfer-duty/calculate-transfer-duty',
    agency: 'Revenue NSW', per100: true, min: 20,
    bands: [[0, 0, 1.25], [18000, 225, 1.5], [38000, 525, 1.75], [103000, 1662, 3.5], [387000, 11602, 4.5], [1290000, 52237, 5.5], [3870000, 194137, 7]],
    grant: { amount: 10000, max: 600000, note: 'New homes up to $600,000, or up to $750,000 for land plus a building contract.' },
  },
  VIC: {
    name: 'Victoria',
    source: 'https://www.sro.vic.gov.au/rates-taxes-duties-and-levies/general-land-transfer-duty-property-current-rates',
    agency: 'State Revenue Office Victoria', per100: false,
    bands: [[0, 0, 1.4], [25000, 350, 2.4], [130000, 2870, 6], [960000, null, 5.5], [2000000, 110000, 6.5]], // null base = flat rate on the whole value
    live: { upTo: 550000, bands: [[0, 0, 1.4], [25000, 350, 2.4], [130000, 2870, 5], [440000, 18370, 6]] },
    grant: { amount: 10000, max: 750000, note: 'New homes up to $750,000.' },
  },
  QLD: {
    name: 'Queensland',
    source: 'https://qro.qld.gov.au/duties/transfer-duty/calculate/concession-rates/',
    agency: 'Queensland Revenue Office', per100: true,
    bands: [[0, 0, 0], [5000, 0, 1.5], [75000, 1050, 3.5], [540000, 17325, 4.5], [1000000, 38025, 5.75]],
    live: { homesOnly: true, bands: [[0, 0, 1], [350000, 3500, 3.5], [540000, 10150, 4.5], [1000000, 30850, 5.75]] },
    grant: { amount: 30000, below: 750000, note: 'New homes valued under $750,000, including land.' },
  },
  WA: {
    name: 'Western Australia',
    source: 'https://www.wa.gov.au/organisation/department-of-treasury-and-finance/transfer-duty-assessment',
    agency: 'RevenueWA', per100: true,
    bands: [[0, 0, 1.9], [120000, 2280, 2.85], [150000, 3135, 3.8], [360000, 11115, 4.75], [725000, 28453, 5.15]],
    grant: { amount: 10000, max: 800000, note: 'New homes up to $800,000 (up to $1,000,000 north of the 26th parallel).' },
  },
  SA: {
    name: 'South Australia',
    source: 'https://revenuesa.sa.gov.au/stamp-duty/rate-of-stamp-duty',
    agency: 'RevenueSA', per100: true,
    bands: [[0, 0, 1], [12000, 120, 2], [30000, 480, 3], [50000, 1080, 3.5], [100000, 2830, 4], [200000, 6830, 4.25], [250000, 8955, 4.75], [300000, 11330, 5], [500000, 21330, 5.5]],
    grant: { amount: 15000, note: 'New homes, no price limit.' },
  },
  TAS: {
    name: 'Tasmania',
    source: 'https://www.sro.tas.gov.au/property-transfer-duties/rates-of-duty',
    agency: 'State Revenue Office Tasmania', per100: true,
    bands: [[0, 50, 0], [3000, 50, 1.75], [25000, 435, 2.25], [75000, 1560, 3.5], [200000, 5935, 4], [375000, 12935, 4.25], [725000, 27810, 4.5]],
    grant: { amount: 20000, note: 'New homes, for transactions starting 1 July 2026 to 30 June 2027.' },
  },
  ACT: {
    name: 'Australian Capital Territory',
    source: 'https://www.revenue.act.gov.au/rates-and-property-charges/conveyance-duty-stamp-duty/conveyance-duty-for-non-commercial-property',
    agency: 'ACT Revenue Office', per100: true,
    bands: [[0, 0, 1.2], [200000, 2400, 2.2], [300000, 4600, 3.4], [500000, 11400, 4.32], [750000, 22200, 5.9], [1000000, 36950, 6.4], [1455000, null, 4.54]],
    live: { bands: [[0, 0, 0.28], [260000, 728, 2.2], [300000, 1608, 3.4], [500000, 8408, 4.32], [750000, 19208, 5.9], [1000000, 33958, 6.4], [1455000, null, 4.54]] },
    grant: null,
  },
  NT: {
    name: 'Northern Territory',
    source: 'https://nt.gov.au/property/buying-and-selling-a-home/settle-the-sale/stamp-duty-buying-or-selling-a-home/conveyance-calculator',
    agency: 'Territory Revenue Office',
    formula: true,
    grant: { amount: 50000, note: 'HomeGrown Territory grant for new homes, contracts to 30 September 2027.' },
  },
};
window.RATES = { CHECKED, TAX_YEAR, TAX, STATES };
})();
