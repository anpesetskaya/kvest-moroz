/* СЦЕНЫ ДЛЯ ПЕЧАТИ. Рисунок линией, мало чернил, снег = белая бумага.
   Нельзя рисовать: места тайников (ёлка, дверь, кружка…), снеговиков (их считают), значки шифра (звезда, луна, колокольчик…).
   История: белый медведь ушёл с варежкой, в которой лежит записка Деда Мороза. К восьмой карточке его догнали. */
var ART = (function () {
  function at(x, y, s, g, flip) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')">' + g + '</g>'; }
  var mitten = '<path class="r" d="M4 26Q-2 2 14 2q12 0 13 14 4-6 9-2 4 5-9 14v4H5z"/><path class="w" d="M3 27h27v9H3z"/><path d="M11 12l7 7M18 12l-7 7" stroke-width="2"/>';
  var scarf = '<path class="r" d="M24 52q26 14 52 0l3 9q-29 16-58 0z"/><path class="r" d="M64 60l13-3 5 25-13 3z"/><path d="M70 79l1 7M76 78l2 7" stroke-width="2"/>';
  function bear(face) {
    return '<ellipse class="w" cx="50" cy="84" rx="37" ry="33"/><ellipse class="w" cx="25" cy="112" rx="15" ry="9"/><ellipse class="w" cx="75" cy="112" rx="15" ry="9"/><circle class="w" cx="26" cy="13" r="10"/><circle class="w" cx="74" cy="13" r="10"/><circle class="f" cx="26" cy="14" r="4"/><circle class="f" cx="74" cy="14" r="4"/><ellipse class="w" cx="50" cy="32" rx="33" ry="27"/>' +
      (face === 'yawn' ? '<path d="M30 25q5 4 10 0M60 25q5 4 10 0"/><ellipse class="k" cx="50" cy="32" rx="5" ry="3.5"/><ellipse class="f" cx="50" cy="46" rx="10" ry="9"/>' :
        '<circle class="k" cx="37" cy="27" r="2.6"/><circle class="k" cx="63" cy="27" r="2.6"/><ellipse class="w" cx="50" cy="42" rx="14" ry="10"/><ellipse class="k" cx="50" cy="37" rx="6" ry="4"/><path d="M50 41v4q-4 4-8 1M50 45q4 4 8 1"/>') + scarf;
  }
  /* медведь со спины уходит с варежкой: ноги стоят на линии y=122, хвост на спине, лапа поднята */
  var bearBack = '<path class="w" d="M28 94h17v19a8.5 8.5 0 0 1-17 0zM55 94h17v19a8.5 8.5 0 0 1-17 0z"/>' +
    '<path class="w" d="M76 72q12-8 14-30" stroke-width="13"/><path d="M76 72q12-8 14-30" stroke="#fff" stroke-width="7"/>' +
    '<circle class="w" cx="31" cy="12" r="8"/><circle class="w" cx="69" cy="12" r="8"/><ellipse class="w" cx="50" cy="78" rx="32" ry="30"/>' +
    '<circle class="w" cx="50" cy="31" r="23"/><path class="r" d="M27 50q23 10 46 0l2 8q-25 12-50 0z"/><path class="r" d="M57 57l9 1-2 20-8-1z"/><circle class="w" cx="50" cy="99" r="5"/>' + at(76, 8, .9, mitten);
  var bearSleep = '<path class="w" d="M20 74Q14 22 76 20q62 0 66 54z"/><circle class="w" cx="18" cy="26" r="9"/><circle class="w" cx="52" cy="20" r="9"/><ellipse class="w" cx="34" cy="48" rx="31" ry="25"/><path d="M14 44q5 5 10 0M38 44q5 5 10 0"/><ellipse class="k" cx="30" cy="54" rx="6" ry="4"/><path d="M30 58q0 5 7 4"/><path class="r" d="M62 36q8 16 0 34l10 2q9-20 0-40z"/><path class="w" d="M88 74q-4-18 12-18 14 0 16 18z"/>' + at(62, 48, .9, mitten);
  var deer = '<path d="M30 78l-4 34M42 80v32M70 80l2 32M82 76l6 36" stroke-width="5"/><path class="w" d="M22 64q-2-20 22-20h26q10-2 12-24l18 4q4 44-18 58-20 8-46 2-12-4-14-20z"/><path class="r" d="M80 38l22 5-2 11-22-5z"/><path d="M24 54l-9-5"/><path d="M88 14Q76 4 80-12M80-2l-11-5M98 12q12-8 10-24M107 0l11-4"/><path class="w" d="M86 12q14-6 24 4l14 8q4 10-8 12-22 4-30-8-4-8 0-16z"/><path class="f" d="M86 16q-12-6-15 2 4 8 14 5z"/><circle class="k" cx="103" cy="20" r="2.4"/><circle class="k" cx="122" cy="27" r="5"/>';
  var horns = '<path d="M30 50Q10 34 16 4M14 22L0 14M20 36L6 34M50 50Q70 34 64 4M66 22l14-8M60 36l14-2" stroke-width="5"/><path class="r" d="M72 42q20-10 38 2t34-4l4 11q-20 14-38 4t-36 2z"/>';
  var sleigh = '<path d="M0 82q4 14 24 14h118q26 0 26-18M34 82v14M118 82v14" stroke-width="4"/><path class="r" d="M6 16q10 34 52 32h50q20 0 24-28 16 2 16 18 0 44-38 44H44Q6 82 6 16z"/><path d="M22 46q14 20 40 20h56q14-2 18-18"/><path class="w" d="M10 12q-12-2-9 8 9 4 12-2z"/>';
  var robot = '<path d="M40 16V5"/><circle class="w" cx="40" cy="4" r="4"/><path class="w" d="M14 16h52v30H14zM20 50h40v34H20z"/><circle class="k" cx="30" cy="29" r="4"/><circle class="k" cx="50" cy="29" r="4"/><path d="M30 39h20M30 84v14M50 84v14M22 98h14M44 98h14M20 58L4 70M60 58l18-12"/><path class="r" d="M12 60q30 14 56-2l2 9q-28 16-58 2zM22 80q22-4 40-14l3 8q-20 12-42 14z"/><path class="r" d="M78 46q-4-18 12-18 10 8-6 18 20-2 18 10-12 8-20-6z"/><path d="M70 64q24 10 40-4t30 6-6 18"/>';
  var moroz = '<path class="r" d="M38 86L10 226h140L122 86z"/><path class="w" d="M8 214h144v18H8zM72 110h16v106H72z"/><path class="r" d="M40 96L8 150l18 14 24-40zM120 96l30 46-18 18-24-38z"/><path class="w" d="M4 146l24 18-7 11-24-18zM152 138l-24 20 8 11 23-20z"/><path class="r" d="M44 44Q46 6 80 4q34 2 36 40z"/><path class="w" d="M38 40h84v16H38z"/><circle class="w" cx="80" cy="4" r="8"/><path class="w" d="M46 56h68v20H46z"/><circle class="k" cx="67" cy="66" r="3"/><circle class="k" cx="93" cy="66" r="3"/><path class="w" d="M44 62q-10 40 8 66 14 22 28 34 14-12 28-34 18-26 8-66-10 16-24 14-12-6-24 0-14 2-24-14z"/><circle class="r" cx="80" cy="76" r="6"/><path d="M68 94q12 10 24 0M62 110q4 18 12 28M98 110q-4 18-12 28"/><path d="M162 96v134" stroke-width="6"/><path d="M162 66v30M148 73l28 16M176 73l-28 16"/>';
  var paw = '<path class="w" d="M14 14q8 0 10 9t-10 8-10-8 10-9z"/><circle class="w" cx="3" cy="13" r="3"/><circle class="w" cx="10" cy="7" r="3"/><circle class="w" cx="18" cy="7" r="3"/><circle class="w" cx="25" cy="13" r="3"/>';
  var sheet = '<path class="w" d="M0 4l26-4 5 32-26 4z"/><path d="M6 11l15-2M8 18l15-2M9 25l10-2" stroke-width="2"/>';
  function bird() { return '<g transform="scale(.6667)">' + figG('bird') + '</g>'; }   // клювом вправо: к реплике и к сцене
  function hill(d) { return '<path class="w" d="' + (d || 'M-700 100Q-400 80-210 104T0 106Q110 84 230 100t220-4 200 8 300-6 400 4v70H-700z') + '"/>'; }
  function trail(n, x, y, dx) { var o = ''; for (var i = 0; i < n; i++) o += at(x + i * dx, y + (i % 2) * 6, .55, paw); return o; }
  var flying = at(250, 34, 1, sheet) + at(316, 8, .9, sheet) + at(380, 46, 1.1, sheet) + at(452, 14, .8, sheet) + '<path d="M216 56q16-8 26 0M222 70q22-6 40 2M300 62q22 10 44 0M420 70q20 8 38 0" stroke-width="2"/>';
  var scenes = {
    1: hill() + at(120, 22, 1.25, bird()) + flying,
    2: hill('M-700 104Q-300 90 0 100 120 92 260 102t390-8 700 6v70H-700z') + trail(9, 120, 96, 42) + at(530, -2, .86, bearBack),
    3: hill() + at(400, 2, .88, bear('yawn')) + at(150, 40, 1, bird()),
    4: hill() + at(130, 14, .8, deer) + at(520, 14, .8, deer, true) + '<path d="M300 22v16M325 14v20M350 22v16M286 44l12 8M364 44l-12 8" stroke-width="4"/>',
    5: '<path d="M60 30q60-24 110 0t80-10M420 24q50 22 90-2t90 8M380 54q40 14 70 0" stroke-width="2"/>' + at(260, 42, 1, horns) + hill('M-700 100Q-300 90 0 108q120-18 230-14 30-16 70-8 40-10 80 8 130-6 270 12 300-16 700 0v70H-700z'),
    6: hill() + at(330, 12, .95, sleigh) + at(130, 8, .88, deer) + '<path d="M238 60q50 20 96 6" stroke-width="2"/>',
    7: hill() + at(380, 4, 1, robot) + at(160, 36, 1.05, bird()),
    8: hill('M-700 104Q-300 90 0 100 160 90 320 98t330 0 700 4v70H-700z') + at(400, 18, 1.12, bearSleep) + at(150, 34, 1.05, bird()) + '<text x="372" y="26">хр-р-р</text>'
  };
  function svg(w, h, g, cls) { return '<svg class="art-s ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + g + '</svg>'; }
  function needles(x1, y1, x2, y2, n) { var o = '', dx = (x2 - x1) / n, dy = (y2 - y1) / n, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l; for (var i = 0; i <= n; i++) { var x = x1 + dx * i, y = y1 + dy * i; [1, -1].forEach(function (s) { o += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l' + (ux * 9 - uy * 13 * s).toFixed(1) + ' ' + (uy * 9 + ux * 13 * s).toFixed(1); }); } return '<path class="g" stroke-width="2.6" d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + o + '"/>'; }
  function ball(x, y, r, k) { return '<path d="M' + x + ' ' + (y - r - 6) + 'v6"/><circle class="' + ['r', 'y', 'f'][k % 3] + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>' + (k % 2 ? '<path d="M' + (x - r) + ' ' + y + 'q' + r + ' 8 ' + 2 * r + ' 0"/>' : '<path d="M' + (x - r * .6) + ' ' + (y - 3) + 'l' + r * 1.2 + ' 6" stroke-width="2"/>'); }
  function garland(w, h, n) { // еловая рамка с шарами, только для диплома
    var m = 24, o = needles(m, m, w - m, m, Math.round(w / 13)) + needles(w - m, m, w - m, h - m, Math.round(h / 13)) + needles(w - m, h - m, m, h - m, Math.round(w / 13)) + needles(m, h - m, m, m, Math.round(h / 13)), k = 0, i;
    for (i = 0; i < n; i++) o += ball(60 + (w - 120) * i / (n - 1), m + 16, 11, k++);
    var v = Math.max(2, Math.round(h / w * n) - 1);
    for (i = 1; i <= v; i++) { o += ball(m + 2, m + 20 + (h - 100) * i / v, 11, k++) + ball(w - m - 2, m + 20 + (h - 100) * i / v, 11, k++); }
    return svg(w, h, o, 'garland');
  }
  return {
    scene: function (n) { return figSvg(n === 2 ? 'walk' : 's' + n, 'scene-s'); },
    walk: function () { return figSvg('walk'); },
    walkOld: function () { var t = ''; for (var i = 0; i < 4; i++) t += at(22 + i * 38, 100 + (i % 2) * 6, .55, paw); return svg(300, 126, '<path d="M0 121H300"/>' + t + at(192, 16, .86, bearBack)); },
    party: function () { return figSvg('party', 'party'); },
    partyOld: function () { return svg(620, 246, '<path d="M0 238Q160 226 310 236t310 0"/>' + at(232, 4, 1, moroz) + at(90, 118, 1, bear()) + at(8, 160, 1.15, bird()) + at(590, 118, 1.02, deer, true) + at(400, 138, 1, robot), 'party'); },
    small: function (n) { return svg(80, 88, at(6, 8, 1.2, bird())); },
    bird: function () { return svg(64, 66, bird()); },
    stampMail: function () {
      var p = '', i; for (i = 0; i < 8; i++) p += '<circle class="w" cx="' + (6 + i * 12) + '" cy="4" r="4" stroke-width="1.6"/><circle class="w" cx="' + (6 + i * 12) + '" cy="112" r="4" stroke-width="1.6"/>';
      return svg(190, 130, '<path class="w" d="M4 4h88v108H4z" stroke-width="2"/>' + p + '<path class="f" d="M12 14h72v88H12z" stroke-width="2"/>' + at(18, 26, .94, bird()) + '<text x="48" y="99" text-anchor="middle" class="st">1 шишка</text><circle cx="126" cy="66" r="48" stroke-width="2.4" /><circle cx="126" cy="66" r="31" stroke-width="1.8"/><path id="arcp" d="M88 66a38 38 0 0 1 76 0" stroke="none"/><text class="st" x="126" y="32" text-anchor="middle">тайная</text><text class="st" x="126" y="109" text-anchor="middle">почта</text><text class="st b" x="126" y="64" text-anchor="middle">31</text><text class="st" x="126" y="80" text-anchor="middle">декабря</text><path d="M170 46q8-6 16 0M173 60q7-6 14 0M173 74q7-6 14 0" stroke-width="2"/>', 'mail');
    },
    sign: function () { return '<span class="hand">Дед Мороз<svg viewBox="0 0 120 16" aria-hidden="true"><path d="M2 9C30 15 70 2 118 7M86 4c6 6 14 8 22 5"/></svg></span>'; },
    foot: function () { return svg(40, 34, '<path d="M20 30V8M20 18L6 6M20 18L34 6M20 30l-5 3" stroke-width="3"/>', 'birdfoot'); },
    cap: function () { // снежная шапка с сосульками
      var d = 'M0 0H700V13', x = 700; var h = [10, 15, 9, 24, 11, 14, 9, 13, 20, 10, 14, 9, 12, 26]; h.forEach(function (v) { x -= 50; d += 'Q' + (x + 25) + ' ' + (v + 14) + ' ' + x + ' ' + (v > 18 ? 14 : 11); }); return svg(700, 34, '<path class="w" d="' + d + 'Z"/>', 'cap').replace('viewBox', 'preserveAspectRatio="none" viewBox');
    },
    mitten: function () { return svg(40, 38, mitten); }, garland: garland,
    medal: function () { return svg(130, 170, '<path class="r" d="M42 96L22 166l24-10 14 12 12-64zM88 96l20 70-24-10-14 12-12-64z"/><circle class="w" cx="65" cy="62" r="56"/><circle cx="65" cy="62" r="47" stroke-width="2"/>' + at(30, 27, 1.1, ICONS.flake)); }
  };
})();
