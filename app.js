// Sodii subscriptions - staging demo. All data is fake and resets on refresh.
const S = { mode: null, filter: 'All', freq: 1, cart: {}, pdpPlan: 'sub', pdpFreq: 1, pdpQty: 1, pdpFlavour: 'kiwi', shop: false, scope: 'Every order', pausePanel: false, cancel: false, reason: null, tab: 'All', search: '', fDays: 30, fLikely: false, fMarket: 'All', edit: false, sent: false, admCancel: false };
const app = document.getElementById('app');
const route = () => { const h = location.hash.replace(/^#/, ''); return h && h !== 'home' ? h.split('-') : []; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let toastT;
function toast(msg) { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600); }
const demoBar = `<div class="demo-bar">Staging demo - fake data only, no real customers or payments. Changes reset when you refresh.<a href="#home">All screens</a></div>`;
const siteHeader = on => `<header class="site-header"><a class="logo" href="#home">sodii</a><nav class="site-nav"><a href="#product-kiwi" class="${on === 'pdp' ? 'on' : ''}">Hydration Salts</a><a href="#home">Bundle &amp; Save</a><a href="#product-kiwi">Raw Electrolyte Honey</a><a href="#subscribe" class="${on === 'sub' ? 'on' : ''}">Subscription</a><a href="#account" class="${on === 'acc' ? 'on' : ''}">Account</a></nav></header>`;
const qty = (n, minus, plus, label) => `<div class="qty"><button onclick="${minus}" aria-label="Remove one ${esc(label)}">-</button><span>${n}</span><button class="plus" onclick="${plus}" aria-label="Add one ${esc(label)}">+</button></div>`;
const thumb = (p, size = 84) => `<span class="thumb" style="background:${p.colour};width:${size}px;height:${size}px"><img src="${p.img}" alt=""></span>`;

/* ---------- HUB ---------- */
function viewHub() {
  const screens = [
    ['#subscribe', 'Start a subscription', 'Landing page: one product or build my subscription'],
    ['#product-kiwi', 'Product page', 'Subscribe and save option on a product'],
    ['#account', 'Customer portal', 'What a subscriber sees in their Sodii account'],
    ['#shopacct', 'Inside Shopify customer account', 'The same portal within the Shopify account login'],
    ['#admin', 'Team admin', 'Subscribers, edits, cancellations'],
    ['#admin-settings', 'Subscription settings', 'Change the rewards ladder, frequencies, pause rules and offers'],
    ['#admin-forecast', 'Stock forecast', 'Units needed for the next 14, 30 and 60 days'],
    ['#admin-markets', 'Markets and products', 'Turn products on or off per market, free shipping rules'],
    ['#admin-klaviyo', 'Klaviyo events', 'What the app sends to Klaviyo']
  ];
  return demoBar + `<div class="wrap stack"><div><h1 style="font-size:32px">Sodii subscriptions - staging demo</h1><p class="muted" style="margin-top:6px">A clickable test of the custom subscription app. Every customer, order and number here is made up.</p></div>
  <div class="grid g3">${screens.map(s => `<a href="${s[0]}" class="card" style="background:var(--mist);text-decoration:none;display:flex;flex-direction:column;gap:6px"><b style="font-size:17px">${s[1]}</b><span class="muted">${s[2]}</span></a>`).join('')}</div></div>`;
}

/* ---------- INTERACTIVE LADDER ---------- */
const ICON = {
  tag: '<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8" r="1.5"/>',
  truck: '<path d="M2 6h11v10H2zM13 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  gift: '<path d="M3 10h18v4H3zM5 14h14v7H5zM12 10v11M12 10c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
};
const icon = (k, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICON[k]}</svg>`;
const stepIcon = l => l.at === 1 ? 'tag' : l.gift.startsWith('Full') ? 'box' : l.gift !== 'None' ? 'gift' : l.ship && !LADDER.some(x => x.at < l.at && x.ship) ? 'truck' : l === LADDER[LADDER.length - 1] ? 'star' : 'tag';
const SHIP_FEE = 9.95, EXPRESS_FEE = 14.95, GIFT_VALUE = { 'Sample pack (once)': 19.99, 'Full-size product, customer picks (once)': 68.90, 'Shaker (once)': 24.00 };
function savings(basket, orders) {
  let disc = 0, ship = 0, gifts = 0;
  for (let n = 1; n <= orders; n++) {
    disc += basket * discountFor(n) / 100;
    const cur = LADDER.filter(l => n >= l.at);
    if (cur.some(l => l.express)) ship += EXPRESS_FEE; else if (cur.some(l => l.ship)) ship += SHIP_FEE;
    const hit = LADDER.find(l => l.at === n);
    if (hit && GIFT_VALUE[hit.gift]) gifts += GIFT_VALUE[hit.gift];
  }
  let shipValue = 0; for (let n = 1; n <= orders; n++) shipValue += LADDER.filter(l => n >= l.at).some(l => l.express) ? EXPRESS_FEE : SHIP_FEE;
  const total = disc + ship + gifts, value = basket * orders + shipValue + gifts;
  return { disc, ship, gifts, total, value, pay: value - total };
}
function ladderWidget({ current = null, calc = true } = {}) {
  const top = Math.max(12, LADDER[LADDER.length - 1].at);
  const sel = S.lv || current || 6;
  const maxPct = Math.max(...LADDER.map(l => l.pct));
  const cols = Array.from({ length: top }, (_, i) => i + 1).map(n => {
    const ms = LADDER.find(l => l.at === n), pct = discountFor(n), reached = n <= sel, here = current && n === current;
    return `<button class="lstep ${reached ? 'on' : ''} ${n === sel ? 'sel' : ''}" onclick="A.lv(${n})" aria-label="Order ${n}: ${pct}% off${ms ? ', ' + esc(ms.title) : ''}">
      <span class="lmark">${ms ? `<span class="lico">${icon(stepIcon(ms), 18)}</span>` : ''}${here ? '<span class="lhere">You</span>' : ''}</span>
      <span class="lbar" style="height:${28 + pct / maxPct * 130}px"><span class="lpct">${ms || n === sel ? pct + '%' : ''}</span></span>
      <span class="lnum">${n}</span></button>`;
  }).join('');
  const unlocked = LADDER.filter(l => l.at <= sel), next = LADDER.find(l => l.at > sel);
  const basket = (S.basket || 1) * 68.90, sv = savings(basket, top);
  return `<div class="ladder">
   <div class="lhead"><div><p class="lname">${esc(CONFIG.programName)}</p><h2>${current ? (() => { const nx = LADDER.find(l => l.at >= current && l.at > 1); return `${S.first || 'Jess'}, your next order is order ${current}. ` + (nx ? (nx.at === current ? 'It unlocks ' + esc(nx.title.toLowerCase()) + '.' : (nx.at - current) + ' more after that to ' + esc(nx.title.toLowerCase()) + '.') : 'Every reward unlocked.'); })() : 'Your discount grows with every order'}</h2></div><p class="lsub">Tap a step or drag the slider to see what you get.</p></div>
   <div class="lstairs" role="group" aria-label="Reward steps">${cols}</div>
   <input class="lrange" type="range" min="1" max="${top}" value="${sel}" oninput="A.lv(this.value)" aria-label="Order number">
   <div class="ldetail">
    <div class="lcard"><p class="small" style="opacity:.75">At order ${sel}</p><p class="lbig">${discountFor(sel)}% off</p><ul>${unlocked.map(l => `<li>${icon(stepIcon(l), 16)} <span>${esc(l.title)}${l.at > 1 ? ` <span style="opacity:.65">(order ${l.at})</span>` : ''}</span></li>`).join('')}</ul>${next ? `<p class="small" style="margin-top:10px;opacity:.85">Next: <b>${esc(next.title)}</b> at order ${next.at}</p>` : '<p class="small" style="margin-top:10px">Top of the ladder - 30% off for good.</p>'}</div>
    ${calc ? `<div class="lcard light"><p class="small muted">What it's worth over your first ${top} orders</p><div class="chips" style="margin:8px 0 12px">${[1, 2, 3].map(b => `<button class="chip ${(S.basket || 1) === b ? 'on' : ''}" onclick="A.basket(${b})">${b} box${b > 1 ? 'es' : ''} a month</button>`).join('')}</div><p class="lbig" style="color:var(--navy)">${money(sv.total)}</p><div class="stack small" style="gap:4px;margin-top:6px"><div class="between"><span>Discounts</span><b>${money(sv.disc)}</b></div><div class="between"><span>Free shipping</span><b>${money(sv.ship)}</b></div><div class="between"><span>Free gifts and products</span><b>${money(sv.gifts)}</b></div></div><p class="small muted" style="margin-top:8px">Demo estimate. Assumes ${money(SHIP_FEE)} AU shipping and full RRP for gifts.</p></div>` : ''}
   </div>
   <p class="small" style="opacity:.75">Every order also earns Ⓢircle points. Pausing keeps your place. Cancelling starts you from order 1.</p></div>`;
}

/* ---------- SUBSCRIBE LANDING ---------- */
function ladderPills() {
  return `<div class="grid g5" style="max-width:1180px;margin:26px auto 0">${LADDER.map((l, i) => `<div style="border:1px solid rgba(255,255,255,.5);border-radius:999px;padding:10px 8px;${i === 4 ? 'background:var(--sky);color:var(--navy);border-color:var(--sky)' : ''}"><p style="font-weight:600;font-size:16px">${l.at === 9 ? 'Free full-size' : l.pct + '% off' + (l.at === 12 ? ' for good' : '')}</p><p class="small" style="opacity:.85">${l.at === 1 ? 'From your first order' : (l.at === 3 ? '+ free shipping at order 3' : l.at === 6 ? '+ sample pack at order 6' : l.at === 9 ? 'Your pick at order 9' : 'From order 12')}</p></div>`).join('')}</div>`;
}
function viewSubscribe() {
  const steps = LADDER.slice(1);
  const months = S.period || 12;
  const WB = S.wb || (S.wb = { sachet: 1, tub: 0, h5: 0, h20: 0 });
  const WTYPES = [['sachet', 'Sachet box', 68.90, 's-raspberry', '30 serves'], ['tub', 'Tub', 63.90, 't-pineapple', '30 serves'], ['h5', 'Honey, 5 sachets', 27.50, 'h5', '5 serves'], ['h20', 'Honey, 20 sachets', 99.99, 'h20', '20 serves']];
  const wItems = WTYPES.reduce((n, t) => n + WB[t[0]], 0), wBasket = WTYPES.reduce((n, t) => n + WB[t[0]] * t[2], 0);
  const sv = savings(wBasket || 68.90, months);
  const arrowBtn = (label, on, solid) => `<button class="pillbtn ${solid ? 'solid' : ''}" onclick="${on}"><span>${label}</span><i aria-hidden="true">&rarr;</i></button>`;
  const BOLT = '<path d="M13 3 6 13h5l-1 8 7-10h-5l1-8z"/>';
  const ARROW = `<svg class="g-arrow" viewBox="0 0 34 30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6c14-2 24 4 26 18"/><path d="M23 19l5 6 4-7"/></svg>`;
  const rewardVis = l => {
    const add = l.at === 9 ? ['t-kiwi', 'Free full-size'] : GIFT_VALUE[l.gift] ? ['sample', 'Free sample pack'] : null;
    return `<span class="g-reward"><span class="g-yours"><span class="g-lbl">Your order ${ARROW}</span><span class="g-bundle"><img src="${P('s-raspberry').img}" alt=""><img src="${P('h5').img}" alt=""></span></span><span class="g-slot">${add ? `<span class="g-plus">+</span><span class="g-add"><img src="${add[0] === 'sample' ? 'img/sample_pack.png' : P(add[0]).img}" alt="${add[1]}"><small>${add[1]}</small></span>` : ''}</span></span>`;
  };
  const stepProducts = [['s-raspberry', 's-pineapple'], ['h5', 's-passionfruit'], ['t-kiwi', 's-citrus'], ['t-raspberry', 'h20', 's-mandarin']];
  const stepValue = l => GIFT_VALUE[l.gift] ? 'Valued at<b>' + money(GIFT_VALUE[l.gift]).replace('.00', '') + '</b>' : l.express ? 'Free<b>express</b>' : l.ship && l.at === (LADDER.find(x => x.ship) || {}).at ? 'Free<b>shipping</b>' : '';
  const hero = S.mode ? `<section class="sky slim"><div class="slim-in"><span class="lime">${esc(CONFIG.programName)}</span><div class="ssteps">${LADDER.map((l, i) => `<span class="sstep"><span><em>${i === 0 ? 'First order' : 'Order ' + l.at}</em><b>${l.at === 9 ? 'Free full-size' : l.pct + '% off'}</b><small>${i === 0 ? 'To start' : l.at === 9 ? 'Your pick' : l.express ? '+ free express' : GIFT_VALUE[l.gift] ? '+ sample pack' : l.ship ? '+ free shipping' : ''}</small></span></span>`).join('<span class="sline" aria-hidden="true"></span>')}</div></div></section>` : `
  <section class="sky"><div class="clouds" aria-hidden="true"></div>
   <div class="sky-in">
    <span class="lime">Subscribe &amp; save</span>
    <h1 class="light-h">Stay salty for less</h1>
    <p class="sky-sub">Start at ${LADDER[0].pct}% off your first order. The longer you subscribe, the more you save.</p>
    <div class="float-row" aria-hidden="true">${['h5', 's-raspberry', 't-passionfruit', 's-kiwi', 't-pineapple', 'h20'].map((id, i) => `<img src="${P(id).img}" alt="" style="--r:${[-8, 4, -2, 6, -5, 8].at(i)}deg">`).join('')}</div>
    <div class="chips" style="justify-content:center">${arrowBtn('Subscribe to one product', "A.mode('one')", true)}${arrowBtn('Build my subscription', "A.mode('build')")}</div>
    <a href="#account" class="small" style="color:#fff;font-weight:500">Already subscribed? Manage my subscription</a>
   </div>
   <div class="sky-in" style="margin-top:56px">
    <span class="lime">${esc(CONFIG.programName)}</span>
    <h2 class="light-h" style="font-size:clamp(28px,3.4vw,40px)">Every order takes you a step up</h2>
    <p class="sky-sub">Your discount grows the longer you stay. Pause and you keep your place.</p>
    <p class="g-note">Your products and order stay the same. Each reward is added on top as you go.</p><div class="glass-grid">${steps.map((l, i) => { const v = stepValue(l); return `<button class="glass ${S.lv && S.lv >= l.at ? 'on' : ''}" onclick="A.lv(${l.at})"><span class="g-left"><span class="g-eyebrow">Order ${l.at}</span><span class="g-big ${l.at === 9 ? 'sm' : ''}">${l.at === 9 ? 'Free full-size' : l.pct + '% off'}</span><span class="g-tag">${l.at === 9 ? '+ still ' + l.pct + '% off' : '+ ' + esc(l.title.replace(/^\d+% off \+ /, ''))}</span></span>${rewardVis(l)}${v ? `<span class="g-val">${v}</span>` : ''}</button>`; }).join('')}</div>
   </div>
   <div class="sky-in" style="margin-top:48px">
    <div class="worth2 calm brandcalc">
     ${!S.wstep ? `<span class="lime">Savings calculator</span><h3 class="light-h wq">How much could you save?</h3><p style="opacity:.95;max-width:420px">Two quick questions and we'll show what ${esc(CONFIG.programName)} saves you, and what you get on top.</p>${arrowBtn('Show my savings', 'A.wstep(1)', false)}` : `
     <p class="small" style="opacity:.9">Show my savings - step ${S.wstep} of 3</p>
     <div class="wdots" aria-hidden="true">${[1, 2, 3].map(n => `<span class="${S.wstep >= n ? 'on' : ''}"></span>`).join('')}</div>`}
     ${!S.wstep ? '' : S.wstep === 1 ? `<h3 class="light-h wq">What would you get each month?</h3>
      <div class="wprod">${WTYPES.map(t => `<div class="wp ${WB[t[0]] ? 'on' : ''}"><img src="${P(t[3]).img}" alt=""><b>${t[1]}</b><small>${t[4]} - ${money(t[2])}</small><div class="qty light">${''}<button onclick="A.wb('${t[0]}',-1)" aria-label="Remove one ${t[1]}">-</button><span>${WB[t[0]]}</span><button class="plus" onclick="A.wb('${t[0]}',1)" aria-label="Add one ${t[1]}">+</button></div></div>`).join('')}</div>
      <p style="opacity:.95">${wItems} product${wItems === 1 ? '' : 's'} a month - ${money(wBasket)} at full price</p>
      ${wItems ? arrowBtn('Next', 'A.wstep(2)', false) : '<p class="small">Add at least one product.</p>'}`
      : S.wstep === 2 ? `<h3 class="light-h wq">For how long?</h3><div class="wopts">${[3, 6, 12].map(m => `<button class="wopt" onclick="A.wpick('period',${m})"><b>${m}</b><span>months</span><small>${LADDER.filter(l => l.at <= m && l.at > 1).length} reward${LADDER.filter(l => l.at <= m && l.at > 1).length === 1 ? '' : 's'} unlocked</small></button>`).join('')}</div><button class="link" style="color:#fff" onclick="A.wstep(1)">Back</button>`
      : `<p class="wbig">You'd save <b>$${Math.round(sv.total).toLocaleString('en-AU')}</b></p>
     <p style="font-size:16px;opacity:.95">over ${months} months, paying about <b>${money(sv.pay / months)}</b> a month</p>
     ${(sv.ship || LADDER.some(l => l.at <= months && GIFT_VALUE[l.gift])) ? `<div class="wvals"><p class="small" style="width:100%;opacity:.95">Plus</p>
      ${sv.ship ? `<div class="wv"><span class="wcirc">Valued at<b>$${Math.round(sv.ship)}</b></span><span>Free shipping</span></div>` : ''}
      ${LADDER.filter(l => l.at <= months && GIFT_VALUE[l.gift]).map(l => `<div class="wv"><span class="wcirc">Valued at<b>$${Math.round(GIFT_VALUE[l.gift])}</b></span><span>${l.gift.startsWith('Full') ? 'Free full-size' : 'Sample pack'}</span></div>`).join('')}
     </div>` : ''}
     <div style="display:flex;flex-direction:column;align-items:center;gap:10px">${arrowBtn('Start my subscription', "A.mode('build')", false)}<button class="link" style="color:#fff" onclick="A.wstep(1)">Try again</button></div><p class="small" style="opacity:.75;margin:0">Estimate only.</p>`}
    </div>
    <p class="small sky-foot">Every order also earns Ⓢircle points. Cancelling starts you again from order 1.</p>
    <p class="sky-foot" style="font-size:15px;font-weight:500">Stay salty</p>
   </div>
  </section>
  ${S.lvPop ? (() => { const l = LADDER.find(x => x.at === S.lvPop) || LADDER[0], n = l.at, prev = LADDER.filter(x => x.at < n).slice(-1)[0], before = LADDER.filter(x => x.at < n && x.at > 1);
    const rows = [];
    if (!prev || prev.pct !== l.pct) rows.push([`${l.pct}% off every order`, prev ? `Up from ${prev.pct}%` : 'From your first order']);
    if (l.express && !(prev && prev.express)) rows.push(['Free express shipping', `Worth ${money(EXPRESS_FEE)} on every order`]);
    else if (l.ship && !(prev && prev.ship)) rows.push(['Free shipping', `Worth ${money(SHIP_FEE)} on every order`]);
    if (GIFT_VALUE[l.gift]) rows.push([l.gift.startsWith('Full') ? 'A free full-size product, your pick' : 'A free sample pack', `Valued at ${money(GIFT_VALUE[l.gift])}, added to this order`]);
    const keep = [];
    if (prev && prev.pct === l.pct) keep.push(l.pct + '% off');
    if (prev && prev.ship && !l.express) keep.push('free shipping');
    if (prev && prev.express) keep.push('free express shipping');
    return `<div class="lvpop-bg" onclick="if(event.target===this)A.lvClose()"><div class="lvpop" role="dialog" aria-modal="true" aria-label="What you unlock at order ${n}"><button class="lvpop-x" onclick="A.lvClose()" aria-label="Close">&times;</button>
     <span class="lime">Order ${n}</span><h3 class="light-h">${esc(l.title)}</h3><p class="lvpop-k">What you unlock</p>
     <div class="lvpop-rows">${rows.map(r => `<div><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</div>
     ${keep.length ? `<p class="lvpop-k">You keep ${keep.join(' and ')} from earlier steps.</p>` : ''}
     <button class="lvpop-each" onclick="A.lvClose();document.querySelector('.brandcalc').scrollIntoView({behavior:'smooth',block:'center'})"><span>See what you'd save on your order</span><i aria-hidden="true">&rarr;</i></button>
    </div></div>`; })() : ''}
  <section class="photo-split"><img src="img/live_unbox.jpg" alt="Unboxing a Sodii delivery"><div class="stack" style="justify-content:center;gap:14px"><span class="lime" style="align-self:flex-start">Set and forget</span><h2 class="light-h" style="color:var(--navy);font-size:clamp(28px,3vw,38px);text-align:left">Your hydration, handled</h2><p class="muted">Pick your flavours once and we'll deliver every month, 2 months or 3 months. Swap flavours, change your date or pause for up to ${CONFIG.maxPause} days from your account.</p><img src="img/live_van.jpg" alt="The Sodii van" style="width:100%;max-width:360px;aspect-ratio:1/1;object-fit:cover;border-radius:20px"></div></section>`;
  if (!S.mode) {
    const card = (mode, bg, imgs, title, body, cta) => `<button onclick="A.mode('${mode}')" style="text-align:left;background:#EAF6FD;border:none;border-radius:24px;padding:0;overflow:hidden;display:flex;flex-direction:column"><span style="width:100%;aspect-ratio:1/1;background:${bg};display:flex;align-items:center;justify-content:center">${imgs}</span><span style="padding:22px;display:block"><b style="font-size:21px;display:block">${title}</b><span class="muted" style="display:block;margin-top:6px;line-height:1.5">${body}</span><span class="btn" style="margin-top:16px">${cta}</span></span></button>`;
    const cut = (id, h, r, z = 1, x = 0) => `<img src="${P(id).img}" alt="" style="height:${h}%;max-width:${z > 1 ? 46 : 34}%;object-fit:contain;transform:rotate(${r}deg);z-index:${z};position:relative;margin:0 -4%">`;
    const ccard = (mode, tagline, bg, imgs, title, body, cta) => `<button class="ccard" onclick="A.mode('${mode}')"><span class="ccard-img" style="--bg:${bg}"><span class="lime ctag">${tagline}</span>${imgs}</span><span class="ccard-txt"><span class="ccard-title">${title}</span><span class="muted">${body}</span><span class="pillbtn solid" style="align-self:flex-start;margin-top:8px"><span>${cta}</span><i aria-hidden="true">&rarr;</i></span></span></button>`;
    return demoBar + siteHeader('sub') + hero + `<section class="choose"><div class="choose-in">
    <span class="lime" style="align-self:center">Get started</span><h2 class="light-h" style="color:var(--navy);font-size:clamp(30px,3.6vw,44px)">How would you like to subscribe?</h2>
    <div class="grid g2" style="gap:22px;width:100%">
    ${ccard('one', 'Simplest', '#F4A7BB', cut('s-raspberry', 74, -4), 'One product', 'Know your favourite? Pick one flavour in sachets or a tub, or Electrolyte Honey, and choose how often.', 'Choose my product')}
    ${ccard('build', 'Most flexible', '#F9E77E', cut('s-pineapple', 40, -8, 1) + cut('t-passionfruit', 48, 0, 2) + cut('s-kiwi', 40, 8, 1), 'Build my subscription', 'Mix flavours, sachets, tubs and honey. Add as many products as you like to every delivery.', 'Build my subscription')}
    </div><p class="small muted" style="text-align:center">Either way, you can add, swap or remove products from your account before any order.</p></div></section>`;
  }
  const one = S.mode === 'one';
  const list = PRODUCTS.filter(p => S.filter === 'All' || p.type === S.filter);
  const lines = PRODUCTS.filter(p => S.cart[p.id]);
  const subtotal = lines.reduce((a, p) => a + p.price * S.cart[p.id], 0);
  const serves = lines.reduce((a, p) => a + p.serves * S.cart[p.id], 0);
  const TOP = ['s-raspberry', 's-pineapple', 's-passionfruit', 't-pineapple', 't-passionfruit'];
  const ORDER = ['HONEY', 's-raspberry', 's-pineapple', 's-passionfruit', 't-pineapple', 's-mandarin', 't-passionfruit', 't-mandarin', 's-kiwi', 's-citrus', 't-citrus', 's-chocolate', 's-grapefruit', 't-raspberry', 't-kiwi', 's-unflavoured', 't-grapefruit', 't-chocolate', 't-unflavoured'];
  const bbList = ORDER.map(id => id === 'HONEY' ? P(S.hsize || 'h5') : P(id)).filter(p => p && p.markets.includes('AU') && (S.filter === 'All' || p.type === S.filter));
  const filters = [['All', 'All Products'], ['Sachets', 'Hydration - Sachets'], ['Tubs', 'Hydration - Tubs'], ['Honey', 'Raw Electrolyte Honey']];
  return demoBar + siteHeader('sub') + hero + `<section class="wrap stack" style="max-width:1360px">
  <div><button class="link" style="text-decoration:none;font-weight:600;color:var(--navy)" onclick="A.mode(null)">&lt; Change how I subscribe</button><h2 style="font-size:26px;font-weight:600">${one ? 'Pick your product' : 'Build your subscription'}</h2>${one ? '<p class="small muted">Want more than one? Add as many as you like.</p>' : ''}</div>
  <div class="bb-filters">${filters.map(f => `<button class="bb-pill ${S.filter === f[0] ? 'on' : ''}" onclick="A.filter('${f[0]}')">${f[1]}</button>`).join('')}</div>
  <div class="row" style="gap:24px">
   <div class="grow bb-grid">${bbList.map(p => { const isH = p.type === 'Honey'; const n = S.cart[p.id] || 0; const lbl = esc((isH ? 'Raw Electrolyte Honey ' : p.name + ' ') + p.format);
    return `<div class="bb ${n ? 'on' : ''}" style="background:${p.colour}">${TOP.includes(p.id) ? '<span class="bb-badge">Top Flavour</span>' : ''}<div class="bb-pic"><img src="${p.img}" alt="${lbl}" loading="lazy"></div>
     <b class="bb-name">${isH ? 'Raw Electrolyte Honey' : p.name}</b>${isH ? `<div class="bb-sizes">${['h5', 'h20'].map(h => `<button class="${p.id === h ? 'on' : ''}" onclick="A.hsize('${h}')">${P(h).format.replace('sachets', 'Sachets')}</button>`).join('')}</div>` : `<span class="bb-sub">${p.type === 'Tubs' ? 'Tub' : 'Sachets'}</span>`}
     <div class="bb-foot"><span>${money(p.price)}</span>${n ? `<div class="bb-qty"><button onclick="A.cart('${p.id}',-1)" aria-label="Remove one ${lbl}">-</button><span>${n}</span><button onclick="A.cart('${p.id}',1)" aria-label="Add one ${lbl}">+</button></div>` : `<button class="bb-add ${n ? 'on' : ''}" onclick="A.add('${p.id}')" aria-label="Add ${lbl}">+</button>`}</div></div>`; }).join('')}</div>
   <aside class="side" style="position:sticky;top:12px;background:var(--grey);border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:14px">
    <h3 style="text-align:center;font-size:20px;font-weight:600">Your subscription</h3>
    ${lines.length ? lines.map(p => `<div style="display:flex;gap:10px;align-items:center;background:#fff;border-radius:14px;padding:8px">${thumb(p, 52)}<div style="flex:1;min-width:0"><b style="font-size:13px">${p.name}</b><p class="small muted">${p.format} - ${money(p.price)}</p></div>${qty(S.cart[p.id], `A.cart('${p.id}',-1)`, `A.cart('${p.id}',1)`, p.name)}</div>`).join('') : `<p class="small muted" style="text-align:center;border:1px dashed #9AA6B8;border-radius:999px;padding:10px">${one ? 'Select a product to get started.' : 'Your subscription is empty. Add products to get started.'}</p>`}
    <div class="stack" style="gap:8px"><b style="font-size:13px">Deliver every</b><div class="chips">${CONFIG.freqs.map(m => `<button class="chip ${S.freq === m ? 'on' : ''}" style="flex:1" onclick="A.freq(${m})">${m === 1 ? '1 Month' : m + ' Months'}</button>`).join('')}</div></div>
    <div style="border-top:1px solid #D5DBE3;padding-top:12px" class="stack small"><div class="between" style="font-size:14px"><span>Subtotal</span><span>${money(subtotal)}</span></div><div class="between" style="font-size:14px"><span>Subscriber discount (${LADDER[0].pct}%)</span><span>-${money(subtotal * LADDER[0].pct / 100)}</span></div><div class="between" style="font-size:17px;font-weight:700"><span>Total</span><span>${money(subtotal * (1 - LADDER[0].pct / 100))}</span></div></div>
    <button class="btn" ${lines.length ? '' : 'disabled'} onclick="A.checkout()">Start my subscription</button>
    <p class="small muted" style="text-align:center">Your discount rises to 15% at order 3. No lock-in - pause up to 60 days or cancel anytime.</p>
   </aside></div></section>`;
}

/* ---------- PRODUCT PAGE ---------- */
function viewProduct(key) {
  const f = FLAVOURS.find(x => x.key === key) || FLAVOURS[0];
  const p = P('s-' + f.key);
  const sub = S.pdpPlan === 'sub';
  const full = p.price * S.pdpQty;
  return demoBar + siteHeader('pdp') + `<section class="wrap row" style="gap:40px">
  <div class="grow" style="flex-basis:440px"><div style="aspect-ratio:1/1;border-radius:20px;background:${f.colour};display:flex;align-items:center;justify-content:center"><img src="${p.img}" alt="${f.name} sachet box" style="max-height:80%"></div>
  <div class="chips" style="margin-top:12px">${FLAVOURS.map(x => `<a href="#product-${x.key}" class="chip ${x.key === f.key ? 'on' : ''}" style="text-decoration:none">${x.name}</a>`).join('')}</div></div>
  <div class="side stack" style="flex-basis:440px">
   <p class="small muted">Hydration Salts / Sachets</p><h1 style="font-size:30px;font-weight:600;line-height:1.2">${f.name} Everyday Hydration Salts - Sachets</h1><p class="muted">30 single-serve sachets per box.</p>
   <button onclick="A.pdp('sub')" style="text-align:left;background:#fff;border:2px solid ${sub ? 'var(--navy)' : '#CBD5E1'};border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:8px"><span class="between" style="width:100%"><b style="font-size:16px">${sub ? '&#9679;' : '&#9675;'} Subscribe and save 10%</b><span style="text-align:right"><b>${money(full * .9)}</b><br><s class="small muted">${money(full)}</s></span></span><span class="small" style="line-height:1.7;padding-left:20px">- 10% off now, 15% + free shipping from order 3<br>- 20% off + a sample pack at order 6, a free full-size at order 9<br>- 30% off for good from order 12<br>- Add more products or swap flavours anytime</span></button>
   ${sub ? `<div class="stack" style="gap:8px"><b style="font-size:13px">Deliver every</b><div class="chips">${CONFIG.freqs.map(m => `<button class="chip ${S.pdpFreq === m ? 'on' : ''}" style="flex:1" onclick="A.pdpFreq(${m})">${m === 1 ? '1 Month' : m + ' Months'}</button>`).join('')}</div></div>` : ''}
   <button onclick="A.pdp('once')" style="text-align:left;background:#fff;border:2px solid ${!sub ? 'var(--navy)' : '#CBD5E1'};border-radius:16px;padding:16px 18px" class="between"><b style="font-size:16px">${!sub ? '&#9679;' : '&#9675;'} One-time purchase</b><b>${money(full)}</b></button>
   <div style="display:flex;gap:10px"><div style="border:1px solid #CBD5E1;border-radius:999px;padding:4px 8px">${qty(S.pdpQty, 'A.pdpQty(-1)', 'A.pdpQty(1)', 'box')}</div><button class="btn" style="flex:1" onclick="${sub ? 'A.pdpSub()' : "A.toast('Added to cart (demo)')"}">${sub ? 'Start my subscription' : 'Add to cart'}</button></div>
   <p class="small muted">${S.pdpQty * 30} serves${sub ? (S.pdpFreq === 1 ? ' every month' : ' every ' + S.pdpFreq + ' months') + '. No lock-in, cancel anytime.' : '.'}</p>
   <div class="between" style="background:var(--mist);border-radius:16px;padding:16px 18px"><div><b>Want more than one product?</b><p class="small muted">Mix flavours, sachets, tubs and honey in one subscription.</p></div><a href="#subscribe" style="font-weight:600" onclick="S.mode='build'">Start a subscription</a></div>
  </div></section>`;
}

/* ---------- CUSTOMER PORTAL ---------- */
function viewAccount() {
  const s = SUB(1001), t = subTotals(s), c = s.completed, nextNo = c + 1;
  const nextM = LADDER.slice(1).find(l => c < l.at);
  const paused = !!s.pausedUntilDemo;
  const ms = LADDER.slice(1).map(l => { const done = c >= l.at, next = l === nextM; return `<div class="ms ${done ? 'done' : next ? 'next' : ''}"><span class="when">Order ${l.at}</span><b style="font-size:15px;line-height:1.3">${l.title}</b><span class="small" style="opacity:.85">${l.body}</span><b class="small" style="margin-top:6px">${done ? 'Unlocked' : next ? 'Up next - ' + (l.at - c) + ' to go' : 'Locked'}</b></div>`; }).join('');
  const header = `<header class="site-header"><a class="logo" href="#home">sodii</a><nav class="site-nav"><a href="#account" class="on">My subscription</a><a href="#account">Orders</a><a href="#account">Profile</a></nav><span class="muted">Hi ${s.first}</span></header>`;
  const soFar = savings(t.subtotal, c), thisOrderSave = t.disc + (LADDER.filter(l => nextNo >= l.at).some(l => l.express) ? EXPRESS_FEE : LADDER.filter(l => nextNo >= l.at).some(l => l.ship) ? SHIP_FEE : 0);
  const yearSave = savings(t.subtotal, 12).total, nxt = LADDER.find(l => l.at > c), marks = LADDER, up = LADDER.find(l => l.at > nextNo);
  const topAt = Math.max(12, LADDER[LADDER.length - 1].at), pos = Math.min(100, (nextNo - 1) / (topAt - 1) * 100);
  const heroBlock = `<section class="sky phero"><div class="clouds" aria-hidden="true"></div><div class="phero-in">
   <div class="pnext">
    <span class="lime">${paused ? 'Paused' : s.skipped ? 'Order skipped' : 'Next order - order ' + nextNo}</span>
    <h1 class="light-h" style="text-align:left;font-size:clamp(34px,4vw,50px)">${paused ? 'Back on ' + fmt(s.pausedUntilDemo) : fmtLong(s.next)}</h1>
    <p style="opacity:.95">${s.lines.reduce((n, l) => n + l.qty, 0)} items, ${s.freq === 1 ? 'every month' : 'every ' + s.freq + ' months'} - <b>${money(t.total)}</b> <span style="opacity:.85">(${t.pct}% off${c >= 2 ? ', free shipping' : ''})</span></p>
    <div class="chips"><button class="pillbtn solid" onclick="A.shop(true)"><span>Change products</span><i aria-hidden="true">&rarr;</i></button><button class="pillbtn" onclick="A.toast('Date picker would open here (demo)')"><span>Change date</span><i aria-hidden="true">&rarr;</i></button><button class="pillbtn" onclick="A.toast('Order sent - ships within 2 days (demo)')"><span>Send it now</span><i aria-hidden="true">&rarr;</i></button></div>
   </div>
   <div class="glass pstreak pst2">
    <div class="between"><span class="lime">${esc(CONFIG.programName)}</span><span class="small">Order ${nextNo} of ${topAt}</span></div>
    <h2 class="light-h pst2-h">${up ? `${up.at - nextNo === 0 ? 'This order' : up.at - nextNo === 1 ? '1 more order' : (up.at - nextNo) + ' more orders'} to <b>${esc(up.title)}</b>` : 'Every reward unlocked. Thanks for staying salty.'}</h2>
    ${streakSteps(nextNo, 'on-sky compact')}
    <p class="pst2-foot"><span>Saved so far <b>${money(soFar.total)}</b></span><span>This order saves <b>${money(thisOrderSave)}</b></span></p>
   </div>
  </div></section>`;
  let products;
  if (!S.shop) {
    const shot = s.lines.flatMap(l => Array(Math.min(l.qty, 3)).fill(l.id)).slice(0, 6);
    products = `<section class="card ocard"><div class="between" style="align-items:baseline"><h2 class="ph">What's in your order</h2><p class="small muted">Change anything up to 2 days before your order date</p></div>
    ${s.lines.length ? `<div class="obox">
     <div class="oshot"><div class="clouds" aria-hidden="true"></div><div class="oshot-imgs n${shot.length}">${shot.map((id, i) => `<img src="${P(id).img}" alt="" style="z-index:${10 - Math.abs(i - (shot.length - 1) / 2) * 2}">`).join('')}</div><span class="oshot-tag">Delivered ${s.freq === 1 ? 'every month' : 'every ' + s.freq + ' months'}</span></div>
     <div class="olist">${s.lines.map(l => { const p = P(l.id); return `<div class="oline"><span class="othumb" style="background:${p.colour}"><img src="${p.img}" alt=""></span><div class="oname"><b>${p.flavour === 'Honey' ? 'Electrolyte Honey' : p.name}</b><span>${p.format} - ${p.serves} serves</span></div>${qty(l.qty, `A.line('${l.id}',-1)`, `A.line('${l.id}',1)`, p.name)}<b class="oprice">${money(p.price * l.qty)}</b></div>`; }).join('')}
      <button class="pillbtn solid" style="align-self:flex-start;margin-top:14px" onclick="A.shop(true)"><span>Add or swap products</span><i aria-hidden="true">&rarr;</i></button></div>
    </div>` : `<p class="muted">Nothing in your next order yet.</p><button class="pillbtn solid" style="align-self:flex-start" onclick="A.shop(true)"><span>Add products</span><i aria-hidden="true">&rarr;</i></button>`}</section>`;
  } else {
    const avail = PRODUCTS.filter(p => p.markets.includes(s.market)).filter(p => S.filter === 'All' || p.type === S.filter);
    products = `<section class="card stack"><div class="between"><div><button class="link" style="text-decoration:none;font-weight:600;color:var(--navy)" onclick="A.shop(false)">&lt; Back to my order</button><h2 style="font-size:20px;font-weight:600">Available products</h2></div><div class="chips">${['Next order only', 'Every order'].map(x => `<button class="chip ${S.scope === x ? 'on' : ''}" onclick="A.scope('${x}')">${x}</button>`).join('')}</div></div>
    <div class="chips">${[['All', 'All'], ['Sachets', 'Sachets'], ['Tubs', 'Tubs'], ['Honey', 'Honey']].map(f => `<button class="chip ${S.filter === f[0] ? 'on' : ''}" onclick="A.filter('${f[0]}')">${f[1]}</button>`).join('')}</div>
    <div class="grid g3">${avail.map(p => { const l = s.lines.find(x => x.id === p.id), n = l ? l.qty : 0; return `<div class="tile ${n ? 'on' : ''}" style="background:${p.colour}"><div class="pic"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy"></div><div class="between"><div><b>${p.flavour === 'Honey' ? 'Electrolyte Honey' : p.flavour}</b><p class="small">${p.format} - ${money(p.price)}</p></div>${qty(n, `A.line('${p.id}',-1)`, `A.line('${p.id}',1)`, p.name)}</div></div>`; }).join('')}</div>
    <button class="btn" style="align-self:flex-start" onclick="A.shop(false)">Done - back to my order</button></section>`;
  }
  const reasons = { 'Too much product': ['Slow it down instead', 'Switch to every 2 or 3 months and keep your rewards.', 'Change frequency'], 'Too expensive': ['15% off your next 2 orders', 'A thank-you for sticking with us. Applied automatically.', 'Claim offer'], 'Want a new flavour': ['Swap flavours instead', 'Try any of our 9 flavours, tubs or Electrolyte Honey.', 'Swap products'], 'Travelling or a break': ['Pause for up to 60 days', 'Your rewards progress is kept while paused.', 'Pause instead'], 'Something else': null };
  const offer = S.reason && reasons[S.reason];
  const cancelBlock = S.cancel ? `<section class="card stack" style="border:2px solid var(--navy)"><h2 style="font-size:20px;font-weight:600">Before you go - you're ${c} orders in</h2><p class="muted">Cancelling resets your rewards to order 1. You'd lose ${c >= 3 ? '15% off, free shipping' : 'your progress to free shipping'}${c >= 6 ? ' and 20% off' : ''}.</p><b>What's the main reason?</b><div class="chips">${Object.keys(reasons).map(r => `<button class="chip ${S.reason === r ? 'on' : ''}" onclick="A.reason('${r}')">${r}</button>`).join('')}</div>${offer ? `<div class="between" style="background:var(--mist);border-radius:14px;padding:18px"><div><b>${offer[0]}</b><p class="small muted">${offer[1]}</p></div><button class="btn" onclick="A.keep('${esc(offer[2])}')">${offer[2]}</button></div>` : ''}<div class="chips"><button class="link" style="color:var(--navy);font-weight:600" onclick="A.cancel(false)">Keep my subscription</button><button class="link" onclick="A.toast('Subscription cancelled (demo) - rewards reset to order 1')">Cancel anyway</button></div></section>` : `<button class="link" style="align-self:flex-start" onclick="A.cancel(true)">Cancel subscription</button>`;
  const side = `<aside class="side stack"><section class="card stack" style="gap:10px"><h2 class="ph sm">Order summary</h2><div class="between"><span>Subtotal</span><span>${money(t.subtotal)}</span></div><div class="between"><span>Subscriber discount (${t.pct}%)</span><span>-${money(t.disc)}</span></div><div class="between"><span>Shipping (AU)</span><b>${c >= 2 ? 'Free - unlocked' : '$9.95'}</b></div><div class="between" style="font-size:16px;font-weight:700;border-top:1px solid var(--mist);padding-top:10px"><span>Total</span><span>${money(t.total)}</span></div></section></aside>`;
  const more = `<div class="pmore">
   <section class="card stack" style="gap:10px"><h2 class="ph sm">How often</h2><div class="chips">${CONFIG.freqs.map(m => `<button class="chip ${s.freq === m ? 'on' : ''}" style="flex:1" onclick="A.subFreq(${m})">${m === 1 ? '1 Month' : m + ' Months'}</button>`).join('')}</div></section>
   <section class="card stack" style="gap:8px"><h2 class="ph sm">Delivery and payment</h2><p>${s.first} ${s.last}, 1 Demo Street, Adelaide SA 5000</p><a href="#account" onclick="A.toast('Address editor would open (demo)');return false" style="font-weight:600;font-size:13px">Edit address</a><p style="margin-top:6px">Visa ending 4242</p><a href="#account" onclick="A.toast('Shopify secure card update would open (demo)');return false" style="font-weight:600;font-size:13px">Update card</a></section>
   <section class="card stack" style="gap:10px"><h2 class="ph sm">Subscription settings</h2><p class="small muted">Need a break? Skip one order or pause for up to 60 days.</p><div class="chips"><button class="chip" style="flex:1" onclick="A.skip()">${s.skipped ? 'Undo skip' : 'Skip next order'}</button><button class="chip" style="flex:1" onclick="A.pausePanel()">${paused ? 'Resume now' : 'Pause'}</button></div>${S.pausePanel && !paused ? `<div style="background:var(--mist);border-radius:14px;padding:14px" class="stack"><b class="small">Pause for how long?</b><div class="chips">${[14, 30, CONFIG.maxPause].filter((d, i, arr) => d <= CONFIG.maxPause && arr.indexOf(d) === i).map(d => `<button class="btn sm" onclick="A.pause(${d})">${d} days</button>`).join('')}</div><p class="small muted">Pauses are capped at 60 days and keep your rewards progress. Need longer? You would need to cancel, which resets it.</p></div>` : ''}</section></div>`;
  return demoBar + `<div class="portal-bg">${header}${heroBlock}<main class="wrap stack"><div class="row" style="gap:20px">${'<div class="grow stack">' + products + '</div>'}${side}</div>${more}${cancelBlock}</main></div>`;
}

/* ---------- ADMIN ---------- */
const adminShell = (on, body) => demoBar + `<div class="admin"><nav aria-label="Admin sections"><p style="font-size:24px;font-weight:700;letter-spacing:-1px;margin:0 12px">sodii</p><p class="small" style="color:var(--sky);margin:0 12px 16px">Subscriptions app</p>${[['subs', '#admin', 'Subscribers'], ['settings', '#admin-settings', 'Subscription settings'], ['forecast', '#admin-forecast', 'Stock forecast'], ['markets', '#admin-markets', 'Markets and products'], ['rewards', '#admin-rewards', 'Rewards rules'], ['klaviyo', '#admin-klaviyo', 'Klaviyo events']].map(n => `<a href="${n[1]}" class="${on === n[0] ? 'on' : ''}">${n[2]}</a>`).join('')}<a href="#home" style="margin-top:auto;opacity:.7">All demo screens</a></nav><main>${body}</main></div>`;
const badge = st => `<span class="pill" style="background:${{ Active: 'var(--sky)', Paused: 'var(--warn)', 'Payment failed': 'var(--err)', Cancelled: '#E2E8F0' }[st]}">${st}</span>`;
function viewAdmin() {
  const active = SUBSCRIBERS.filter(s => s.status === 'Active');
  const mrr = active.reduce((a, s) => a + subTotals(s).total / s.freq, 0);
  const rows = SUBSCRIBERS.filter(s => S.tab === 'All' || s.status === S.tab).filter(s => !S.search || (s.first + ' ' + s.last + ' ' + s.email + ' ' + s.id).toLowerCase().includes(S.search.toLowerCase()));
  const kpi = (l, v, n) => `<div class="kpi"><span class="small muted">${l}</span><b>${v}</b><span class="small muted">${n}</span></div>`;
  return adminShell('subs', `<div class="between"><div><h1 style="font-size:26px;font-weight:600">Subscribers</h1><p class="small muted">Demo data - ${SUBSCRIBERS.length} made-up subscribers</p></div><button class="btn ghost sm" onclick="A.toast('CSV export (demo)')">Export CSV</button></div>
  <div class="grid g5">${kpi('Active subscribers', active.length, 'Paused ' + SUBSCRIBERS.filter(s => s.status === 'Paused').length)}${kpi('Monthly subscription revenue', money(mrr), 'After discounts')}${kpi('Payment failed', SUBSCRIBERS.filter(s => s.status === 'Payment failed').length, 'Retrying automatically')}${kpi('On 30% (order 12+)', SUBSCRIBERS.filter(s => s.completed >= 11 && s.status !== 'Cancelled').length, 'Longest subscribers')}${kpi('Cancelled', SUBSCRIBERS.filter(s => s.status === 'Cancelled').length, 'Reset to order 1 if they return')}</div>
  <section class="panel stack"><div class="between"><div class="chips">${['All', 'Active', 'Paused', 'Payment failed', 'Cancelled'].map(t => `<button class="chip ${S.tab === t ? 'on' : ''}" onclick="A.tab('${t}')">${t}</button>`).join('')}</div><input type="search" placeholder="Search name, email or ID" value="${esc(S.search)}" oninput="A.search(this.value)" aria-label="Search subscribers" style="min-width:240px"></div>
  <div class="scroll-x"><table><thead><tr><th>Customer</th><th>Market</th><th>Products</th><th>Frequency</th><th>Next order</th><th>Orders / reward</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(s => `<tr><td><b>${s.first} ${s.last}</b><br><span class="muted">${s.email}</span></td><td>${s.market}</td><td>${s.lines.map(l => l.qty + ' x ' + P(l.id).flavour + (P(l.id).type === 'Tubs' ? ' tub' : '')).join(', ')}</td><td>${s.freq === 1 ? 'Monthly' : 'Every ' + s.freq + ' months'}</td><td>${s.status === 'Cancelled' ? '-' : s.status === 'Paused' ? 'Resumes ' + fmt(s.pausedUntil) : fmt(s.next)}</td><td>${s.completed} - ${discountFor(s.completed + 1)}% off</td><td>${badge(s.status)}</td><td><a href="#admin-sub-${s.id}" style="font-weight:600">Manage</a></td></tr>`).join('')}</tbody></table></div></section>`);
}
function viewAdminSub(id) {
  const s = SUB(id); if (!s) return adminShell('subs', '<p>Subscriber not found.</p>');
  const t = subTotals(s);
  const fields = [['First name', s.first], ['Last name', s.last], ['Email', s.email], ['Phone', '0400 000 000'], ['Address', '1 Demo Street'], ['Suburb, state, postcode', 'Adelaide SA 5000']];
  return adminShell('subs', `<a href="#admin" style="font-weight:600;text-decoration:none">&lt; Back to subscribers</a>
  <div class="between" style="align-items:flex-start"><div><div style="display:flex;gap:10px;align-items:center"><h1 style="font-size:26px;font-weight:600">${s.first} ${s.last}</h1>${badge(s.status)}</div><p class="small muted">${s.email} - ${s.market} - ${s.completed} orders completed - next is order ${s.completed + 1} (${discountFor(s.completed + 1)}% off)</p></div>
  <div class="chips"><button class="btn ghost sm" onclick="A.admLog(${s.id},'Skipped next order')">Skip next order</button><button class="btn ghost sm" onclick="A.admLog(${s.id},'Order sent now')">Send now</button><button class="btn ghost sm" onclick="A.admLog(${s.id},'Paused 30 days')">Pause (max 60 days)</button><button class="btn danger sm" onclick="A.admCancel(true)">Cancel subscription</button></div></div>
  ${S.admCancel ? `<section class="panel stack" style="border:2px solid var(--bad)"><b style="font-size:17px">Cancel on behalf of customer</b><label class="field" style="max-width:420px">Reason (sent to reporting and Klaviyo)<select><option>Customer request - email</option><option>Customer request - phone or DM</option><option>Payment failed - no response</option><option>Moved overseas</option><option>Other</option></select></label><label class="small"><input type="checkbox"> Keep rewards progress if they restart within 30 days (staff override)</label><label class="small"><input type="checkbox" checked> Email the customer a cancellation confirmation</label><p class="small muted">Stops all future charges straight away.</p><div class="chips"><button class="btn sm" style="background:var(--bad)" onclick="A.admDoCancel(${s.id})">Confirm cancellation</button><button class="link" onclick="A.admCancel(false)">Keep active</button></div></section>` : ''}
  <div class="row" style="gap:20px"><div class="grow stack">
   <section class="panel stack"><div class="between"><div><b style="font-size:18px">Products</b><p class="small muted">${s.lines.reduce((n, l) => n + l.qty, 0)} items per order</p></div><div class="aseg-wrap"><span class="small muted">Apply changes to</span><div class="lseg aseg">${['Next order only', 'All future orders'].map(x => `<button class="${S.scope === x || (x === 'All future orders' && S.scope !== 'Next order only') ? 'on' : ''}" onclick="A.scope('${x}')">${x}</button>`).join('')}</div></div></div>
   <div class="alist">${s.lines.map(l => { const p = P(l.id); return `<div class="aline"><span class="othumb" style="background:${p.colour}"><img src="${p.img}" alt=""></span>
    <div class="oname"><b>${p.flavour === 'Honey' ? 'Electrolyte Honey' : p.name}</b><span>${p.format} - ${p.serves} serves - ${money(p.price)}</span></div>
    <label class="aswap"><span>${p.type === 'Honey' ? 'Size' : 'Flavour'}</span><select onchange="A.swap(${s.id},'${l.id}',this.value)" aria-label="Swap ${esc(p.name)}">${PRODUCTS.filter(x => x.type === p.type).map(x => `<option value="${x.id}" ${x.id === l.id ? 'selected' : ''}>${x.type === 'Honey' ? x.format : x.flavour}</option>`).join('')}</select></label>
    ${qty(l.qty, `A.admLine(${s.id},'${l.id}',-1)`, `A.admLine(${s.id},'${l.id}',1)`, p.name)}
    <b class="oprice">${money(p.price * l.qty)}</b></div>`; }).join('')}</div>
   <label class="aadd"><span>+ Add a product</span><select onchange="A.admAdd(${s.id},this.value);this.value=''" aria-label="Add product"><option value=""></option>${[['Sachets', 'Sachet boxes'], ['Tubs', 'Tubs'], ['Honey', 'Electrolyte Honey']].map(g => `<optgroup label="${g[1]}">${PRODUCTS.filter(x => x.type === g[0]).map(x => `<option value="${x.id}">${x.type === 'Honey' ? 'Electrolyte Honey ' + x.format : x.flavour + ' ' + x.format.toLowerCase()}</option>`).join('')}</optgroup>`).join('')}</select></label>
   <div class="atotals"><div><span>Subtotal</span><b>${money(t.subtotal)}</b></div><div><span>Subscriber discount (${t.pct}%)</span><b>-${money(t.disc)}</b></div><div><span>Shipping</span><b>${t.ship ? money(t.ship) : 'Free'}</b></div><div class="tot"><span>Next order total</span><b>${money(t.total)}</b></div></div></section>
   <section class="panel grid g3"><label class="field">Frequency<select onchange="A.admFreq(${s.id},this.value)">${[1, 2, 3].map(m => `<option value="${m}" ${s.freq === m ? 'selected' : ''}>${m === 1 ? 'Every month' : 'Every ' + m + ' months'}</option>`).join('')}</select></label><label class="field">Next billing date<input type="date" value="${s.next.toISOString().slice(0, 10)}" onchange="A.admLog(${s.id},'Next billing date changed')"></label><label class="field">One-off discount on next order<select onchange="A.admLog(${s.id},'One-off discount added')"><option>None</option><option>10% goodwill</option><option>Free shipping</option></select></label></section>
   <section class="panel stack"><div class="between"><b style="font-size:18px">Customer details</b><button class="link" style="color:var(--navy);font-weight:600" onclick="A.edit(${s.id})">${S.edit ? 'Save changes' : 'Edit details'}</button></div><div class="grid g2">${fields.map(f => `<label class="field">${f[0]}<input type="text" value="${esc(f[1])}" ${S.edit ? '' : 'disabled'}></label>`).join('')}</div><p class="small muted">Details are read from and saved to Shopify. The app does not keep a copy.</p></section>
  </div><aside class="side stack">
   <section class="panel stack" style="gap:10px"><b style="font-size:18px">Payment</b><div class="between"><span>Visa ending 4242</span><span class="small muted">Exp 08/28</span></div>${s.status === 'Payment failed' ? `<div style="background:#FFF1EE;border-radius:10px;padding:12px" class="small"><b>Charge declined</b> - card expired. Auto-retry in 2 days, then 5 and 9 days. Paused if all fail.</div>` : ''}<button class="btn sm" onclick="A.sent()">${S.sent ? 'Card update email sent' : 'Send card update email'}</button><button class="btn ghost sm" onclick="A.admLog(${s.id},'Manual charge retry')">Retry charge now</button><p class="small muted">Cards are stored by Shopify. The team never sees or types card numbers.</p></section>
   <section class="panel stack" style="gap:8px"><b style="font-size:18px">Rewards</b><p class="small">${s.completed} orders - next order gets ${discountFor(s.completed + 1)}% off</p><div class="bar"><div style="width:${Math.min(100, s.completed / 12 * 100)}%"></div></div><button class="btn ghost sm" onclick="A.admLog(${s.id},'Order count adjusted by staff')">Adjust order count or grant reward</button></section>
   <section class="panel stack" style="gap:8px"><b style="font-size:18px">Activity log</b>${s.log.slice().reverse().map(l => `<p class="small"><b>${l.when}</b> - ${esc(l.what)} <span class="muted">(${l.who})</span></p>`).join('')}</section>
  </aside></div>`);
}
function viewSettings() {
  const C = CONFIG;
  const inp = (val, on, w = 70, type = 'number') => `<input type="${type}" value="${esc(val)}" onchange="${on}" style="width:${w}px">`;
  return adminShell('settings', `<div class="between"><div><h1 style="font-size:26px;font-weight:600">Subscription settings</h1><p class="small muted">Change how subscriptions work without a developer. Every change is versioned. Demo only.</p></div><button class="btn" onclick="A.saveSettings()">Save changes</button></div>
  <section class="panel stack"><label class="field" style="max-width:360px">Program name shown to customers${inp(CONFIG.programName, "A.cfg('programName',this.value)", 340, 'text')}</label></section>
  <section class="panel stack"><div class="between"><div><b style="font-size:18px">Rewards ladder</b><p class="small muted">Rewards are set per market, as they can differ between markets.</p></div><a class="btn ghost sm" href="#admin-rewards">Edit rewards by market</a></div></section>
  <section class="panel stack"><div><b style="font-size:18px">Delivery and customer rules</b><p class="small muted">How often customers can receive orders and what they can change.</p></div>
   <div class="srow"><div><b>Delivery options</b><p>Shown at sign up and in the customer's account. Pick at least one.</p></div><div class="sfreq">${[1, 2, 3, 4, 6].map(m => `<button class="${C.freqs.includes(m) ? 'on' : ''}" onclick="A.cfgFreq(${m})" aria-pressed="${C.freqs.includes(m)}"><i aria-hidden="true">${C.freqs.includes(m) ? '&#10003;' : ''}</i>${m === 1 ? '1 Month' : m + ' Months'}</button>`).join('')}</div></div>
   <div class="srow"><div><b>Longest pause</b><p>After this, the subscription restarts or the customer needs to cancel.</p></div><div class="snum"><button onclick="A.cfg('maxPause',${Math.max(7, C.maxPause - 7)})" aria-label="Shorter">-</button><span><b>${C.maxPause}</b> days</span><button onclick="A.cfg('maxPause',${C.maxPause + 7})" aria-label="Longer">+</button></div></div>
   <div class="srow"><div><b>Edit cut-off</b><p>Customers can't change their next order this close to the order date.</p></div><div class="snum"><button onclick="A.cfg('cutoff',${Math.max(0, C.cutoff - 1)})" aria-label="Fewer days">-</button><span><b>${C.cutoff}</b> day${C.cutoff === 1 ? '' : 's'} before</span><button onclick="A.cfg('cutoff',${C.cutoff + 1})" aria-label="More days">+</button></div></div>
   <div class="srow"><div><b>Cancelling resets rewards</b><p>A customer who cancels and comes back starts again at order 1.</p></div><button class="switch ${C.resetOnCancel ? 'on' : ''}" onclick="A.cfgToggle('resetOnCancel')" aria-label="Cancelling resets rewards"></button></div>
   <div class="srow"><div><b>Skipped orders count towards rewards</b><p>Off means a skipped order doesn't move them up the ${esc(C.programName)} ladder.</p></div><button class="switch ${C.skipCounts ? 'on' : ''}" onclick="A.cfgToggle('skipCounts')" aria-label="Skipped orders count towards rewards"></button></div>
  </section>
  <section class="panel stack"><b style="font-size:18px">Cancellation save offers</b><table><thead><tr><th>Reason</th><th>Offer shown</th><th>On</th></tr></thead><tbody>${C.offers.map((o, i) => `<tr><td>${esc(o.reason)}</td><td>${inp(o.offer, `A.offer(${i},this.value)`, 320, 'text')}</td><td><button class="switch ${o.on ? 'on' : ''}" onclick="A.offerToggle(${i})" aria-label="Offer for ${esc(o.reason)}"></button></td></tr>`).join('')}</tbody></table></section>
  <section class="panel stack"><b style="font-size:18px">Products and markets</b><p class="small muted">Which products can be subscribed to, and in which markets, is managed on the <a href="#admin-markets">Markets and products</a> screen.</p></section>
  <section class="panel stack"><b style="font-size:18px">When a change is saved, apply it to</b><div class="chips">${['New subscribers only', 'Everyone, from their next order'].map(x => `<button class="chip ${C.applyTo === x ? 'on' : ''}" onclick="A.cfg('applyTo','${x}')">${x}</button>`).join('')}</div><p class="small muted">"Everyone" updates existing subscriptions in Shopify and sends a Klaviyo event so customers can be told about the change.</p></section>
  <section class="panel stack"><b style="font-size:18px">Version history</b>${C.history.slice().reverse().map(h => `<p class="small"><b>${h.when}</b> - ${esc(h.what)} <span class="muted">(${h.who})</span></p>`).join('')}</section>`);
}
function viewForecast() {
  const P3 = [[14, 'Next fortnight'], [30, 'Next month'], [60, 'Next 2 months']];
  const opt = { likely: S.fLikely, market: S.fMarket };
  const runs = P3.map(p => Object.fromEntries(forecast(p[0], opt).map(r => [r.id, r.units])));
  const totals = runs.map(r => Object.values(r).reduce((a, n) => a + n, 0));
  const groups = [['Sachet boxes', p => p.type === 'Sachets'], ['Tubs', p => p.type === 'Tubs'], ['Electrolyte Honey', p => p.type === 'Honey']];
  const cell = n => n ? `<td class="fnum">${n}</td>` : '<td class="fnum zero">-</td>';
  const body = groups.map(([label, f]) => {
    const ps = PRODUCTS.filter(f).filter(p => runs[2][p.id]).sort((x, y) => (runs[2][y.id] || 0) - (runs[2][x.id] || 0));
    if (!ps.length) return '';
    const sub = runs.map(r => ps.reduce((a, p) => a + (r[p.id] || 0), 0));
    return `<tr class="fgroup"><td>${label}</td>${sub.map(n => `<td class="fnum">${n}</td>`).join('')}</tr>` + ps.map(p => `<tr><td><span class="fprod">${thumb(p, 36)}<span>${p.flavour === 'Honey' ? 'Electrolyte Honey' : p.name}<small>${p.format}</small></span></span></td>${runs.map(r => cell(r[p.id] || 0)).join('')}</tr>`).join('');
  }).join('');
  return adminShell('forecast', `<div class="between"><div><h1 style="font-size:26px;font-weight:600">Stock forecast</h1><p class="small muted">How many of each product subscription orders will need. Demo data.</p></div><button class="btn ghost sm" onclick="A.toast('Forecast CSV (demo)')">Download CSV</button></div>
  <section class="panel stack"><div class="between"><div class="chips"><button class="chip ${!S.fLikely ? 'on' : ''}" onclick="A.fLikely(false)">If every order ships</button><button class="chip ${S.fLikely ? 'on' : ''}" onclick="A.fLikely(true)">Allow for skips and cancels</button></div><label class="small" style="display:flex;align-items:center;gap:8px">Market <select onchange="A.fMarket(this.value)" aria-label="Market">${['All', ...MARKETS.map(m => m.code)].map(m => `<option ${S.fMarket === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
   <div class="ftiles">${P3.map((p, i) => `<div class="ftile"><span>${p[1]}</span><b>${totals[i]}</b><small>units to pick and pack</small></div>`).join('')}</div>
   <div class="scroll-x"><table class="ftable"><thead><tr><th>Product</th>${P3.map(p => `<th class="fnum">${p[1]}</th>`).join('')}</tr></thead><tbody>${body}</tbody><tfoot><tr><td>Total units</td>${totals.map(n => `<td class="fnum">${n}</td>`).join('')}</tr></tfoot></table></div>
   <p class="small muted">Each column includes the ones before it, so "Next 2 months" is everything due in the next 60 days.${S.fLikely ? ' "Allow for skips and cancels" takes about 12% off (demo figure).' : ''}</p></section>`);
}
function viewMarkets() {
  const mk = MARKETS.find(m => m.code === (S.mMarket || 'AU'));
  const groups = [['Sachets', 'Sachet boxes'], ['Tubs', 'Tubs'], ['Honey', 'Electrolyte Honey']];
  const live = m => PRODUCTS.filter(p => p.vm[m.code]).length;
  const tile = p => { const on = p.vm[mk.code]; return `<div class="mt ${on ? '' : 'off'}"><div class="mt-pic" style="background:${p.colour}"><img src="${p.img}" alt=""></div><b>${p.flavour === 'Honey' ? 'Electrolyte Honey' : p.name}</b><small>${p.format}</small>
   <div class="mt-seg" role="group" aria-label="${esc(p.name + ' ' + p.format)} in ${mk.name}"><button class="${!on ? 'on' : ''}" onclick="A.vmap('${p.id}','${mk.code}','')">Off</button>${p.variants.map(v => `<button class="${on === v.title ? 'on' : ''}" onclick="A.vmap('${p.id}','${mk.code}','${v.title}')">${v.title.replace(' sachets', '')}</button>`).join('')}</div>
   <code>${on ? p.variants.find(v => v.title === on).sku : 'Not offered'}</code></div>`; };
  return adminShell('markets', `<div><h1 style="font-size:26px;font-weight:600">Markets and products</h1><p class="small muted">Choose a market, then pick which Shopify variant subscribers see there. Demo only.</p></div>
  <div class="mtabs">${MARKETS.map(m => `<button class="mtab ${m.code === mk.code ? 'on' : ''}" onclick="A.mMarket('${m.code}')"><b>${m.name}</b><span>${live(m)} of ${PRODUCTS.length} offered${m.freeShipping ? ' - free shipping' : ''}</span></button>`).join('')}</div>
  <section class="panel stack"><div class="between"><div><b style="font-size:20px">${mk.name}</b><p class="small muted">${live(mk)} products offered to subscribers here</p></div><label class="small" style="display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:999px;padding:8px 14px"><button class="switch ${mk.freeShipping ? 'on' : ''}" onclick="A.ship('${mk.code}')" aria-label="Free shipping reward in ${mk.name}"></button>Free shipping reward from order 3</label></div>
   ${groups.map(([t, label]) => { const ps = PRODUCTS.filter(p => p.type === t); const n = ps.filter(p => p.vm[mk.code]).length; return `<div class="mgroup"><div class="between"><b>${label} <span class="muted small" style="font-weight:400">${n} of ${ps.length} on</span></b><div class="chips"><button class="link" onclick="A.vAll('${t}','${mk.code}',true)">Turn all on</button><button class="link" onclick="A.vAll('${t}','${mk.code}',false)">Turn all off</button></div></div><div class="mgrid">${ps.map(tile).join('')}</div></div>`; }).join('')}
   <p class="small muted">In the real app the variants and SKUs come from Shopify, and only variants published to a market can be picked for it.</p></section>`);
}
const LADDERS = { AU: LADDER };
MARKETS.forEach(m => { if (m.code !== 'AU') LADDERS[m.code] = LADDER.map(l => ({ ...l, ship: false, express: false, title: l.title.replace(/ \+ free (express )?shipping/, ''), body: l.body.replace('Free AU shipping on every order from then on', 'From then on') })); });
const LD = () => LADDERS[S.rMarket || 'AU'];
const ladderSummary = L => { const top = L[L.length - 1], ship = L.find(l => l.ship); return `${L[0].pct}% to ${top.pct}% off${ship ? ' - free shipping from order ' + ship.at : ' - paid shipping'}`; };
function viewRewards() {
  const mk = MARKETS.find(m => m.code === (S.rMarket || 'AU')), L = LD();
  return adminShell('rewards', `<div><h1 style="font-size:26px;font-weight:600">Rewards rules</h1><p class="small muted">Set the ${esc(CONFIG.programName)} ladder for each market. Subscribers get the rules for the market they ship to. Demo only.</p></div>
  <div class="mtabs">${MARKETS.map(m => `<button class="mtab ${m.code === mk.code ? 'on' : ''}" onclick="A.rMarket('${m.code}')"><b>${m.name}</b><span>${ladderSummary(LADDERS[m.code])}</span></button>`).join('')}</div>
  <section class="panel stack"><div class="between"><div><b style="font-size:20px">${mk.name}</b><p class="small muted">Each step applies from that order onwards. The portal, landing page and product page in ${mk.name} update from here.</p></div>${mk.code !== 'AU' ? `<label class="small" style="display:flex;align-items:center;gap:8px">Copy from <select onchange="if(this.value)A.rCopy(this.value)"><option value="">Choose a market</option>${MARKETS.filter(m => m.code !== mk.code).map(m => `<option value="${m.code}">${m.name}</option>`).join('')}</select></label>` : ''}</div>
   <div class="lad">${L.map((l, i) => `<div class="lstep">
    <div class="lnum">${i === 0 ? '<span>Order</span><b>1</b>' : `<span>Order</span><input class="lnum-in" type="number" min="2" value="${l.at}" onchange="A.ladder(${i},'at',this.value)" aria-label="Step starts at order">`}</div>
    <div class="lcard">
     <label class="lf lname"><span>Name shown to customers</span><input type="text" value="${esc(l.title)}" onchange="A.ladder(${i},'title',this.value)"></label>
     <label class="lf lpct"><span>Discount</span><span class="lsuffix"><input type="number" min="0" max="100" value="${l.pct}" onchange="A.ladder(${i},'pct',this.value)"><i>%</i></span></label>
     <div class="lf"><span>Shipping</span><div class="lseg"><button class="${!l.ship ? 'on' : ''}" onclick="${l.ship ? `A.ladderToggle(${i})${l.express ? `;A.ladderExpress(${i})` : ''}` : ''}">Paid</button><button class="${l.ship && !l.express ? 'on' : ''}" onclick="${!l.ship ? `A.ladderToggle(${i})` : l.express ? `A.ladderExpress(${i})` : ''}">Free</button><button class="${l.express ? 'on' : ''}" onclick="${!l.ship ? `A.ladderToggle(${i});` : ''}${!l.express ? `A.ladderExpress(${i})` : ''}">Free express</button></div></div>
     <label class="lf lgift"><span>Gift added once</span><select onchange="A.ladder(${i},'gift',this.value)">${['None', 'Sample pack (once)', 'Full-size product, customer picks (once)', 'Shaker (once)'].map(g => `<option value="${g}" ${l.gift === g ? 'selected' : ''}>${g.replace(' (once)', '').replace('Full-size product, customer picks', 'Full-size, they pick')}</option>`).join('')}</select></label>
     ${i ? `<button class="ldel" onclick="A.ladderDel(${i})" aria-label="Remove step at order ${l.at}">&times;</button>` : ''}
    </div></div>`).join('')}
    <button class="ladd" onclick="A.ladderAdd()">+ Add a step</button>
   </div>
  <p class="small muted">In every market: cancelling resets to order 1, pausing (max ${CONFIG.maxPause} days) keeps progress, and skipped orders don't count.</p></section>`);
}
function viewKlaviyo() {
  const ev = [['Sodii Subscription - Started', 'Welcome flow (replaces Retextion - Subscription Started)'], ['Sodii Subscription - Order Upcoming', '3 days before billing (replaces Retextion - Order Upcoming)'], ['Sodii Subscription - Payment Failed', 'Dunning flow (replaces Retextion - Billing Attempt Failed)'], ['Sodii Subscription - Cancelled', 'Cancel flow, with reason (replaces Retextion - Subscription Canceled)'], ['Sodii Subscription - Reward Unlocked', 'New: order 3, 6, 9, 12 milestones'], ['Sodii Subscription - Pause Ending', 'New: 7 days before a pause ends'], ['Sodii Subscription - Card Expiring', 'New: before the saved card expires'], ['Sodii Subscription - Products Changed', 'New: personalise content by flavour']];
  return adminShell('klaviyo', `<h1 style="font-size:26px;font-weight:600">Klaviyo events</h1><section class="panel"><table><thead><tr><th>Event</th><th>Used for</th></tr></thead><tbody>${ev.map(e => `<tr><td style="font-family:ui-monospace,monospace;font-size:12px">${e[0]}</td><td>${e[1]}</td></tr>`).join('')}</tbody></table><p class="small muted" style="margin-top:12px">Events carry Shopify IDs, product and reward details. Demo list.</p></section>`);
}

/* ---------- ACTIONS ---------- */
const jess = () => SUB(1001);
const A = {
  toast,
  mode(m) { S.mode = m; S.cart = {}; render(); window.scrollTo(0, 0); },
  filter(f) { S.filter = f; render(); },
  add(id) { S.cart[id] = (S.cart[id] || 0) + 1; render(); },
  cart(id, d) { S.cart[id] = Math.max(0, (S.cart[id] || 0) + d); if (!S.cart[id]) delete S.cart[id]; render(); },
  freq(m) { S.freq = m; render(); },
  checkout() { S.pending = { lines: Object.keys(S.cart).map(id => ({ id, qty: S.cart[id] })), freq: S.freq }; location.hash = '#checkout'; },
  placeOrder() { const s = jess(), pd = S.pending; if (!pd) return; s.lines = pd.lines; s.freq = pd.freq; s.completed = 1; s.status = 'Active'; s.skipped = false; s.pausedUntilDemo = null; s.next = addMonths(TODAY, pd.freq); S.cart = {}; S.mode = null; S.placed = pd; S.pending = null; location.hash = '#welcome'; },
  pdp(p) { S.pdpPlan = p; render(); }, pdpFreq(m) { S.pdpFreq = m; render(); }, pdpQty(d) { S.pdpQty = Math.max(1, S.pdpQty + d); render(); },
  pdpSub() { const k = route()[1] || 'kiwi', s = jess(); s.lines = [{ id: 's-' + k, qty: S.pdpQty }]; S.pending = { lines: [{ id: 's-' + k, qty: S.pdpQty }], freq: S.pdpFreq }; location.hash = '#checkout'; },
  wb(k, d) { S.wb[k] = Math.max(0, S.wb[k] + d); render(); },
  wstep(n) { S.wstep = n; render(); },
  wpick(k, v) { S[k] = v; S.wstep = k === 'basket' ? 2 : 3; render(); },
  period(m) { S.period = m; render(); },
  worth() { S.worth = true; render(); },
  lv(n) { S.lv = Math.max(1, Number(n)); S.lvPop = S.lv; render(); },
  lvClose() { S.lvPop = null; render(); },
  basket(b) { S.basket = b; render(); },
  shop(v) { S.shop = v; S.filter = 'All'; render(); },
  scope(x) { S.scope = x; render(); },
  line(id, d) { const s = jess(); let l = s.lines.find(x => x.id === id); if (!l && d > 0) s.lines.push(l = { id, qty: 0 }); if (!l) return; l.qty = Math.max(0, l.qty + d); s.lines = s.lines.filter(x => x.qty > 0); render(); },
  subFreq(m) { jess().freq = m; render(); },
  skip() { const s = jess(); s.skipped = !s.skipped; s.next = addMonths(s.next, s.skipped ? s.freq : -s.freq); toast(s.skipped ? 'Next order skipped' : 'Skip undone'); render(); },
  pausePanel() { const s = jess(); if (s.pausedUntilDemo) { s.pausedUntilDemo = null; toast('Subscription resumed'); } else S.pausePanel = !S.pausePanel; render(); },
  pause(d) { jess().pausedUntilDemo = addDays(TODAY, d); S.pausePanel = false; toast('Paused for ' + d + ' days - rewards progress kept'); render(); },
  cancel(v) { S.cancel = v; S.reason = null; render(); },
  reason(r) { S.reason = r; render(); },
  keep(what) { S.cancel = false; S.reason = null; toast('Kept subscription - ' + what + ' (demo)'); render(); },
  tab(t) { S.tab = t; render(); },
  search(v) { S.search = v; clearTimeout(A._st); A._st = setTimeout(() => { render(); const i = document.querySelector('input[type=search]'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 250); },
  log(s, what) { s.log.push({ when: fmt(new Date()), who: 'Staff (demo)', what }); },
  admLog(id, what) { A.log(SUB(id), what); toast(what + ' - logged'); render(); },
  admCancel(v) { S.admCancel = v; render(); },
  admDoCancel(id) { const s = SUB(id); s.status = 'Cancelled'; s.completed = 0; A.log(s, 'Cancelled by staff - rewards reset'); S.admCancel = false; toast('Cancelled (demo)'); render(); },
  admLine(id, pid, d) { const s = SUB(id), l = s.lines.find(x => x.id === pid); l.qty = Math.max(0, l.qty + d); s.lines = s.lines.filter(x => x.qty > 0); A.log(s, (d > 0 ? 'Added ' : 'Removed ') + P(pid).name + ' ' + P(pid).format + ' (' + S.scope.toLowerCase() + ')'); render(); },
  admAdd(id, pid) { if (!pid) return; const s = SUB(id), l = s.lines.find(x => x.id === pid); if (l) l.qty++; else s.lines.push({ id: pid, qty: 1 }); A.log(s, 'Added ' + P(pid).name + ' ' + P(pid).format); render(); },
  swap(id, from, to) { const s = SUB(id), l = s.lines.find(x => x.id === from); l.id = to; A.log(s, 'Swapped ' + P(from).flavour + ' to ' + P(to).flavour); render(); },
  admFreq(id, v) { const s = SUB(id); s.freq = Number(v); A.log(s, 'Frequency changed'); render(); },
  edit(id) { if (S.edit) { A.log(SUB(id), 'Customer details updated in Shopify'); toast('Saved to Shopify (demo)'); } S.edit = !S.edit; render(); },
  sent() { S.sent = true; toast('Shopify card update email sent (demo)'); render(); },
  fDays(d) { S.fDays = d; render(); }, fLikely(v) { S.fLikely = v; render(); }, fMarket(m) { S.fMarket = m; render(); },
  ship(code) { const m = MARKETS.find(x => x.code === code); m.freeShipping = !m.freeShipping; render(); },
  ladder(i, k, v) { LD()[i][k] = (k === 'at' || k === 'pct') ? Number(v) : v; if (k === 'at') LD().sort((x, y) => x.at - y.at); CONFIG.dirty = true; render(); },
  ladderToggle(i) { LD()[i].ship = !LD()[i].ship; CONFIG.dirty = true; render(); },
  ladderExpress(i) { LD()[i].express = !LD()[i].express; if (LD()[i].express) LD()[i].ship = true; CONFIG.dirty = true; render(); },
  ladderAdd() { const L = LD(), last = L[L.length - 1]; L.push({ at: last.at + 3, title: 'New reward', body: 'Describe the reward', pct: last.pct, ship: true, gift: 'None' }); CONFIG.dirty = true; render(); },
  ladderDel(i) { LD().splice(i, 1); CONFIG.dirty = true; render(); },
  cfg(k, v) { CONFIG[k] = typeof CONFIG[k] === 'number' ? Number(v) : v; CONFIG.dirty = true; render(); },
  cfgToggle(k) { CONFIG[k] = !CONFIG[k]; CONFIG.dirty = true; render(); },
  cfgFreq(m) { if (CONFIG.freqs.length === 1 && CONFIG.freqs[0] === m) return; CONFIG.freqs = CONFIG.freqs.includes(m) ? CONFIG.freqs.filter(x => x !== m) : CONFIG.freqs.concat(m).sort((a, b) => a - b); CONFIG.dirty = true; render(); },
  offer(i, v) { CONFIG.offers[i].offer = v; CONFIG.dirty = true; },
  offerToggle(i) { CONFIG.offers[i].on = !CONFIG.offers[i].on; CONFIG.dirty = true; render(); },
  saveSettings() { CONFIG.history.push({ when: fmt(new Date()), who: 'Georgie (demo)', what: 'Settings saved - applied to ' + CONFIG.applyTo.toLowerCase() }); CONFIG.dirty = false; toast('Saved (demo) - version ' + CONFIG.history.length); render(); },
  vmap(pid, code, val) { const p = P(pid); p.vm[code] = val; p.markets = Object.keys(p.vm).filter(m => p.vm[m]); render(); },
  mFilter(t) { S.mFilter = t; render(); },
  mMarket(c) { S.mMarket = c; render(); },
  hsize(h) { S.hsize = h; render(); },
  rMarket(c) { S.rMarket = c; render(); },
  rCopy(from) { const L = LD(); L.splice(0, L.length, ...LADDERS[from].map(l => ({ ...l }))); A.toast('Copied rules from ' + MARKETS.find(m => m.code === from).name); render(); },
  vAll(t, code, on) { PRODUCTS.filter(p => p.type === t).forEach(p => { p.vm[code] = on ? ((code === 'CA' && p.variants.find(v => v.title === 'CAN')) ? 'CAN' : code === 'CA' && p.type !== 'Honey' ? '' : p.vm[code] || p.variants[0].title) : ''; p.markets = Object.keys(p.vm).filter(m => p.vm[m]); }); render(); },
  mkt(pid, code) { const p = P(pid); p.markets = p.markets.includes(code) ? p.markets.filter(x => x !== code) : p.markets.concat(code); render(); }
};
window.A = A;

/* ---------- Salt Streak steps (shared) ---------- */
const streakSteps = (nextNo, cls = '') => `<div class="st2 ${cls}">${LADDER.map((l, i) => { const state = nextNo > l.at && (LADDER[i + 1] ? nextNo >= LADDER[i + 1].at : false) ? 'done' : (nextNo >= l.at && (!LADDER[i + 1] || nextNo < LADDER[i + 1].at)) ? 'now' : nextNo > l.at ? 'done' : ''; return `<div class="st2-s ${state}"><em>${i === 0 ? 'First order' : 'Order ' + l.at}</em><b>${l.at === 9 ? 'Free full-size' : l.pct + '% off'}</b><small>${i === 0 ? 'To start' : l.at === 9 ? 'Your pick' : l.express ? '+ free express' : GIFT_VALUE[l.gift] ? '+ sample pack' : l.ship ? '+ free shipping' : ''}</small>${state === 'now' ? '<span class="st2-you">You are here</span>' : ''}</div>`; }).join('')}</div>`;

/* ---------- CHECKOUT + WELCOME (demo of the Shopify flow) ---------- */
function viewCheckout() {
  const pd = S.pending || { lines: [{ id: 's-kiwi', qty: 1 }, { id: 's-raspberry', qty: 1 }], freq: 1 };
  if (!S.pending) S.pending = pd;
  const ls = pd.lines.map(l => ({ p: P(l.id), q: l.qty })), sub = ls.reduce((n, x) => n + x.p.price * x.q, 0), pct = LADDER[0].pct, disc = sub * pct / 100, ship = SHIP_FEE, tot = sub - disc + ship;
  const every = pd.freq === 1 ? 'every month' : 'every ' + pd.freq + ' months';
  return demoBar + `<div class="co"><header class="co-head"><a class="sa-logo" href="#subscribe">sodii</a><span class="sa-muted">Secure checkout</span></header>
  <div class="co-grid"><main class="co-main">
   <p class="co-crumb">Cart &rsaquo; <b>Information</b> &rsaquo; Shipping &rsaquo; Payment</p>
   <section><h2>Contact</h2><div class="co-in">jess.demo@example.com</div></section>
   <section><h2>Delivery</h2><div class="co-in">Australia</div><div class="co-two"><div class="co-in">Jess</div><div class="co-in">Demo</div></div><div class="co-in">1 Demo Street, Adelaide SA 5000</div></section>
   <section><h2>Shipping method</h2><div class="co-opt on"><span>Standard (2-5 business days)</span><b>${money(ship)}</b></div><p class="sa-muted">Free shipping unlocks on your 3rd subscription order.</p></section>
   <section><h2>Payment</h2><div class="co-opt on"><span>Credit card</span><span class="sa-muted">Demo - no card needed</span></div><div class="co-in muted">Card number</div><div class="co-two"><div class="co-in muted">Expiry (MM / YY)</div><div class="co-in muted">Security code</div></div></section>
   <div class="co-policy"><b>This is a subscription</b><p>You'll be charged ${money(sub - disc)} plus shipping ${every}, starting today. Your discount grows as you go (${pct}% now, 15% and free shipping from order 3). Change, pause for up to ${CONFIG.maxPause} days or cancel anytime from your account.</p><label><input type="checkbox" checked> I agree to the subscription terms</label></div>
   <button class="sa-btn primary co-pay" onclick="A.placeOrder()">Subscribe and pay ${money(tot)}</button>
   <p class="sa-muted" style="text-align:center">Demo checkout - nothing is charged. The real one is Shopify's own checkout.</p>
  </main>
  <aside class="co-side">${ls.map(x => `<div class="co-line"><span class="co-img" style="background:${x.p.colour}"><img src="${x.p.img}" alt=""><i>${x.q}</i></span><div><b>${x.p.flavour === 'Honey' ? 'Electrolyte Honey' : x.p.name}</b><p class="sa-muted">${x.p.format}<br>Delivered ${every}</p></div><b>${money(x.p.price * x.q)}</b></div>`).join('')}
   <div class="co-tag">${esc(CONFIG.programName)} subscription - ${pct}% off</div>
   <div class="sa-sum"><div><span>Subtotal</span><span>${money(sub)}</span></div><div><span>Subscriber discount (${pct}%)</span><span>-${money(disc)}</span></div><div><span>Shipping</span><span>${money(ship)}</span></div><div class="tot"><span>Total today</span><span>AUD ${money(tot)}</span></div></div>
   <p class="sa-muted">Then about ${money(sub * 0.85)} ${every} from order 3, with free shipping.</p>
  </aside></div></div>`;
}
function viewWelcome() {
  const s = jess(), t = subTotals(s), pd = S.placed || { lines: s.lines, freq: s.freq };
  const every = s.freq === 1 ? 'every month' : 'every ' + s.freq + ' months';
  const steps = [['Today', 'Your first order is on its way', 'You will get an order confirmation and a welcome email.'], [fmt(addDays(s.next, -3)), 'Reminder before your next order', 'An email 3 days before, so you can swap flavours, change the date or skip.'], [fmt(s.next), 'Order 2 is sent automatically', 'Charged to the card you just used. Nothing to do.'], ['Order 3', '15% off + free shipping unlocks', 'And it keeps going from there.']];
  return demoBar + `<div class="co"><header class="co-head"><a class="sa-logo" href="#subscribe">sodii</a><span class="sa-muted">Order #4850 confirmed</span></header>
  <section class="sky wel"><div class="clouds" aria-hidden="true"></div><div class="wel-in"><span class="wel-tick" aria-hidden="true">&#10003;</span><span class="lime">You're subscribed</span><h1 class="light-h">Thanks ${s.first}, welcome to ${esc(CONFIG.programName)}</h1><p>Your first order is confirmed and your streak has started. Next order: <b>${fmtLong(s.next)}</b>, then ${every}.</p>
   ${streakSteps(2, 'on-sky')}
   <div class="chips" style="justify-content:center"><a class="pillbtn solid" href="#account"><span>Manage my subscription</span><i aria-hidden="true">&rarr;</i></a><a class="pillbtn" href="#shopacct-sub"><span>View in my account</span><i aria-hidden="true">&rarr;</i></a></div></div></section>
  <div class="wel-grid"><section class="sa-card"><h3>What happens next</h3><ol class="wel-tl">${steps.map(x => `<li><em>${x[0]}</em><b>${x[1]}</b><span>${x[2]}</span></li>`).join('')}</ol></section>
   <section class="sa-card"><h3>Your subscription</h3>${s.lines.map(l => { const p = P(l.id); return `<div class="sa-line"><span class="sa-img" style="background:${p.colour}"><img src="${p.img}" alt=""></span><div><b>${p.flavour === 'Honey' ? 'Electrolyte Honey' : p.name}</b><p class="sa-muted">${p.format} - Qty ${l.qty}</p></div><b>${money(p.price * l.qty)}</b></div>`; }).join('')}<p class="sa-muted">Delivered ${every}. Earn Ⓢircle points on every order.</p></section></div></div>`;
}

/* ---------- SHOPIFY CUSTOMER ACCOUNT (native) ---------- */
function viewShopAcct(page) {
  const s = SUB(1001), t = subTotals(s), c = s.completed, nextNo = c + 1, nxt = LADDER.find(l => l.at > c), topAt = LADDER[LADDER.length - 1].at;
  const items = s.lines.reduce((n, l) => n + l.qty, 0), freqTxt = s.freq === 1 ? 'Every month' : 'Every ' + s.freq + ' months';
  const nav = [['shopacct', 'Orders'], ['shopacct-subs', 'Subscriptions'], ['shopacct-profile', 'Profile']];
  const on = page === 'sub' ? 'shopacct-subs' : page ? 'shopacct-' + page : 'shopacct';
  const head = `<header class="sa-head"><div class="sa-head-in"><a class="sa-logo" href="#subscribe">sodii</a><nav>${[['subscribe', 'Shop'], ...nav].map(n => `<a href="#${n[0]}" class="${on === n[0] ? 'on' : ''}">${n[1]}</a>`).join('')}</nav><span class="sa-av" aria-label="Account menu">${s.first[0]}${s.last[0]}</span></div></header>`;
  const note = `<div class="sa-note"><b>Shopify customer account preview.</b> This is Shopify's own login area at account.sodii.com.au. Sodii's logo, colours and font are applied through Shopify branding, and the subscription screens are built from Shopify's components, so it looks like the rest of the account. <a href="#account">Compare with the fully branded portal</a></div>`;
  const pimg = p => `<span class="sa-img" style="background:${p.colour}"><img src="${p.img}" alt=""></span>`;
  const up = LADDER.find(l => l.at > nextNo), cur = LADDER.filter(l => nextNo >= l.at).slice(-1)[0];
  const streak = (full) => `<div class="sa-card"><div class="sa-row"><h3>${esc(CONFIG.programName)}</h3><span class="sa-badge sky">Order ${nextNo} of ${topAt}</span></div>
    <p class="sa-lead">${up ? `${up.at - nextNo === 1 ? '1 more order' : (up.at - nextNo) + ' more orders'} to <b>${esc(up.title)}</b>` : 'Every reward unlocked. Thanks for staying salty.'}</p>
    <div class="sa-bar"><span style="width:${Math.min(100, (nextNo - 1) / (topAt - 1) * 100)}%"></span></div>
    ${full ? `<div class="sa-list">${LADDER.map(l => { const st = l === cur ? 'now' : nextNo > l.at ? 'done' : l === up ? 'next' : ''; return `<div class="sa-li ${st}"><span class="sa-dot" aria-hidden="true">${st === 'done' || st === 'now' ? '&#10003;' : ''}</span><div><b>${esc(l.title)}</b><small>${l.at === 1 ? 'From your first order' : 'From order ' + l.at}</small></div><span class="sa-st">${st === 'now' ? 'Current' : st === 'done' ? 'Unlocked' : st === 'next' ? 'Up next' : ''}</span></div>`; }).join('')}</div>
    <p class="sa-muted">Cancelling resets to order 1. Pausing (up to ${CONFIG.maxPause} days) keeps your place.</p>` : ''}</div>`;
  let body;
  if (page === 'subs') {
    body = `<h1>Subscriptions</h1><a class="sa-card sa-link" href="#shopacct-sub"><div class="sa-row"><div class="sa-thumbs">${s.lines.map(l => pimg(P(l.id))).join('')}</div><span class="sa-badge green">Active</span></div><div class="sa-row"><div><b>Salt Streak subscription</b><p class="sa-muted">${items} items - ${freqTxt.toLowerCase()} - ${money(t.total)}</p></div><div style="text-align:right"><p class="sa-muted">Next order</p><b>${fmt(s.next)}</b></div></div></a>`;
  } else if (page === 'sub') {
    body = `<a class="sa-back" href="#shopacct-subs">&larr; Subscriptions</a><div class="sa-row"><h1>Salt Streak subscription</h1><span class="sa-badge green">Active</span></div>
    <div class="sa-grid"><div class="sa-col">
     <div class="sa-card"><p class="sa-muted">Next order</p><h2>${fmtLong(s.next)}</h2><p>${items} items - ${money(t.total)} (${t.pct}% off${c >= 2 ? ', free shipping' : ''})</p><div class="sa-btns"><button class="sa-btn primary" onclick="A.toast('Opens the product picker (demo)')">Change products</button><button class="sa-btn" onclick="A.toast('Date picker (demo)')">Change date</button><button class="sa-btn" onclick="A.toast('Order sent (demo)')">Send it now</button></div></div>
     ${streak(true)}
     <div class="sa-card"><h3>Products</h3>${s.lines.map(l => { const p = P(l.id); return `<div class="sa-line">${pimg(p)}<div><b>${p.flavour === 'Honey' ? 'Electrolyte Honey' : p.name}</b><p class="sa-muted">${p.format} - Qty ${l.qty}</p></div><b>${money(p.price * l.qty)}</b></div>`; }).join('')}
      <div class="sa-sum"><div><span>Subtotal</span><span>${money(t.subtotal)}</span></div><div><span>Subscriber discount (${t.pct}%)</span><span>-${money(t.disc)}</span></div><div><span>Shipping</span><span>${c >= 2 ? 'Free' : '$9.95'}</span></div><div class="tot"><span>Total</span><span>${money(t.total)}</span></div></div></div>
    </div><div class="sa-col">
     <div class="sa-card"><h3>Delivery</h3><p>${freqTxt}</p><button class="sa-link-btn" onclick="A.toast('Frequency options (demo)')">Change frequency</button><p style="margin-top:10px">${s.first} ${s.last}<br>1 Demo Street<br>Adelaide SA 5000</p><button class="sa-link-btn" onclick="A.toast('Address editor (demo)')">Edit address</button></div>
     <div class="sa-card"><h3>Payment</h3><p>Visa ending 4242</p><button class="sa-link-btn" onclick="A.toast('Shopify secure card update (demo)')">Update card</button></div>
     <div class="sa-card"><h3>Subscription settings</h3><p class="sa-muted">Need a break? Skip one order or pause for up to ${CONFIG.maxPause} days.</p><div class="sa-btns"><button class="sa-btn" onclick="A.toast('Next order skipped (demo)')">Skip next order</button><button class="sa-btn" onclick="A.toast('Pause options (demo)')">Pause</button></div><button class="sa-link-btn muted" onclick="A.toast('Cancel flow with save offers (demo)')">Cancel subscription</button></div>
    </div></div>`;
  } else if (page === 'profile') {
    body = `<h1>Profile</h1><div class="sa-grid"><div class="sa-col"><div class="sa-card"><h3>${s.first} ${s.last}</h3><p class="sa-muted">${s.email}</p></div><div class="sa-card"><h3>Addresses</h3><p>1 Demo Street<br>Adelaide SA 5000</p></div></div><div class="sa-col">${streak(false)}<div class="sa-card"><h3>Ⓢircle</h3><p>1,240 points - Focused tier</p><p class="sa-muted">Every subscription order earns points.</p></div></div></div>`;
  } else {
    const orders = [0, 1, 2, 3].map(i => ({ no: 4812 - i * 37, date: addMonths(s.next, -(i + 1) * s.freq), total: t.total }));
    body = `<h1>Orders</h1>
    <a class="sa-card sa-link sa-banner" href="#shopacct-sub"><div><b>Your Salt Streak subscription</b><p class="sa-muted">Next order ${fmtLong(s.next)} - ${nxt ? (nxt.at - c === 1 ? 'next order unlocks ' : (nxt.at - c) + ' orders to ') + esc(nxt.title.toLowerCase()) : 'every reward unlocked'}</p></div><span class="sa-btn primary">Manage</span></a>
    <div class="sa-orders">${orders.map(o => `<div class="sa-card"><div class="sa-row"><span class="sa-badge">Delivered</span><span class="sa-badge sky">Subscription</span></div><div class="sa-thumbs">${s.lines.map(l => pimg(P(l.id))).join('')}</div><b>Order #${o.no}</b><p class="sa-muted">${fmt(o.date)} - ${money(o.total)}</p></div>`).join('')}</div>`;
  }
  return demoBar + `<div class="sa">${head}<main class="sa-main">${note}${body}</main></div>`;
}

function render() {
  const r = route();
  let html;
  if (r[0] === 'subscribe') html = viewSubscribe();
  else if (r[0] === 'product') html = viewProduct(r[1]);
  else if (r[0] === 'account') html = viewAccount();
  else if (r[0] === 'shopacct') html = viewShopAcct(r[1]);
  else if (r[0] === 'checkout') html = viewCheckout();
  else if (r[0] === 'welcome') html = viewWelcome();
  else if (r[0] === 'admin' && r[1] === 'sub') html = viewAdminSub(r[2]);
  else if (r[0] === 'admin' && r[1] === 'settings') html = viewSettings();
  else if (r[0] === 'admin' && r[1] === 'forecast') html = viewForecast();
  else if (r[0] === 'admin' && r[1] === 'markets') html = viewMarkets();
  else if (r[0] === 'admin' && r[1] === 'rewards') html = viewRewards();
  else if (r[0] === 'admin' && r[1] === 'klaviyo') html = viewKlaviyo();
  else if (r[0] === 'admin') html = viewAdmin();
  else html = viewHub();
  app.innerHTML = html;
}
window.addEventListener('hashchange', () => { S.shop = false; S.cancel = false; S.admCancel = false; S.edit = false; S.sent = false; S.filter = 'All'; S.lv = null; render(); window.scrollTo(0, 0); });
render();
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.lvPop) A.lvClose(); });
