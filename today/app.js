/* ═══════════════════════════════════════
   Golden Touch — App JS
   ═══════════════════════════════════════ */
const DATA = JSON.parse(document.getElementById('appData').textContent);
const EVENTS = DATA.events;
const EXPENSES = DATA.expenses;
const INVOICES = DATA.invoices;

const TAGS = {overdue:'Overdue', due_today:'Due today', due_soon:'Due soon', later:'Scheduled', paid:'Paid'};
const fmt = n => Math.round(n).toLocaleString('en-US');
const esc = s => String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pcls = s => ({overdue:'pill-red', due_today:'pill-amber', due_soon:'pill-amber', paid:'pill-green'}[s] || 'pill-grey');
const digits = p => String(p||'').replace(/[^\d]/g,'');

const META = {
  today:    ['Today', DATA.stamp ? `${DATA.events.filter(e=>e.state==='overdue').length} payments overdue` : ''],
  events:   ['Events', `${EVENTS.length} weddings · ${fmt(EVENTS.reduce((a,e)=>a+e.remaining,0))} AED outstanding`],
  tasks:    ['Tasks', ''],
  clients:  ['Clients', `${EVENTS.length} clients`],
  invoices: ['Invoices', `${INVOICES.length} invoices`],
  expenses: ['Expenses', `${EXPENSES.length} entries`],
  calendar: ['Calendar', 'This week & season'],
};

let current = 'today';
let lastView = 'today';

function go(key){
  document.querySelectorAll('.view').forEach(v => v.hidden = true);
  const v = document.getElementById('view-' + key);
  if (v) v.hidden = false;
  document.querySelectorAll('.nav-item, .mn-item').forEach(b => {
    b.classList.toggle('on', b.dataset.view === key);
  });
  const [t,s] = META[key] || ['',''];
  document.getElementById('mbTitle').textContent = t || '';
  document.getElementById('mbSub').textContent = s || '';
  document.getElementById('backBtn').hidden = (key !== 'event');
  if (key !== 'event') lastView = key;
  current = key;
  history.replaceState(null,'','#'+key);
  document.querySelector('.main').scrollTop = 0;
}

