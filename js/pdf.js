/* PDF прямо на телефоне, без сервера: каждый лист A4 рисуем в картинку и складываем в файл. */
var Pdf = (function () {
  function css() {
    var o = '';
    Array.prototype.forEach.call(document.styleSheets, function (s) {
      try { Array.prototype.forEach.call(s.cssRules, function (r) { if (r.type === 1 || r.type === 5) o += r.cssText + '\n'; }); } catch (e) {}
    });
    if (o.indexOf('.sheet') < 0) throw new Error('стили недоступны');
    return o;
  }
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('лист не нарисовался')); }; i.src = src; }); }
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  async function page(html, style) {
    var d = document.createElement('div'); d.innerHTML = html;
    var x = new XMLSerializer().serializeToString(d);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123"><foreignObject width="794" height="1123"><style xmlns="http://www.w3.org/1999/xhtml">' + style.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</style>' + x + '</foreignObject></svg>';
    var src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    var img = await load(src); await wait(60);                    // Safari подхватывает встроенный шрифт со второго раза
    img = await load(src);
    var c = document.createElement('canvas'), k = 2; c.width = 794 * k; c.height = 1123 * k;
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    var b = atob(c.toDataURL('image/jpeg', .9).split(',')[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return {u: u, w: c.width, h: c.height};
  }
  function join(pages) {
    var enc = new TextEncoder(), out = [], len = 0, off = [];
    var put = function (x) { var u = typeof x === 'string' ? enc.encode(x) : x; out.push(u); len += u.length; };
    var obj = function (n, f) { off[n] = len; put(n + ' 0 obj\n'); f(); put('\nendobj\n'); };
    put('%PDF-1.4\n');
    obj(1, function () { put('<</Type/Catalog/Pages 2 0 R>>'); });
    obj(2, function () { put('<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map(function (p, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + ']>>'); });
    pages.forEach(function (p, i) {
      var n = 3 + i * 3, s = 'q 595 0 0 842 0 0 cm /I Do Q';
      obj(n, function () { put('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ' + (n + 1) + ' 0 R>>>>/Contents ' + (n + 2) + ' 0 R>>'); });
      obj(n + 1, function () { put('<</Type/XObject/Subtype/Image/Width ' + p.w + '/Height ' + p.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.u.length + '>>stream\n'); put(p.u); put('\nendstream'); });
      obj(n + 2, function () { put('<</Length ' + s.length + '>>stream\n' + s + '\nendstream'); });
    });
    var x = len, N = off.length;
    put('xref\n0 ' + N + '\n0000000000 65535 f \n');
    for (var i = 1; i < N; i++) put(String(off[i]).padStart(10, '0') + ' 00000 n \n');
    put('trailer<</Size ' + N + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF');
    return new Blob(out, {type: 'application/pdf'});
  }
  return {picture: async function (sheet) { var p = await page(sheet, css()); return new Blob([p.u], {type: 'image/jpeg'}); },
  make: async function (sheets, tick) {
    var st = css(), pages = [];
    for (var i = 0; i < sheets.length; i++) { tick(i + 1, sheets.length); pages.push(await page(sheets[i], st)); }
    return join(pages);
  }};
})();
