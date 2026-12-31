/*
 * Opt-in Google Analytics for the static noblerworks.com content sites.
 * Canonical: engineering-standards/scripts/templates/site-analytics.js. Every copy is
 * byte-identical (fleet-parity.json "site-analytics"); edit the canonical, then copy it.
 *
 * - Nothing is requested from Google until the visitor clicks Accept.
 * - Runs only on the hosts below, so a fork or a local copy never reports to us.
 * - Global Privacy Control counts as a decline; "Cookie settings" can still opt in.
 * - Withdrawing consent deletes the cookies and stops loading Google Analytics.
 */
(function () {
  "use strict";
  var MEASUREMENT_ID = "G-K9G8T8XMYR";
  var HOSTS = ["cloud", "data", "ai", "security", "forbidden", "wargames", "ironsight", "travel"];
  var KEY = "nw-analytics-consent";
  var POLICY = "https://noblerworks.com/cookie-policy/";

  var host = location.hostname;
  if (!HOSTS.some(function (h) { return host === h + ".noblerworks.com"; })) return;

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  // False when the browser refuses storage: then we never load analytics,
  // because the choice could not be remembered or withdrawn.
  function write(value) {
    try { localStorage.setItem(KEY, value); return localStorage.getItem(KEY) === value; } catch (e) { return false; }
  }

  var loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted"
    });
    window.gtag("js", new Date());
    window.gtag("config", MEASUREMENT_ID, {
      cookie_domain: host,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
    document.head.appendChild(s);
  }

  function clearCookies() {
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name === "_ga" || name === "_ga_" + MEASUREMENT_ID.slice(2)) {
        document.cookie = name + "=; Max-Age=0; path=/; domain=" + host;
        document.cookie = name + "=; Max-Age=0; path=/";
      }
    });
  }

  function choose(value) {
    var stored = write(value);
    closeBanner();
    if (value === "granted" && stored) { load(); return; }
    clearCookies();
    if (loaded) location.reload(); // the only way to unload a running tag
  }

  var CSS =
    ".nwc{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;padding:16px;" +
    "box-sizing:border-box;background:#14171c;color:#f1f3f5;border:1px solid #3a414b;border-radius:10px;" +
    "box-shadow:0 8px 30px rgba(0,0,0,.45);font:14px/1.5 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:left}" +
    ".nwc p{margin:0 0 12px;color:#f1f3f5;font:inherit}.nwc a{color:#9ecbff;text-decoration:underline}" +
    ".nwc div{display:flex;gap:10px;flex-wrap:wrap}" +
    ".nwc button{flex:1 1 120px;min-height:44px;padding:8px 14px;border:1px solid #8b95a1;border-radius:8px;" +
    "background:#262c34;color:#fff;font:600 14px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;cursor:pointer}" +
    ".nwc button:hover{background:#39414c}.nwc button:focus-visible,.nwc-open:focus-visible{outline:3px solid #9ecbff;outline-offset:2px}" +
    ".nwc-open{display:inline-block;margin:8px 0 0;padding:6px 0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}" +
    "@media print{.nwc{display:none}}";

  var banner = null;
  function closeBanner() {
    if (banner) { banner.remove(); banner = null; }
  }
  function button(label, value) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", function () { choose(value); });
    return b;
  }
  function openBanner(focus) {
    if (banner) return;
    banner = document.createElement("section");
    banner.className = "nwc";
    banner.setAttribute("aria-label", "Cookie choice");
    var p = document.createElement("p");
    p.appendChild(document.createTextNode(
      "Can we count your visit? If you accept, Google Analytics sets cookies and records the pages you view, links to other sites you click, files you download, " +
      "how you got here, your approximate location and your browser type. No ads. " +
      "If you decline, nothing is sent to Google Analytics. "));
    var a = document.createElement("a");
    a.href = POLICY;
    a.textContent = "Cookie policy";
    p.appendChild(a);
    var row = document.createElement("div");
    var decline = button("Decline", "denied");
    row.appendChild(decline);
    row.appendChild(button("Accept", "granted"));
    banner.appendChild(p);
    banner.appendChild(row);
    document.body.appendChild(banner);
    if (focus) decline.focus();
  }

  function start() {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    var footer = document.querySelector(".md-copyright") || document.querySelector("footer .wrap") || document.querySelector("footer");
    if (footer) {
      var open = document.createElement("button");
      open.type = "button";
      open.className = "nwc-open";
      open.textContent = "Cookie settings";
      open.addEventListener("click", function () { openBanner(true); });
      footer.appendChild(open);
    }

    var choice = read();
    if (choice === "granted") load();
    else if (choice !== "denied" && navigator.globalPrivacyControl !== true) openBanner(false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