/* ═══ صفحة العرس الكاملة ═══ */
function openEvent(contractNo){
  const e = EVENTS.find(x => x.contractNo === contractNo);
  if (!e) return;

  const first = (e.client||'').toLowerCase().split(' ')[0];
  const evExp = EXPENSES.filter(x => x.event && x.event.toLowerCase().includes(first));
  const expTotal = evExp.reduce((a,x)=>a+x.amount, 0);
  const paidPct = e.total ? Math.min(100, (e.collected/e.total)*100) : 0;
  const inv = INVOICES.filter(x => x[1] === e.contractNo);

  const payments = [];
  if (e.downPayment > 0) payments.push({label:'Deposit', amount:e.downPayment, date:e.contractDate || '—'});
  if (e.collected > e.downPayment) payments.push({label:'Additional payment', amount:e.collected-e.downPayment, date:'—'});

  const timeline = [
    {t:'Contract signed', s:e.contractDate || '—', st:'done'},
    {t:`Deposit ${fmt(e.downPayment)} AED`, s:'Received', st:'done'},
    {t:'Final payment due', s:e.state==='overdue' ? `Overdue ${7-e.days} days` : `In ${e.days - 7} days`, st: e.state==='overdue' ? 'now' : 'future'},
    {t:'Event day', s:e.date, st:'future'},
  ];

  const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  const body = `
  <div class="dhead">
    <div class="dhead-count">
      <span class="dhead-n"${e.state==='overdue'?' style="color:var(--red)"':''}>${e.days}</span>
      <span class="dhead-u">days</span>
    </div>
    <div class="dhead-main">
      <h1><bdi>${esc(e.client)}</bdi></h1>
      <div class="dhead-venue">
        <bdi>${esc(e.location || 'Venue not recorded')}</bdi><i></i>
        <bdi>${esc(e.contractNo)}</bdi><i></i>
        <span class="num">${e.date}</span>
      </div>
    </div>
    <div class="dhead-right">
      <span class="pill ${pcls(e.state)}" style="align-self:center;padding:6px 12px;font-size:12px">${TAGS[e.state]||e.state}</span>
      <a class="btn btn-primary" href="https://wa.me/${digits(e.phone)}" target="_blank" rel="noopener">WhatsApp</a>
      <a class="btn btn-ghost" href="tel:+${digits(e.phone)}">Call</a>
    </div>
  </div>

  <div class="dgrid">
    <div class="metric">
      <div class="metric-k">Contract value</div>
      <div class="metric-v">${fmt(e.total)}<small>AED</small></div>
      <div class="metric-sub">Subtotal ${fmt(e.subtotal)} + VAT ${fmt(e.taxAmount)}</div>
    </div>
    <div class="metric">
      <div class="metric-k">Collected</div>
      <div class="metric-v green">${fmt(e.collected)}<small>AED</small></div>
      <div class="metric-sub">${Math.round(paidPct)}% of contract</div>
    </div>
    <div class="metric">
      <div class="metric-k">Outstanding</div>
      <div class="metric-v red">${fmt(e.remaining)}<small>AED</small></div>
      <div class="metric-sub">${e.state==='overdue' ? `Overdue ${7-e.days} days` : `Due in ${Math.max(0,e.days-7)} days`}</div>
    </div>
  </div>

  <div class="split">
    <div class="panel">
      <div class="panel-h"><span>Payments received</span><span class="sc">${payments.length} payment(s)</span></div>
      <div class="panel-b">
        ${payments.map(p => `
          <div class="pay-row">
            <div class="pay-ico">${checkSvg}</div>
            <div class="pay-main">
              <div class="pay-t">${p.label}</div>
              <div class="pay-s">${p.date}</div>
            </div>
            <span class="pay-amt">${fmt(p.amount)}</span>
          </div>`).join('')}
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><span>Linked expenses</span><span class="sc">${fmt(expTotal)} AED</span></div>
      <div class="panel-b">
        ${evExp.length ? evExp.map(x => `
          <div class="cost-row">
            <div class="cost-main">
              <div class="cost-t"><bdi>${esc(x.desc)}</bdi></div>
              <div class="cost-s">${esc(x.cat)} · ${x.date}</div>
            </div>
            <span class="cost-amt">${fmt(x.amount)}</span>
          </div>`).join('')
        : `<div class="panel-empty">No expenses linked to this event yet</div>`}
      </div>
    </div>
  </div>

  <div class="split">
    <div class="panel">
      <div class="panel-h"><span>Invoices</span><span class="sc">${inv.length}</span></div>
      <div class="panel-b">
        ${inv.length ? inv.map(i => `
          <div class="cost-row">
            <div class="cost-main">
              <div class="cost-t num">${esc(i[0])}</div>
              <div class="cost-s">Total ${fmt(i[3])} · Paid ${fmt(i[4])}</div>
            </div>
            <span class="pill ${pcls(i[6])}">${TAGS[i[6]]}</span>
          </div>`).join('')
        : `<div class="panel-empty">No separate invoices</div>`}
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><span>Timeline</span></div>
      <div class="timeline">
        ${timeline.map(t => `
          <div class="tl-item">
            <div class="tl-dot ${t.st}"></div>
            <div class="tl-body">
              <div class="tl-t">${esc(t.t)}</div>
              <div class="tl-s">${esc(t.s)}</div>
            </div>
          </div>`).join('')}
      </div>
    </div>
  </div>

  <div class="panel">
    <div class="panel-h"><span>Contracted services</span><span class="sc">${(e.services||[]).length} items</span></div>
    <div class="serv-grid">
      ${(e.services||[]).length
        ? e.services.map(s => `<span class="serv"><bdi>${esc(s)}</bdi></span>`).join('')
        : '<span class="panel-empty" style="display:block">No services recorded</span>'}
    </div>
  </div>`;

  document.getElementById('eventBody').innerHTML = body;
  go('event');
  document.getElementById('mbTitle').innerHTML = `<bdi>${esc(e.client)}</bdi>`;
  document.getElementById('mbSub').textContent = e.location || '';
}

/* ═══ Events ═══ */
document.addEventListener('click', ev => {
  const nav = ev.target.closest('[data-view]');
  if (nav) { ev.preventDefault(); go(nav.dataset.view); return; }

  const evCard = ev.target.closest('[data-event]');
  if (evCard) { ev.preventDefault(); openEvent(evCard.dataset.event); return; }

  const chk = ev.target.closest('.chk');
  if (chk) { ev.stopPropagation(); chk.classList.toggle('done'); return; }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && current === 'event') { go(lastView); return; }
  if (e.key === 'Enter' || e.key === ' ') {
    const el = e.target.closest('.ecard, .trow, [data-event]');
    if (el) { e.preventDefault(); el.click(); }
  }
});

document.getElementById('backBtn').onclick = () => go(lastView);
document.getElementById('langBtn').onclick = () => { location.href = 'app-ar.html'; };

const init = location.hash.replace('#','');
if (init && (META[init] || init === 'event')) go(init); else go('today');
