/**
 * anvl-analytics tracker v1.0.0
 * Lightweight (~1.5KB gzipped) analytics snippet for ANVL coin sites.
 *
 * Usage — add to your coin site's <head>:
 *   <script
 *     src="https://your-analytics-server.com/tracker.js"
 *     data-anvl-site="your-coin-slug"
 *     async>
 *   </script>
 *
 * Events tracked automatically:
 *   pageview          — on page load
 *   buy_click         — clicks on [data-anvl-buy] elements
 *   wallet_connect    — call AnvlTrack.wallet(address) after wallet connect
 *   dex_click         — clicks on [data-anvl-dex] elements
 *   social_click      — clicks on [data-anvl-social] elements
 */
(function () {
  "use strict";

  var script  = document.currentScript;
  var siteId  = script && script.getAttribute("data-anvl-site");
  var endpoint = (script && script.src)
    ? script.src.replace(/\/tracker\.js.*$/, "/api/event")
    : null;

  if (!siteId || !endpoint) return;

  var sessionId = (function () {
    try {
      var k = "_anvl_sid";
      var v = sessionStorage.getItem(k);
      if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem(k, v); }
      return v;
    } catch (e) { return Math.random().toString(36).slice(2); }
  })();

  function send(eventName, props) {
    if (!endpoint) return;
    var payload = {
      siteId:    siteId,
      sessionId: sessionId,
      event:     eventName,
      url:       location.href,
      referrer:  document.referrer || null,
      props:     props || null,
      ts:        Date.now()
    };
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(endpoint, JSON.stringify(payload));
      } else {
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true
        }).catch(function () {});
      }
    } catch (e) {}
  }

  // ── Auto-track pageview ───────────────────────────────────────────────────
  send("pageview");

  // ── Auto-track buy button clicks ─────────────────────────────────────────
  document.addEventListener("click", function (e) {
    var el = e.target;
    while (el && el !== document) {
      if (el.dataset) {
        if (el.dataset.anvlBuy !== undefined) {
          send("buy_click", { label: el.dataset.anvlBuy || el.textContent.trim().slice(0, 40) });
          return;
        }
        if (el.dataset.anvlDex !== undefined) {
          send("dex_click", { label: el.dataset.anvlDex || "dexscreener" });
          return;
        }
        if (el.dataset.anvlSocial !== undefined) {
          send("social_click", { platform: el.dataset.anvlSocial });
          return;
        }
      }
      el = el.parentElement;
    }
  }, { passive: true });

  // ── Public API ────────────────────────────────────────────────────────────
  window.AnvlTrack = {
    /** Call after wallet connect: AnvlTrack.wallet(publicKey.toBase58()) */
    wallet: function (address) {
      if (!address) return;
      send("wallet_connect", { wallet: address.slice(0, 8) + "…" + address.slice(-4) });
    },
    /** Send any custom event */
    event: function (name, props) {
      send(name, props);
    }
  };
})();
