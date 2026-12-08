// Demo data only. No real customers, orders or payments.
const CDN = 'https://cdn.shopify.com/s/files/1/0412/3269/5453/files/';

const FLAVOURS = [
  { key: 'kiwi', name: 'Kiwi', colour: '#C3E195' },
  { key: 'raspberry', name: 'Raspberry', colour: '#F4A7BB' },
  { key: 'pineapple', name: 'Pineapple', colour: '#F9E77E' },
  { key: 'citrus', name: 'Citrus', colour: '#DFE56E' },
  { key: 'mandarin', name: 'Mandarin', colour: '#F8BF6A' },
  { key: 'passionfruit', name: 'Passionfruit', colour: '#D4B6E6' },
  { key: 'grapefruit', name: 'Grapefruit', colour: '#F3AB78' },
  { key: 'chocolate', name: 'Chocolate', colour: '#D8B89A' },
  { key: 'unflavoured', name: 'Unflavoured', colour: '#CFE7F4' }
];

const MARKETS_INIT = ['AU', 'NZ', 'CA', 'US', 'INT'];
// Every product a subscriber can have. id format: s-kiwi, t-kiwi, h5, h20
const PRODUCTS = [];
FLAVOURS.forEach(f => {
  PRODUCTS.push({ id: 's-' + f.key, type: 'Sachets', flavour: f.name, name: 'Salty ' + f.name, format: 'Sachet box', price: 68.90, serves: 30, colour: f.colour, img: 'img/s_' + f.key + '.png', markets: ['AU', 'NZ', 'CA', 'US', 'INT'] });
  PRODUCTS.push({ id: 't-' + f.key, type: 'Tubs', flavour: f.name, name: 'Salty ' + f.name, format: 'Tub', price: 63.90, serves: 30, colour: f.colour, img: 'img/t_' + f.key + '.png', markets: ['AU', 'NZ'] });
});
PRODUCTS.push({ id: 'h5', type: 'Honey', flavour: 'Honey', name: 'Raw Electrolyte Honey', format: '5 sachets', price: 27.50, serves: 5, colour: '#EAF6FD', img: 'img/h_5.png', markets: ['AU'] });
PRODUCTS.push({ id: 'h20', type: 'Honey', flavour: 'Honey', name: 'Raw Electrolyte Honey', format: '20 sachets', price: 99.99, serves: 20, colour: '#EAF6FD', img: 'img/h_20.png', markets: ['AU'] });
const P = id => PRODUCTS.find(p => p.id === id);
// Shopify variants per product (mirrors the live store: an AU variant, plus a CAN variant on some products)
const SKU = { kiwi: 'KI', raspberry: 'RB', pineapple: 'PA', citrus: 'CT', mandarin: 'MA', passionfruit: 'PF', grapefruit: 'GF', chocolate: 'CH', unflavoured: 'UF' };
const CAN_SACHETS = ['kiwi', 'raspberry', 'pineapple', 'citrus', 'mandarin'], CAN_TUBS = ['mandarin'];
PRODUCTS.forEach(p => {
  const key = p.id.slice(2), t = p.id[0];
  if (p.type === 'Honey') p.variants = [{ title: p.format, sku: p.id === 'h5' ? 'REH-S5-SH' : 'REH-S20-SH' }];
  else {
    p.variants = [{ title: 'AU', sku: 'EHS-' + SKU[key] + (t === 's' ? '-SACHET-30' : '-TUB-30') }];
    if ((t === 's' ? CAN_SACHETS : CAN_TUBS).includes(key)) p.variants.push({ title: 'CAN', sku: 'EDHS-' + (t === 's' ? 'S30' : 'T30') + '-S' + SKU[key][0] + '-CAN' });
  }
  const can = p.variants.find(v => v.title === 'CAN');
  p.vm = {};
  MARKETS_INIT.forEach(m => { p.vm[m] = !p.markets.includes(m) ? '' : m === 'CA' ? (can ? 'CAN' : '') : p.variants[0].title; });
  p.markets = Object.keys(p.vm).filter(m => p.vm[m]);
});

// Reward ladder. Discount applies from the order number shown.
const LADDER = [
  { at: 1, title: '10% off', body: 'From your first order', pct: 10, ship: false, gift: 'None' },
  { at: 3, title: '15% off + free shipping', body: 'Free AU shipping on every order from then on', pct: 15, ship: true, gift: 'None' },
  { at: 6, title: '20% off + sample pack', body: 'A free sample pack in your box', pct: 20, ship: true, gift: 'Sample pack (once)' },
  { at: 9, title: 'Free full-size product', body: 'Any flavour, added to your box', pct: 20, ship: true, gift: 'Full-size product, customer picks (once)' },
  { at: 12, title: '30% off + free express shipping', body: 'On every order from then on', pct: 30, ship: true, express: true, gift: 'None' }
];
const discountFor = orderNo => LADDER.filter(l => orderNo >= l.at).slice(-1)[0].pct;

