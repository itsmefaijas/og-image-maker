(function () {
  'use strict';
  var O = window.OG, $ = function (id) { return document.getElementById(id); }, KEY = 'og-maker-v1';
  var st = { template: 'gradient' }, logo = null, ctx = $('c').getContext && $('c').getContext('2d');
  var fields = ['title', 'subtitle', 'brand', 'url', 'bg', 'accent'];
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) { st.template = s.template || st.template; fields.forEach(function (k) { if (s[k] != null) $(k).value = s[k]; }); } } catch (e) {}
  Object.keys(O.TEMPLATES).forEach(function (k) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = O.TEMPLATES[k].label; b.dataset.t = k;
    b.onclick = function () { st.template = k; render(); }; $('tpl').appendChild(b);
  });
  function render() {
    var o = { template: st.template, logo: logo }; fields.forEach(function (k) { o[k] = $(k).value; });
    var save = Object.assign({}, o); delete save.logo; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
    Array.prototype.forEach.call($('tpl').children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === st.template)); });
    if (!ctx) { $('info').textContent = 'Canvas is not supported in this browser.'; return; }
    var r = O.draw(ctx, o);
    $('info').textContent = '1200×630 · title ' + r.titleSize + 'px, ' + r.titleLines.length + ' line(s)' + (r.rtl ? ' · right to left' : '');
  }
  function download(type, ext) {
    var name = ($('title').value || 'og-image').toLowerCase().replace(/[^\w\u0600-\u06FF\u0D00-\u0D7F]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'og-image';
    $('c').toBlob(function (b) { if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name + '.' + ext; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }, type, 0.92);
  }
  $('logo').addEventListener('change', function () {
    var f = $('logo').files[0]; if (!f) return;
    var img = new Image(); img.onload = function () { logo = img; render(); }; img.src = URL.createObjectURL(f);
  });
  $('noLogo').onclick = function () { logo = null; $('logo').value = ''; render(); };
  $('png').onclick = function () { download('image/png', 'png'); };
  $('jpg').onclick = function () { download('image/jpeg', 'jpg'); };
  fields.forEach(function (k) { $(k).addEventListener('input', render); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  render();
})();
