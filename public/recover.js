// During a deploy a server that still has the old version answers a request for a new /assets file with the
// home page, and the browser then keeps that wrong answer (the files are cached for a year), which leaves the
// page blank. When a site file fails to load: download the files again, bypassing the cache, and reload.
(function () {
  var KEY = 'asset-recovery';
  var LIMIT = 3;
  var running = false;

  function tries() {
    try {
      var saved = JSON.parse(sessionStorage.getItem(KEY) || '{}');
      return Date.now() - saved.at < 120000 ? saved.n : 0;
    } catch (e) {
      return LIMIT; // no storage: reloading could loop forever
    }
  }

  function recover() {
    if (running) return;
    var n = tries();
    if (n >= LIMIT) return;
    running = true;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ n: n + 1, at: Date.now() }));
    } catch (e) {
      return;
    }
    var urls = {};
    performance.getEntriesByType('resource').forEach(function (r) { urls[r.name] = 1; });
    document.querySelectorAll('script[src],link[rel="modulepreload"]').forEach(function (el) { urls[el.src || el.href] = 1; });
    var own = Object.keys(urls).filter(function (u) { return u.indexOf(location.origin + '/assets/') === 0; });
    setTimeout(function () {
      Promise.all(own.map(function (u) { return fetch(u, { cache: 'reload' }).catch(function () {}); }))
        .then(function () { location.reload(); });
    }, n * 4000);
  }

  window.addEventListener('error', function (e) {
    var el = e.target;
    if (el && el.tagName === 'SCRIPT' && el.src.indexOf(location.origin + '/assets/') === 0) recover();
  }, true);
  window.addEventListener('vite:preloadError', recover);
})();
