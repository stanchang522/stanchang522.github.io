// 千本鳥居示範圖：座標依 img/torii.jpg 描線，畫布 1000 x 1500
(function () {
  const BLUE = '#2f5fd0', PALE = '#b9c4d8', INK = '#23262b';
  const RED = '#dd4a26', BLACK = '#33373d', GREEN = '#7fa267';
  const P = window.PEN, { rnd, j, f, dPath, line, fill, oval, shape, lerp, blob, shade } = P;

  const VP = [445, 785];
  const G1 = {
    cap: [[0, 135], [90, 168], [200, 187], [500, 214], [820, 240], [1000, 245], [1000, 300], [965, 335], [935, 338], [110, 262], [50, 255]],
    kasagi: [[112, 228], [935, 306], [925, 355], [118, 283]],
    nuki: [[108, 348], [935, 418], [932, 474], [105, 413]],
    strut: [[515, 303], [566, 308], [566, 386], [515, 382]],
    L: [[252, 268], [315, 268], [254, 968], [168, 965]],
    R: [[750, 318], [808, 314], [852, 978], [770, 975]],
    bL: [[150, 965], [266, 966], [258, 1165], [130, 1160]],
    bR: [[757, 977], [868, 980], [876, 1160], [760, 1155]],
    sL: [192, 1165, 90, 46], sR: [818, 1157, 84, 40]
  };
  const G2 = {
    cap: [[298, 444], [500, 458], [750, 462], [750, 490], [298, 472]],
    kasagi: [[300, 472], [738, 489], [735, 512], [300, 497]],
    nuki: [[295, 537], [738, 557], [735, 588], [295, 566]],
    strut: [[490, 505], [520, 506], [520, 547], [490, 546]],
    L: [[350, 488], [383, 488], [356, 897], [310, 895]],
    R: [[625, 502], [660, 502], [680, 907], [635, 905]],
    bL: [[300, 895], [358, 897], [355, 997], [291, 994]],
    bR: [[628, 905], [686, 907], [684, 1000], [628, 998]],
    sL: [320, 998, 46, 21], sR: [656, 1000, 40, 18]
  };
  const G3 = {
    cap: [[296, 570], [500, 588], [735, 594], [700, 610], [296, 594]],
    kasagi: [[298, 598], [696, 611], [695, 629], [298, 620]],
    nuki: [[292, 652], [696, 663], [695, 684], [292, 676]],
    strut: [[484, 624], [502, 625], [502, 658], [484, 657]],
    L: [[384, 622], [402, 622], [384, 890], [364, 890]],
    R: [[602, 626], [625, 626], [632, 918], [612, 918]],
    bL: [[360, 890], [386, 890], [384, 962], [358, 962]],
    bR: [[609, 918], [634, 918], [630, 985], [610, 985]],
  };
  // 隧道深處：柱腳與橫樑一路縮向消失點
  const INNER = [.9, .76, .63, .51, .41, .32, .24].map(t => ({
    t, tl: lerp([VP[0] - 6, 742], [404, 688], t), tr: lerp([VP[0] + 14, 742], [606, 692], t),
    br: lerp([VP[0] + 14, 822], [600, 965], t), bl: lerp([VP[0] - 6, 822], [398, 945], t)
  }));
  const PATH_L = [[105, 1480], [200, 1285], [300, 1105], [400, 960], [424, 895], [425, 826]];
  const PATH_R = [[1000, 1428], [800, 1240], [700, 1112], [600, 990], [520, 892], [447, 826]];
  const TREES = [[90, 70, 120], [300, 60, 130], [520, 90, 110], [700, 60, 120], [900, 90, 130], [420, 385, 55], [650, 372, 50], [930, 600, 85], [900, 850, 70], [60, 330, 70]];

  const trees = (c, w, color) => TREES.map(t => { const d = blob(t); return (color ? `<path d="${d}" fill="${GREEN}" opacity=".6" transform="translate(5 4)"/>` : '') + `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; }).join('');

  function person(x, foot, c, w, color) {
    const h = foot - VP[1], hd = h * .075, top = VP[1] - hd;
    const body = [[x - h * .11, top + h * .2], [x + h * .11, top + h * .2], [x + h * .1, top + h * .58], [x - h * .1, top + h * .58]];
    return fill(body, '#fff') + (color ? fill(body, BLACK, .55, 2, 2) : '') + line(oval(x, top + hd, hd, hd * 1.15), c, w, { smooth: 1 }) + line(body, c, w, { close: 1, amp: 1 })
      + line([[x - h * .05, top + h * .58], [x - h * .07, foot]], c, w, { amp: 1 }) + line([[x + h * .05, top + h * .58], [x + h * .06, foot - 2]], c, w, { amp: 1 });
  }

  // 步驟 1
  function s1(c, c2) {
    const m = (x1, y1, x2, y2) => line([[x1, y1], [x2, y2]], c, 5, { amp: 1 });
    return line([[10, 10], [990, 10], [990, 1490], [10, 1490]], c, 4, { close: 1 })
      + line([[10, VP[1]], [990, VP[1]]], c, 5)
      + [[192, 1190], [818, 1180], [285, 265], [779, 315]].map(p => line([VP, p], c2, 3, { dash: '14 12', amp: 0 })).join('')
      + line(oval(VP[0], VP[1], 15, 15), c, 5, { smooth: 1 })
      + m(105, 150, 105, 215) + m(935, 215, 935, 280) + m(80, 1190, 310, 1190) + m(720, 1190, 910, 1190);
  }
  // 步驟 2
  function gateBox(g, c, w) {
    const q = (a) => line(a, c, w, { close: 1 });
    return q([g.L[0], g.L[1], g.bL[2], g.bL[3]]) + q([g.R[0], g.R[1], g.bR[2], g.bR[3]]) + q(g.kasagi) + q(g.nuki);
  }
  const s2 = c => gateBox(G1, c, 5) + gateBox(G2, c, 4) + gateBox(G3, c, 3) + INNER.filter((_, i) => i % 2 === 0).map(g => line([g.bl, g.tl, g.tr, g.br], c, 2.5, { amp: 1 })).join('');
  // 步驟 3
  const LAN = {
    roof: [[708, 722], [770, 704], [800, 690], [838, 692], [896, 714], [886, 731], [716, 731]],
    body: [[745, 731], [862, 731], [862, 790], [745, 790]], plate: [[730, 790], [866, 790], [862, 808], [730, 808]],
    foot: [[768, 808], [840, 808], [842, 880], [890, 955], [706, 925], [762, 870]],
    b1: [[706, 922], [890, 955], [888, 1010], [706, 975]], b2: [[655, 984], [960, 1052], [958, 1096], [757, 1110], [655, 1040]]
  };
  const SIDE = {
    cap: [[0, 372], [95, 468], [196, 516], [186, 528], [90, 487], [0, 412]], kas: [[0, 412], [90, 487], [183, 526], [180, 544], [90, 508], [0, 440]],
    nuki: [[0, 492], [176, 580], [176, 607], [0, 520]], p: [[107, 512], [144, 512], [140, 865], [95, 862]], b: [[85, 866], [148, 868], [152, 945], [84, 940]]
  };
  const STEPS_L = [[[0, 1030], [150, 955], [152, 988], [0, 1075]], [[0, 1075], [140, 1020], [142, 1062], [0, 1130]]];
  const s3 = c => {
    const q = a => line(a, c, 4, { close: 1 });
    return line(PATH_L, c, 5, { smooth: 1 }) + line(PATH_R, c, 5, { smooth: 1 }) + trees(c, 4)
      + q(SIDE.p) + q(SIDE.kas) + q(SIDE.nuki) + q(LAN.roof) + q([[745, 731], [862, 731], [890, 955], [706, 925]]) + q(LAN.b2)
      + q([[0, 1030], [150, 955], [142, 1062], [0, 1130]]) + person(480, 930, c, 4);
  };

  // 步驟 4、5
  function hatch(a, b, c2, d, n, w = 2, op = .7) { // a→b 與 d→c2 之間的平行線
    let s = ''; for (let i = 0; i <= n; i++) s += line([lerp(a, b, i / n), lerp(d, c2, i / n)], INK, w, { amp: 1, op }); return s;
  }
  function glyphs(x1, y1, x2, y2, s) { // 柱上的字只用小筆觸暗示
    let r = ''; const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / (s * 1.5));
    for (let i = 0; i < n; i++) {
      const [x, y] = lerp([x1, y1], [x2, y2], i / n);
      r += line([[x - s * .5, y + j(2)], [x + s * .5, y + j(3)]], INK, 2.6, { amp: 0 }) + line([[x + j(3), y - s * .35], [x + j(4), y + s * .6]], INK, 2.6, { amp: 0 });
      if (i % 2) r += line([[x - s * .4, y + s * .45], [x + s * .45, y + s * .35]], INK, 2.2, { amp: 0 });
    }
    return r;
  }
  const under = (a, mode) => shade([lerp(a[0], a[3], .62), lerp(a[1], a[2], .62), a[2], a[3]], mode, '#7a1d0e');
  function gate(g, w, color, mode) {
    let s = '';
    for (const k of ['sL', 'sR']) if (g[k]) s += shape(oval(...g[k]), '#a9ad9c', color, w * .8, { smooth: 1, op: .5 });
    s += shape(g.cap, BLACK, color, w) + shape(g.strut, RED, color, w * .8) + shape(g.kasagi, RED, color, w) + shape(g.nuki, RED, color, w);
    s += shade(g.cap, mode, '#15181c', .4) + under(g.kasagi, mode) + under(g.nuki, mode);
    for (const [p, b] of [[g.L, g.bL], [g.R, g.bR]]) {
      s += shape(p, RED, color, w) + shape(b, BLACK, color, w);
      // 橫樑正下方的柱身、整個柱腳都暗
      const top = b === g.bL ? .16 : .17;
      s += shade([p[0], p[1], lerp(p[1], p[2], top), lerp(p[0], p[3], top)], mode, '#7a1d0e') + shade(b, mode, '#15181c', .5);
    }
    return s;
  }
  function art(mode) {
    const color = mode === 'color', light = mode === 'light', INK = light ? '#8b94a4' : '#23262b';
    P.ink = INK; P.paint = color;
    let s = trees(INK, 2.4, color);
    // 葉叢筆觸
    if (!light) for (const [cx, cy, r] of TREES) for (let i = 0; i < 6; i++) { const x = cx + j(r * .7), y = cy + j(r * .45); s += line([[x - 11, y], [x - 4, y - 8], [x + 3, y], [x + 10, y - 7]], INK, 1.8, { smooth: 1, op: .7 }); }
    s += line([[905, 0], [950, 130], [985, 245]], INK, 3) + line([[935, 0], [985, 150], [1000, 190]], INK, 3) + line([[655, 0], [610, 110], [580, 205]], INK, 3);
    // 左側小鳥居與石階
    s += shape(SIDE.cap, BLACK, color, 2.4) + shape(SIDE.kas, RED, color, 2.4) + shape(SIDE.nuki, RED, color, 2.4) + shape(SIDE.p, RED, color, 2.6) + shape(SIDE.b, BLACK, color, 2.6);
    STEPS_L.forEach(a => s += shape(a, '#a9ad9c', color, 2.4, { op: .45 }));
    // 石燈籠
    for (const k of ['b2', 'b1', 'foot', 'body', 'plate', 'roof']) s += shape(LAN[k], '#a9ad9c', color, 2.4, { op: .45 });
    s += line([[655, 984], [757, 1046], [960, 1052]], INK, 2) + line([[757, 1046], [757, 1110]], INK, 2);
    // 參道
    const road = [...PATH_L, ...[...PATH_R].reverse(), [1000, 1500], [100, 1500]];
    s += `<path d="${dPath(PATH_L, { smooth: 1 })}L${dPath([...PATH_R].reverse(), { smooth: 1 }).slice(1)}L1000,1500L95,1500Z" fill="#fff"/>`;
    if (color) s += fill([[300, 1105], [400, 960], [425, 826], [447, 826], [600, 990], [700, 1112]], BLACK, .16) + fill([[258, 1180], [752, 1180], [800, 1240], [226, 1240]], BLACK, .12);
    s += line(PATH_L, INK, 3.4, { smooth: 1 }) + line(PATH_R, INK, 3.4, { smooth: 1 });
    if (!light) for (let i = 0; i < 26; i++) { const y = 1130 + rnd() * 330, k = (y - 826) / 640; s += line([[420 + j(230) * k + 60 * k, y], [440 + j(230) * k * .2 + 80 * k + j(200) * k, y + j(3)]].map((p, n, a) => n ? [a[0][0] + 14 + rnd() * 16, a[0][1] + j(2)] : p), INK, 1.8, { op: .6, amp: 0 }); }
    // 隧道：遠到近，整段都在暗處
    s += shape([INNER[6].tl, INNER[6].tr, INNER[6].br, INNER[6].bl], BLACK, color, 1.8) + shade([INNER[6].tl, INNER[6].tr, INNER[6].br, INNER[6].bl], mode, '#15181c', .5);
    [...INNER].reverse().forEach(g => {
      const w = 6 + g.t * 13, m = .76;
      const L = [[g.tl[0] - w, g.tl[1]], g.tl, g.bl, [g.bl[0] - w, g.bl[1]]], R = [g.tr, [g.tr[0] + w, g.tr[1]], [g.br[0] + w, g.br[1]], g.br];
      s += shape([[g.tl[0] - w, g.tl[1] - 7 * g.t - 3], [g.tr[0] + w, g.tr[1] - 7 * g.t - 3], [g.tr[0] + w, g.tr[1] + 9 * g.t], [g.tl[0] - w, g.tl[1] + 9 * g.t]], RED, color, 1.8, { op: .9 });
      for (const p of [L, R]) { s += shape(p, RED, color, 1.8, { amp: .8, op: .9 }); s += fill([lerp(p[0], p[3], m), lerp(p[1], p[2], m), p[2], p[3]], light ? '#8b94a4' : BLACK, color ? .9 : .75); s += shade(p, mode, '#7a1d0e', .42); }
    });
    s += person(480, 930, INK, 2.4, color);
    s += gate(G3, 2.2, color, mode) + gate(G2, 2.8, color, mode);
    if (light) return s + gate(G1, 4.2, color, mode) + [[330, 40], [500, 30], [670, 40]].map(([x, y]) => P.arrow(x, y, x, y + 110, '#2f5fd0')).join('');
    s += hatch([302, 474], [735, 491], [735, 498], [302, 483], 34, 1.6, .55);
    s += gate(G1, 4.2, color, mode);
    // 焦點：最前面的鳥居
    s += line([[0, 150], [200, 204], [500, 230], [820, 256], [1000, 262]], INK, 2.4, { op: .8 }) + hatch([60, 190], [960, 262], [945, 292], [80, 222], 60, 2, .7);
    s += glyphs(277, 440, 253, 670, 19) + glyphs(222, 690, 200, 890, 19) + glyphs(250, 690, 232, 890, 17) + glyphs(800, 560, 810, 800, 17) + glyphs(369, 590, 343, 850, 11) + glyphs(637, 600, 641, 740, 8);
    s += [[[190, 354], [198, 333], [240, 348], [240, 359]], [[308, 363], [308, 350], [355, 345], [363, 368]], [[705, 397], [712, 376], [757, 392], [757, 402]], [[812, 405], [812, 392], [858, 394], [860, 411]]].map(a => shape(a, RED, color, 2.6)).join('');
    for (const [cx, cy, rx, ry] of [G1.sL, G1.sR]) s += line(oval(cx, cy - 2, rx * .82, ry * .55, 10, 170), INK, 2, { smooth: 1, op: .7 });
    return s;
  }

  function render(step) {
    P.seed(77);
    let s = '';
    if (step === 1) s = s1(BLUE, '#7b98dc');
    if (step === 2) s = s1(PALE, '#d5dcea') + s2(BLUE);
    if (step === 3) s = s2(PALE) + line([[10, VP[1]], [990, VP[1]]], PALE, 3) + s3(BLUE);
    if (step >= 4) s = art(['light', 'line', 'color'][step - 4]);
    return P.doc(1000, 1500, s);
  }

  window.LEVELS.torii = {
    render, colors: [['朱紅', RED], ['墨黑', BLACK], ['葉綠', GREEN]], focus: 2,
    tips: [
      ['先在紙上畫一個直式外框，寬 2、高 3。中間偏下畫一條橫線，這就是你眼睛的高度。',
        ['在橫線中央偏左點一點，這是消失點。', '用短線標出最前面鳥居的左右寬度和柱腳位置。', '從消失點往四個角落輕輕拉線。']],
      ['先畫最前面那座，再往裡面一座一座變小。每座鳥居只要兩根柱子、兩根橫樑。',
        ['柱腳都踩在同一條斜線上，斜線指向消失點。', '越往裡面，柱子越細、間隔越密。', '第三座之後，只畫一個「ㄇ」字就好。']],
      ['畫出參道、兩側的樹和石燈籠。樹只畫一團一團的外形。',
        ['參道兩邊越遠越窄，最後收在消失點附近。', '照片裡沒有人，可以自己加一個：頭對齊橫線，大小就會對。']],
      ['這裡在樹蔭下，沒有明顯的太陽，光大致從上方來。先分出哪裡暗，再決定哪裡要多畫。',
        ['瞇起眼睛看照片，只分「亮」和「暗」兩塊。', '最暗的是隧道深處、橫樑底面和柱腳。', '暗的地方用同一個方向的斜線塗滿，參道留白。']],
      ['只把最前面那座鳥居畫仔細，後面的簡單帶過。',
        ['暗面已經有斜線，不用再描一次。', '柱上的字不用寫對，用小筆觸表示就好。', '葉子畫幾個小勾，不要整棵填滿。']],
      ['只用三個顏色，參道和天空留白。',
        ['先塗朱紅，等乾後在暗面再疊一層。', '柱腳和屋頂塗墨黑。', '最後用淡綠大片帶過樹叢，影子用加水的淡墨黑。']]
    ]
  };
})();
