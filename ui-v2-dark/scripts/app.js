/* utils + icons + shared behaviors for ui-v2-dark */
(function () {
  const GT = (window.GT = {});

  GT.num = (n) => {
    if (n === null || n === undefined || isNaN(n)) return '—';
    const v = Math.round(Number(n) * 100) / 100;
    const r = Math.round(v);
    /* keep decimals only when the value actually has them */
    if (Math.abs(v - r) > 0.005) {
      return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
  };
  GT.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  GT.D = {
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  };

  /* wrap latin-only business names so RTL pages keep their internal order */
  GT.bdi = (v) => {
    const t = String(v == null ? '' : v);
    return /[A-Za-z]/.test(t) ? '<bdi dir="ltr">' + GT.esc(t) + '</bdi>' : GT.esc(t);
  };

  GT.monthKey = (iso) => iso.slice(0, 7);
  GT.monthLabel = (key, lang) => {
    const [y, m] = key.split('-');
    const arr = GT.D[lang] || GT.D.en;
    return (lang === 'ar' ? arr[+m - 1] + ' ' + y : arr[+m - 1] + ' ' + y);
  };
  GT.dayMonth = (iso) => ({ d: +iso.slice(8, 10), m: +iso.slice(5, 7) - 1 });

  /* min-heights for compare bars — purely presentational, not a data figure */
  GT.bars = (events, lang) => {
    const byMonth = new Map();
    events.forEach((e) => {
      const k = GT.monthKey(e.date);
      if (!byMonth.has(k)) byMonth.set(k, { key: k, paid: 0, out: 0, count: 0, list: [] });
      const b = byMonth.get(k);
      b.paid += e.collected || 0;
      b.out += e.remaining || 0;
      b.count++;
      b.list.push(e);
    });
    const arr = [...byMonth.values()].sort((a, b) => a.key.localeCompare(b.key));
    const max = Math.max(...arr.map((b) => b.paid + b.out), 1);
    return arr.map((b) => ({ ...b, max, total: b.paid + b.out }));
  };

  /* slide-up sheet */
  GT.openSheet = (html) => {
    let back = document.getElementById('gtSheetBack');
    if (!back) {
      back = document.createElement('div');
      back.id = 'gtSheetBack';
      back.className = 'sheet-back';
      const sh = document.createElement('div');
      sh.id = 'gtSheet';
      sh.className = 'sheet';
      sh.setAttribute('role', 'dialog');
      document.body.append(back, sh);
      back.addEventListener('click', GT.closeSheet);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') GT.closeSheet(); });
    }
    const sh = document.getElementById('gtSheet');
    sh.innerHTML = '<div class="grab"></div>' + html;
    requestAnimationFrame(() => { back.classList.add('open'); sh.classList.add('open'); });
    sh.scrollTop = 0;
  };
  GT.closeSheet = () => {
    const back = document.getElementById('gtSheetBack');
    const sh = document.getElementById('gtSheet');
    if (!back || !sh) return;
    back.classList.remove('open');
    sh.classList.remove('open');
  };

  GT.toast = (msg, actionLabel, onAction) => {
    let t = document.getElementById('gtToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'gtToast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.innerHTML = '<span>' + msg + '</span>' + (actionLabel ? '<button id="gtToastAct">' + actionLabel + '</button>' : '');
    t.classList.add('on');
    if (actionLabel) {
      document.getElementById('gtToastAct').onclick = () => { if (onAction) onAction(); t.classList.remove('on'); };
    }
    clearTimeout(GT._tt);
    GT._tt = setTimeout(() => t.classList.remove('on'), 4200);
  };

  /* monogram avatar — no photos in CRM */
  GT.mono = (name) => {
    const parts = String(name || '').trim().split(/\s+/);
    const a = (parts[0] || '?').trim()[0] || '?';
    const b = (parts[1] || parts[0] || '').trim()[0] || '';
    return GT.esc((a + b).toUpperCase());
  };

  /* SVG icon set (stroke, Apple-ish weight) */
  GT.ico = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.2-5.6A8.4 8.4 0 1 1 21 11.5Z"/><path d="M8.8 9.2c.3 2.9 3.1 5.7 6 6l1-1.6-2.1-1.2-1 .9c-1-.4-1.9-1.3-2.3-2.3l.9-1-1.2-2.1-1.3 1Z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3 1.8"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M8 3.6v3.2M16 3.6v3.2M4 10h16"/></svg>',
    chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.6 4.6 4.6L19 6.8"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9.5a5 5 0 0 1 10 0c0 3.4 1.4 4.6 1.4 4.6H5.6S7 12.9 7 9.5Z"/><path d="M10.2 17.4a2 2 0 0 0 3.6 0"/></svg>',
  };
})();
