// The new site (Cloudflare Pages) must never write to the Firebase the team still uses.
// scripts/monta-site.sh injects this file right after firebase-database-compat.js in every
// legacy page it publishes. The old site (GitHub Pages, branch main) never loads it.
//
// Two layers:
//   1. every writing method of the Firebase SDK fails with an error and shows a notice;
//   2. safety net underneath: a write frame never leaves through the WebSocket, and HTTP calls
//      that are not reads never reach Firebase nor the Jarvis Worker (which writes to it).
// If the SDK is not what we expect, the page is stopped instead of running unprotected.
(function () {
  'use strict';
  var MESSAGE = 'Site de ensaio: esta página só mostra dados. Nada foi guardado.';

  function showNotice() {
    function paint() {
      if (document.getElementById('readOnlyNotice')) return;
      var box = document.createElement('div');
      box.id = 'readOnlyNotice';
      box.setAttribute('role', 'alert');
      box.textContent = MESSAGE;
      box.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;padding:12px;text-align:center;background:#fff;color:#000;border-top:1px solid #000;font:14px sans-serif';
      box.onclick = function () { box.remove(); };
      document.body.appendChild(box);
      setTimeout(function () { box.remove(); }, 8000);
    }
    if (document.body) paint(); else document.addEventListener('DOMContentLoaded', paint);
  }

  function deny(done) {
    var error = new Error(MESSAGE);
    error.code = 'PERMISSION_DENIED';
    showNotice();
    if (typeof done === 'function') setTimeout(function () { done(error); }, 0);
    var p = Promise.reject(error);
    p.catch(function () {}); // the page still gets the rejection if it listens
    return p;
  }

  // ---- layer 2: network ----
  var FIREBASE = /(^|\.)(firebasedatabase\.app|firebaseio\.com)$/;
  var JARVIS = /^secretaria\.[a-z0-9-]+\.workers\.dev$/;
  function forbidden(url, method) {
    var host;
    try { host = new URL(url, location.href).hostname; } catch (e) { return false; }
    return !/^(GET|HEAD|OPTIONS)$/i.test(method || 'GET') && (FIREBASE.test(host) || JARVIS.test(host));
  }
  var realFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = input && input.url ? input.url : String(input);
    var method = (init && init.method) || (input && input.method) || 'GET';
    return forbidden(url, method) ? deny() : realFetch.apply(this, arguments);
  };
  var realOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (forbidden(String(url), method)) { showNotice(); throw new Error(MESSAGE); }
    return realOpen.apply(this, arguments);
  };
  if (navigator.sendBeacon) {
    var realBeacon = navigator.sendBeacon;
    navigator.sendBeacon = function (url) { return forbidden(String(url), 'POST') ? false : realBeacon.apply(navigator, arguments); };
  }
  // Firebase wire protocol: p = put, m = merge, o/om = onDisconnect writes.
  var realSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    var host = '';
    try { host = new URL(this.url).hostname; } catch (e) { /* not a URL */ }
    if (FIREBASE.test(host) && typeof data === 'string' && /^\{"t":"d","d":\{"r":\d+,"a":"(p|m|o|om)"/.test(data)) {
      showNotice();
      this.close(); // a long write goes out in several frames: cutting the line loses them all
      return undefined;
    }
    return realSend.apply(this, arguments);
  };

  // ---- layer 1: the Firebase SDK ----
  function stop() {
    window.stop(); // nothing after this script loads or runs
    document.documentElement.innerHTML = '<body>Esta página foi parada: a protecção contra gravações não arrancou.</body>';
    throw new Error('firebase-read-only: unexpected Firebase SDK');
  }
  var db = window.firebase && firebase.database;
  var proto = db && db.Reference && db.Reference.prototype;
  var required = ['set', 'update', 'remove', 'transaction', 'push', 'setWithPriority', 'setPriority', 'onDisconnect'];
  if (!proto || !required.every(function (m) { return typeof proto[m] === 'function'; })) stop();

  function lastFunction(args) {
    for (var i = args.length - 1; i >= 0; i--) if (typeof args[i] === 'function') return args[i];
    return null;
  }
  ['set', 'update', 'remove', 'setWithPriority', 'setPriority'].forEach(function (m) {
    proto[m] = function () { return deny(lastFunction(arguments)); };
  });
  proto.transaction = function (fn, done) { return deny(done); };
  var realPush = proto.push;
  proto.push = function (value, done) {
    var ref = realPush.call(this); // with no value it only makes up a key
    if (value !== undefined) {
      var p = deny(done);
      ref.then = p.then.bind(p);
      ref.catch = p.catch.bind(p);
    }
    return ref;
  };
  proto.onDisconnect = function () {
    var o = {};
    ['set', 'update', 'remove', 'setWithPriority', 'cancel'].forEach(function (m) { o[m] = function () { return deny(); }; });
    return o;
  };
  if (!/deny/.test(String(proto.set)) || !/deny/.test(String(proto.update))) stop();
  window.__firebaseReadOnly = true;
})();
