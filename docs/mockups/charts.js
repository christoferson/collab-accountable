/* Icons and small SVG charts for the mockups. */
(function () {
  const ICONS = {
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    organizations: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    deals: '<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/>',
    pipeline: '<path d="M6 5v11"/><path d="M12 5v6"/><path d="M18 5v14"/>',
    call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    note: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v5h6"/>',
    stage: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  };

  const icon = (name, size = 18, sw = 2) =>
    `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  const INK = '#073B4C';
  const INK2 = '#4A6672';
  const GRID = '#E3EAEC';
  const MONO = 'JetBrains Mono, monospace';

  function lineChart({ data, key, w = 640, h = 280, color = '#118AB2', tint = 'rgba(17,138,178,0.14)', ticks, label, pad }) {
    pad = pad || { l: 58, r: 22, t: 38, b: 34 };
    const iw = w - pad.l - pad.r;
    const ih = h - pad.t - pad.b;
    const max = ticks[ticks.length - 1];
    const x = (i) => pad.l + (iw * (i + 0.5)) / data.length;
    const y = (v) => pad.t + ih * (1 - v / max);
    let out = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${label}">`;
    ticks.forEach((t) => {
      out += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${GRID}" stroke-width="1"/>`;
      out += `<text x="${pad.l - 12}" y="${y(t) + 4}" text-anchor="end" font-size="12" fill="${INK2}" font-family="${MONO}">${D.usdK(t)}</text>`;
    });
    out += `<text x="${pad.l - 12}" y="${pad.t - 20}" text-anchor="end" font-size="12" font-weight="600" fill="${INK2}" font-family="Instrument Sans, sans-serif">USD</text>`;
    const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)} ${y(d[key])}`).join(' ');
    out += `<path d="${line} L${x(data.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z" fill="${tint}"/>`;
    out += `<path d="${line}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    data.forEach((d, i) => {
      const last = i === data.length - 1;
      out += `<circle cx="${x(i)}" cy="${y(d[key])}" r="${last ? 7 : 5}" fill="${last ? color : '#fff'}" stroke="${color}" stroke-width="3"/>`;
      out += `<text x="${x(i)}" y="${h - 10}" text-anchor="middle" font-size="13" fill="${INK2}" font-family="Instrument Sans, sans-serif">${d.label}</text>`;
    });
    const last = data.length - 1;
    const text = D.usd(data[last][key]);
    const bw = text.length * 7.4 + 20;
    const bx = Math.min(x(last) + 14, w - 4) - bw;
    const by = y(data[last][key]) - 46;
    out += `<rect x="${bx}" y="${by}" width="${bw}" height="28" rx="14" fill="${INK}"/>`;
    out += `<text x="${bx + bw / 2}" y="${by + 18.5}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#fff" font-family="${MONO}">${text}</text>`;
    return out + '</svg>';
  }

  function barChart({ data, key, w = 460, h = 280, color = '#06D6A0', ticks, label, pad }) {
    pad = pad || { l: 36, r: 12, t: 38, b: 34 };
    const iw = w - pad.l - pad.r;
    const ih = h - pad.t - pad.b;
    const max = ticks[ticks.length - 1];
    const band = iw / data.length;
    const bw = band * 0.52;
    const y = (v) => pad.t + ih * (1 - v / max);
    let out = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${label}">`;
    ticks.forEach((t) => {
      out += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${GRID}" stroke-width="1"/>`;
      out += `<text x="${pad.l - 10}" y="${y(t) + 4}" text-anchor="end" font-size="12" fill="${INK2}" font-family="${MONO}">${t}</text>`;
    });
    data.forEach((d, i) => {
      const cx = pad.l + band * (i + 0.5);
      const top = y(d[key]);
      const base = y(0);
      const r = 8;
      if (d[key] > 0) {
        const x0 = cx - bw / 2;
        const x1 = cx + bw / 2;
        out += `<path d="M${x0} ${base} L${x0} ${top + r} Q${x0} ${top} ${x0 + r} ${top} L${x1 - r} ${top} Q${x1} ${top} ${x1} ${top + r} L${x1} ${base} Z" fill="${color}"/>`;
      }
      out += `<text x="${cx}" y="${top - 8}" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}" font-family="${MONO}">${d[key]}</text>`;
      out += `<text x="${cx}" y="${h - 10}" text-anchor="middle" font-size="13" fill="${INK2}" font-family="Instrument Sans, sans-serif">${d.label}</text>`;
    });
    return out + '</svg>';
  }

  window.icon = icon;
  window.lineChart = lineChart;
  window.barChart = barChart;

  function route(views) {
    const show = () => {
      const name = (location.hash || '#dashboard').slice(1);
      views.forEach((v) => {
        document.getElementById('view-' + v).classList.toggle('active', v === name);
      });
      document.querySelectorAll('[data-nav]').forEach((a) => {
        a.classList.toggle('active', a.dataset.nav === name);
      });
    };
    window.addEventListener('hashchange', show);
    show();
  }
  window.route = route;
})();
