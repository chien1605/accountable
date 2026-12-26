// Small SVG charts for the mockups. The app itself will use Recharts.
(function () {
  const MUTED = "#5B717B", GRID = "#E9EFF1", INK = "#073B4C";
  const MONO = 'class="num"';

  // Monotone cubic curve: smooth, and never overshoots the data.
  function smooth(p) {
    const n = p.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (!d[i]) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { m[i] = 3 / Math.sqrt(s) * a * d[i]; m[i + 1] = 3 / Math.sqrt(s) * b * d[i]; }
    }
    let path = `M${p[0]}`;
    for (let i = 0; i < n - 1; i++) {
      const h = (p[i + 1][0] - p[i][0]) / 3;
      path += `C${p[i][0] + h},${p[i][1] + m[i] * h} ${p[i + 1][0] - h},${p[i + 1][1] - m[i + 1] * h} ${p[i + 1]}`;
    }
    return path;
  }

  const svg = (w, h, body, label) =>
    `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-size="11.5" role="img" aria-label="${label}">${body}</svg>`;

  function frame(el, values, pad) {
    const w = el.clientWidth, h = el.clientHeight, top = Math.max(...values);
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 1000, 2000, 5000, 10000, 20000, 25000, 50000, 100000].find(s => s * 4 >= top);
    const max = step * Math.ceil(top / step);
    return { w, h, pad, step, max, y: v => pad.t + (h - pad.t - pad.b) * (1 - v / max), slot: (w - pad.l - pad.r) / values.length };
  }

  function grid(f, data, format) {
    let s = "";
    for (let v = 0; v <= f.max; v += f.step) {
      s += `<line x1="${f.pad.l}" x2="${f.w - f.pad.r}" y1="${f.y(v)}" y2="${f.y(v)}" stroke="${f.gridColor || GRID}"/>`;
      if (format) s += `<text ${MONO} x="${f.pad.l - 10}" y="${f.y(v) + 4}" text-anchor="end" fill="${f.textColor || MUTED}">${format(v)}</text>`;
    }
    data.forEach((m, i) => {
      s += `<text x="${f.pad.l + f.slot * (i + .5)}" y="${f.h - 6}" text-anchor="middle" fill="${f.textColor || MUTED}">${m.label}</text>`;
    });
    return s;
  }

  // Revenue line with a faint area under it and the latest month called out.
  function area(el, { color = "#04A77D", fill = "#06D6A0", fade = true, fillOpacity = .22, textColor, gridColor, chip = INK, chipText = "#fff" } = {}) {
    const data = M.monthly;
    const f = Object.assign(frame(el, data.map(m => m.value), { l: 50, r: 16, t: 38, b: 26 }), { textColor, gridColor });
    const pts = data.map((m, i) => [f.pad.l + f.slot * (i + .5), f.y(m.value)]);
    const line = smooth(pts), end = pts[pts.length - 1], id = el.id + "-fill";
    let s = grid(f, data, v => v ? "$" + v / 1000 + "k" : "$0");
    s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fill}" stop-opacity="${fillOpacity}"/><stop offset="1" stop-color="${fill}" stop-opacity="${fade ? 0 : fillOpacity}"/></linearGradient></defs>`;
    s += `<path d="${line}L${end[0]},${f.y(0)}L${pts[0][0]},${f.y(0)}Z" fill="url(#${id})"/>`;
    s += `<path d="${line}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
    s += `<circle cx="${end[0]}" cy="${end[1]}" r="11" fill="${color}" opacity=".18"/><circle cx="${end[0]}" cy="${end[1]}" r="5.5" fill="${color}" stroke="#fff" stroke-width="2.5"/>`;
    const w = 66, x = Math.min(end[0] - w / 2, f.w - w);
    s += `<rect x="${x}" y="${end[1] - 36}" width="${w}" height="23" rx="7" fill="${chip}"/><text ${MONO} x="${x + w / 2}" y="${end[1] - 20}" text-anchor="middle" fill="${chipText}" font-weight="700">${M.short(data[11].value)}</text>`;
    pts.forEach((p, i) => {
      s += `<g data-tip="${data[i].label}: ${M.money(data[i].value)}"><rect x="${f.pad.l + f.slot * i}" y="${f.pad.t}" width="${f.slot}" height="${f.h - f.pad.t - f.pad.b}" fill="transparent"/></g>`;
    });
    el.innerHTML = svg(f.w, f.h, s, "Revenue won by month");
  }

  function columns(el, { color = "#0C6A8A", soft = "#A9D5E3" } = {}) {
    const data = M.monthly;
    const f = frame(el, data.map(m => m.count), { l: 6, r: 6, t: 24, b: 26 });
    let s = grid({ ...f, step: f.max }, data);
    data.forEach((m, i) => {
      const bw = Math.min(28, f.slot * .64), x = f.pad.l + f.slot * (i + .5) - bw / 2;
      const y = f.y(m.count), b = f.y(0), r = Math.min(7, bw / 2), current = i === data.length - 1;
      if (!m.count) return;
      s += `<path data-tip="${m.label}: ${m.count} won" d="M${x} ${b}V${y + r}q0-${r} ${r}-${r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${b}Z" fill="${current ? color : soft}"/>`;
      s += `<text ${MONO} x="${x + bw / 2}" y="${y - 7}" text-anchor="middle" fill="${INK}" font-weight="${current ? 700 : 500}">${m.count}</text>`;
    });
    el.innerHTML = svg(f.w, f.h, s, "Deals won by month");
  }

  function spark(values, { w = 110, h = 36, color = "#04A77D", width = 2.5 } = {}) {
    const max = Math.max(...values), min = Math.min(...values);
    const pts = values.map((v, i) => [4 + i * (w - 8) / (values.length - 1), h - 5 - (v - min) / (max - min) * (h - 10)]);
    return svg(w, h, `<path d="${smooth(pts)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3.5" fill="${color}"/>`, "Trend over 12 months");
  }

  function donut(el, segments, { size = 210, width = 26, title = "", value = "" } = {}) {
    const r = (size - width) / 2, c = 2 * Math.PI * r, total = segments.reduce((t, s) => t + s.total, 0);
    let at = 0, s = "";
    segments.forEach(seg => {
      const len = seg.total / total * c;
      s += `<circle data-tip="${seg.name}: ${M.money(seg.total)}" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${seg.fill}" stroke-width="${width}" stroke-dasharray="${len - 3} ${c - len + 3}" stroke-dashoffset="${-at}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
      at += len;
    });
    s += `<text x="50%" y="${size / 2 - 10}" text-anchor="middle" fill="${MUTED}" font-size="12.5">${title}</text>`;
    s += `<text ${MONO} x="50%" y="${size / 2 + 18}" text-anchor="middle" fill="${INK}" font-size="23" font-weight="700" letter-spacing="-1">${value}</text>`;
    el.innerHTML = svg(size, size, s, "Open pipeline by stage");
  }

  // Funnel read left to right. Height is proportional to the value that reached the stage.
  function funnelFlow(el, stages) {
    const w = el.clientWidth, h = el.clientHeight, top = 46, bottom = 52, gap = 3;
    const slot = w / stages.length, mid = top + (h - top - bottom) / 2, full = h - top - bottom;
    const half = v => full * v / stages[0].total / 2;
    let s = "";
    stages.forEach((st, i) => {
      const x0 = i * slot + gap / 2, x1 = (i + 1) * slot - gap / 2, a = half(st.total);
      const b = half((stages[i + 1] || st).total), k = x0 + (x1 - x0) * .55, c = (x1 - k) / 2;
      s += `<path data-tip="${st.name}: ${M.money(st.total)}, ${st.count} deals" fill="${st.fill}" d="M${x0},${mid - a}H${k}C${k + c},${mid - a} ${x1 - c},${mid - b} ${x1},${mid - b}V${mid + b}C${x1 - c},${mid + b} ${k + c},${mid + a} ${k},${mid + a}H${x0}Z"/>`;
      const cx = x0 + (x1 - x0) / 2;
      s += `<text x="${cx}" y="18" text-anchor="middle" fill="${INK}" font-size="13" font-weight="600">${st.name}</text>`;
      s += `<text ${MONO} x="${cx}" y="${h - 25}" text-anchor="middle" fill="${INK}" font-size="15" font-weight="700">${M.short(st.total)}</text>`;
      s += `<text x="${cx}" y="${h - 8}" text-anchor="middle" fill="${MUTED}">${st.count} deals</text>`;
    });
    stages.slice(1).forEach((st, i) => {
      const x = (i + 1) * slot, share = Math.round(st.total / stages[i].total * 100);
      s += `<g data-tip="${share}% of ${stages[i].name} value reached ${st.name}"><rect x="${x - 21}" y="${mid - 11}" width="42" height="22" rx="11" fill="#fff"/><text ${MONO} x="${x}" y="${mid + 4}" text-anchor="middle" fill="${INK}" font-weight="700">${share}%</text></g>`;
    });
    el.innerHTML = svg(w, h, s, "Sales funnel: value that reached each stage");
  }

  // Funnel read top to bottom, with the figures inside the shape.
  function funnelStack(el, stages) {
    const w = el.clientWidth, h = el.clientHeight, gap = 4, row = (h - gap * (stages.length - 1)) / stages.length;
    const half = v => w * v / stages[0].total / 2;
    let s = "";
    stages.forEach((st, i) => {
      const y0 = i * (row + gap), y1 = y0 + row, a = half(st.total), b = half((stages[i + 1] || st).total), cx = w / 2, m = y0 + row / 2;
      s += `<path data-tip="${st.name}: ${st.count} deals" fill="${st.fill}" d="M${cx - a},${y0 + 8}q0,-8 8,-8H${cx + a - 8}q8,0 8,8C${cx + a},${m} ${cx + b},${m} ${cx + b},${y1}H${cx - b}C${cx - b},${m} ${cx - a},${m} ${cx - a},${y0 + 8}Z"/>`;
      s += `<text x="${cx}" y="${m - 4}" text-anchor="middle" fill="${st.on}" font-size="13" font-weight="600">${st.name}</text>`;
      s += `<text ${MONO} x="${cx}" y="${m + 15}" text-anchor="middle" fill="${st.on}" font-size="15" font-weight="700">${M.money(st.total)}</text>`;
    });
    el.innerHTML = svg(w, h, s, "Sales funnel: value that reached each stage");
  }

  window.Charts = { area, columns, spark, donut, funnelFlow, funnelStack };
})();
