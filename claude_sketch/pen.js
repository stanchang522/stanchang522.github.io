// 共用畫筆：手抖線、有遮擋的形狀、斜線暗面
(function () {
  const INK = '#23262b';
  const P = { ink: INK, paint: true, hid: 'hatch0' };
  let made = 0;
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const j = a => (rnd() - .5) * 2 * a;
  const f = n => n.toFixed(1);

  // 帶一點手抖的線
  function dPath(pts, { close, smooth, amp = 2.2 } = {}) {
    const p = close ? [...pts, pts[0]] : pts;
    let q = [];
    if (smooth) q = p;
    else for (let i = 0; i < p.length - 1; i++) {
      const [x1, y1] = p[i], [x2, y2] = p[i + 1];
      const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 90));
      for (let k = 0; k < n; k++) q.push([x1 + (x2 - x1) * k / n + (k ? j(amp) : j(1)), y1 + (y2 - y1) * k / n + (k ? j(amp) : j(1))]);
      if (i === p.length - 2) q.push([x2 + j(1), y2 + j(1)]);
    }
    let d = `M${f(q[0][0])},${f(q[0][1])}`;
    if (!smooth) return d + q.slice(1).map(a => `L${f(a[0])},${f(a[1])}`).join('');
    for (let i = 0; i < q.length - 1; i++) {
      const a = q[i - 1] || q[i], b = q[i], c = q[i + 1], e = q[i + 2] || c;
      d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`;
    }
    return d;
  }
  const line = (pts, c = INK, w = 3, o = {}) =>
    `<path d="${dPath(pts, o)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}/>`;
  const fill = (pts, c, op = 1, dx = 0, dy = 0, smooth) =>
    `<path d="${dPath(pts, { close: true, amp: 0, smooth })}" fill="${c}" opacity="${op}"${dx || dy ? ` transform="translate(${dx} ${dy})"` : ''}/>`;
  const oval = (cx, cy, rx, ry, a = 0, b = 360, st = 30) => {
    const r = [];
    for (let t = a; t <= b; t += st) r.push([cx + rx * Math.cos(t * Math.PI / 180), cy + ry * Math.sin(t * Math.PI / 180)]);
    return r;
  };
  // 有遮擋的形狀：先鋪白，再上色，再描線
  function shape(pts, col, color, w = 3, o = {}) {
    return fill(pts, '#fff', 1, 0, 0, o.smooth) + (color && col && P.paint ? fill(pts, col, o.op || .82, 3, 3, o.smooth) : '') + line(pts, P.ink, w, { ...o, close: true, dash: 0, op: 0 });
  }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  function blob([cx, cy, r], bumps = 11) {
    let d = '';
    const p = [];
    for (let i = 0; i <= bumps; i++) {
      const a = i / bumps * Math.PI * 2, k = r * (i === bumps ? 1 : .92 + rnd() * .16);
      p.push([cx + Math.cos(a) * k * 1.15, cy + Math.sin(a) * k * .8]);
    }
    p[bumps] = p[0];
    d = `M${f(p[0][0])},${f(p[0][1])}`;
    for (let i = 1; i <= bumps; i++) { const s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) * .56; d += `A${f(s)},${f(s)} 0 0 1 ${f(p[i][0])},${f(p[i][1])}`; }
    return d;
  }
  // 暗面：mode 'light' 粗斜線、'line' 淡斜線、'color' 疊深色
  const shade = (pts, mode, dark = '#2c3a4a', op = .34) => mode === 'color' ? fill(pts, dark, op)
    : `<path d="${dPath(pts, { close: true, amp: 0 })}" fill="url(#${P.hid})" opacity="${mode === 'light' ? 1 : .5}"/>`;
  const doc = (w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><pattern id="${P.hid}" width="33" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M4,-2Q6,30 4,62M15,-2Q13,28 15,62M26,-2Q28,34 26,62" fill="none" stroke="${INK}" stroke-width="3.4"/></pattern></defs><rect width="${w}" height="${h}" fill="#fff"/>${s}</svg>`;
  // 太陽和光的方向
  function sun(x, y, tx, ty, c) {
    let s = line(oval(x, y, 26, 26), c, 5, { smooth: 1 });
    for (let a = 0; a < 360; a += 45) { const r = a * Math.PI / 180; s += line([[x + 38 * Math.cos(r), y + 38 * Math.sin(r)], [x + 54 * Math.cos(r), y + 54 * Math.sin(r)]], c, 5, { amp: 0 }); }
    return s + arrow(x, y, tx, ty, c, 70);
  }
  function arrow(x, y, tx, ty, c, gap = 0) {
    const d = Math.hypot(tx - x, ty - y), u = [(tx - x) / d, (ty - y) / d], a = [x + u[0] * gap, y + u[1] * gap], w = 20;
    return line([a, [tx, ty]], c, 6, { amp: 1 }) + line([[tx - u[0] * w - u[1] * w * .7, ty - u[1] * w + u[0] * w * .7], [tx, ty], [tx - u[0] * w + u[1] * w * .7, ty - u[1] * w - u[0] * w * .7]], c, 6, { amp: 0 });
  }
  window.PEN = Object.assign(P, { rnd, j, f, dPath, line, fill, oval, shape, lerp, blob, shade, doc, sun, arrow, seed: n => { seed = n; P.hid = 'hatch' + (++made); } });
  window.LEVELS = {};
})();
