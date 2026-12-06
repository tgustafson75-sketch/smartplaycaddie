// Footer "A SmartPlay AI™ product" link. The served HTML links www.smartplayapps.com; the
// smartplayai.com link sits inert inside <template data-spai-live>, so no live element points
// there. Only when /api/flags says SMARTPLAYAI_LIVE is on does the template's link replace it.
// Never throws, never blocks render; any failure leaves the smartplayapps.com link in place.
(function () {
  function swap(doc, live) {
    if (!live || !doc) return 0;
    var n = 0;
    var boxes = doc.querySelectorAll('[data-spai]');
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var tpl = box.querySelector('template[data-spai-live]');
      var cur = box.querySelector('a[data-spai-link]');
      if (!tpl || !cur || !tpl.content) continue;
      box.replaceChild(tpl.content.cloneNode(true), cur);
      n += 1;
    }
    return n;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { swap: swap };
    return;
  }
  try {
    fetch('/api/flags')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { swap(document, !!(j && j.smartplayaiLive === true)); }, function () {});
  } catch (e) { /* old browser: keep the default link */ }
})();