const MARKETS = [
  { code: 'AU', name: 'Australia', freeShipping: true },
  { code: 'NZ', name: 'New Zealand', freeShipping: false },
  { code: 'CA', name: 'Canada', freeShipping: false },
  { code: 'US', name: 'North America', freeShipping: false },
  { code: 'INT', name: 'International', freeShipping: false }
];

// Today for the demo
const TODAY = new Date('2026-12-08T00:00:00');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
const fmt = d => d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtLong = d => d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
const money = n => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Seeded random so the demo looks the same every load
let seed = 42;
const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const pick = arr => arr[Math.floor(rand() * arr.length)];

const FIRST = ['Jess', 'Sam', 'Alex', 'Mia', 'Tom', 'Priya', 'Liam', 'Zoe', 'Noah', 'Ella', 'Jack', 'Ruby', 'Oscar', 'Chloe', 'Leo', 'Grace', 'Max', 'Isla', 'Ben', 'Lucy'];
const STATUSES = ['Active', 'Active', 'Active', 'Active', 'Active', 'Active', 'Paused', 'Payment failed', 'Cancelled'];

const SUBSCRIBERS = [];
for (let i = 0; i < 60; i++) {
  const lines = [];
  const n = 1 + Math.floor(rand() * 3);
  for (let j = 0; j < n; j++) {
    const prod = rand() < 0.75 ? 's-' + pick(FLAVOURS).key : (rand() < 0.6 ? 't-' + pick(FLAVOURS).key : pick(['h5', 'h20']));
    const ex = lines.find(l => l.id === prod);
    if (ex) ex.qty++; else lines.push({ id: prod, qty: 1 });
  }
  const status = i === 0 ? 'Active' : pick(STATUSES);
  const freq = i === 0 ? 1 : pick([1, 1, 1, 2, 2, 3]);
  const completed = i === 0 ? 4 : Math.floor(rand() * 14);
  const market = i === 0 ? 'AU' : pick(['AU', 'AU', 'AU', 'AU', 'NZ', 'CA', 'US']);
  const next = addDays(TODAY, i === 0 ? 10 : Math.floor(rand() * 30 * freq) + 1);
  SUBSCRIBERS.push({
    id: 1001 + i,
    first: i === 0 ? 'Jess' : FIRST[i % FIRST.length],
    last: 'Demo ' + String.fromCharCode(65 + (i % 26)),
    email: 'demo' + (1001 + i) + '@example.com',
    market, status, freq, completed, next,
    pausedUntil: status === 'Paused' ? addDays(TODAY, 20 + Math.floor(rand() * 40)) : null,
    lines: i === 0 ? [{ id: 's-kiwi', qty: 1 }, { id: 's-raspberry', qty: 1 }, { id: 'h5', qty: 1 }] : lines,
    log: [
      { when: 'Started', who: 'Customer', what: 'Subscription started' }
    ]
  });
}
const SUB = id => SUBSCRIBERS.find(s => s.id === Number(id));
const subTotals = s => {
  const subtotal = s.lines.reduce((a, l) => a + P(l.id).price * l.qty, 0);
  const serves = s.lines.reduce((a, l) => a + P(l.id).serves * l.qty, 0);
  const pct = discountFor(s.completed + 1);
  return { subtotal, serves, pct, disc: subtotal * pct / 100, total: subtotal * (1 - pct / 100) };
};

// Stock forecast: roll every active subscription forward from its next date
function forecast(days, { likely = false, market = 'All' } = {}) {
  const end = addDays(TODAY, days);
  const units = {};
  SUBSCRIBERS.filter(s => s.status === 'Active' || s.status === 'Payment failed' || (s.status === 'Paused' && s.pausedUntil < end))
    .filter(s => market === 'All' || s.market === market)
    .forEach(s => {
      let d = s.status === 'Paused' ? new Date(s.pausedUntil) : new Date(s.next);
      while (d <= end) {
        s.lines.forEach(l => { units[l.id] = (units[l.id] || 0) + l.qty; });
        d = addMonths(d, s.freq);
      }
    });
  const factor = likely ? 0.88 : 1; // assumes ~12% skip / cancel, demo figure
  return PRODUCTS.map(p => ({ ...p, units: Math.round((units[p.id] || 0) * factor) })).filter(p => p.units > 0).sort((a, b) => b.units - a.units);
}

// Editable subscription settings (demo)
const CONFIG = {
  programName: 'Salt Streak', freqs: [1, 2, 3], maxPause: 60, cutoff: 2, resetOnCancel: true, skipCounts: false, applyTo: 'New subscribers only', dirty: false,
  offers: [
    { reason: 'Too much product', offer: 'Slow it down - switch to every 2 or 3 months', on: true },
    { reason: 'Too expensive', offer: '15% off your next 2 orders', on: true },
    { reason: 'Want a new flavour', offer: 'Swap flavours instead', on: true },
    { reason: 'Travelling or a break', offer: 'Pause for up to 60 days', on: true }
  ],
  history: [{ when: '1 Dec', who: 'Georgie', what: 'Launch settings: 10% start, ladder to 30% at order 12' }]
};
