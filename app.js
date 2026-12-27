(function () {
  'use strict';
  var O = window.OG, $ = function (id) { return document.getElementById(id); }, KEY = 'og-maker-v1';
  var st = { template: 'gradient' }, logo = null, photo = null, ctx = $('c').getContext && $('c').getContext('2d');
  var fields = ['title', 'subtitle', 'brand', 'url', 'bg', 'accent', 'size', 'tag', 'overlay'];
  Object.keys(O.SIZES).forEach(function (k) { var op = document.createElement('option'); op.value = k; op.textContent = O.SIZES[k].label; $('size').appendChild(op); });
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) { st.template = s.template || st.template; fields.forEach(function (k) { if (s[k] != null) $(k).value = s[k]; }); } } catch (e) {}
  Object.keys(O.TEMPLATES).forEach(function (k) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = O.TEMPLATES[k].label; b.dataset.t = k;
    b.onclick = function () { st.template = k; render(); }; $('tpl').appendChild(b);
  });
  function render() {
    var o = opts();
    var save = Object.assign({}, o); delete save.logo; delete save.bgImage; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
    Array.prototype.forEach.call($('tpl').children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === st.template)); });
    if (!ctx) { $('info').textContent = 'Canvas is not supported in this browser.'; return; }
    size(o);
    var r = O.draw(ctx, o);
    $('info').textContent = r.width + '×' + r.height + ' · title ' + r.titleSize + 'px, ' + r.titleLines.length + ' line(s)' + (r.rtl ? ' · right to left' : '');
    var plain = o.template === 'gradient' || o.template === 'split' || o.template === 'bold' || o.template === 'minimal';
    var back = o.template === 'minimal' ? '#ffffff' : o.bg, cr = plain ? O.contrast(r.fg, back) : null;
    $('contrastMsg').textContent = cr == null ? (o.template === 'photo' || o.template === 'quote') && !photo ? 'Add a background photo for this template, or it uses the background colour.' : '' : cr < 4.5 ? 'Text contrast is ' + cr + ':1, which is hard to read on phones. Pick a darker or lighter background.' : '';
  }
  function opts(title) { var o = { template: st.template, logo: logo, bgImage: photo }; fields.forEach(function (k) { o[k] = $(k).value; }); var sz = O.SIZES[o.size] || O.SIZES.og; o.width = sz.w; o.height = sz.h; if (title != null) o.title = title; return o; }
  function size(o) { if ($('c').width !== o.width) $('c').width = o.width; if ($('c').height !== o.height) $('c').height = o.height; }
  function download(type, ext) {
    var name = O.slug($('title').value) + '-' + $('c').width + 'x' + $('c').height;
    $('c').toBlob(function (b) { if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name + '.' + ext; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }, type, 0.92);
  }
  $('logo').addEventListener('change', function () {
    var f = $('logo').files[0]; if (!f) return;
    var img = new Image(); img.onload = function () { logo = img; render(); }; img.src = URL.createObjectURL(f);
  });
  $('photo').addEventListener('change', function () {
    var f = $('photo').files[0]; if (!f) return;
    var img = new Image(); img.onload = function () { photo = img; if (st.template !== 'photo' && st.template !== 'quote') st.template = 'photo'; render(); }; img.src = URL.createObjectURL(f);
  });
  $('noPhoto').onclick = function () { photo = null; $('photo').value = ''; render(); };
  $('batchGo').onclick = function () {
    var list = $('batch').value.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 50), i = 0;
    if (!list.length || !ctx) { $('batchMsg').textContent = 'Type at least one title.'; return; }
    (function next() {
      if (i >= list.length) { $('batchMsg').textContent = 'Downloaded ' + list.length + ' image(s).'; render(); return; }
      var o = opts(list[i]); size(o); O.draw(ctx, o);
      var name = (i + 1) + '-' + O.slug(list[i]) + '.png'; $('batchMsg').textContent = 'Making ' + (i + 1) + ' of ' + list.length + '…';
      $('c').toBlob(function (b) { if (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); } i++; setTimeout(next, 350); }, 'image/png');
    })();
  };
  $('noLogo').onclick = function () { logo = null; $('logo').value = ''; render(); };
  $('png').onclick = function () { download('image/png', 'png'); };
  $('jpg').onclick = function () { download('image/jpeg', 'jpg'); };
  fields.forEach(function (k) { $(k).addEventListener('input', render); $(k).addEventListener('change', render); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  render();
})();
