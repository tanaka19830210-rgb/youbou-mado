/* ============================================================
   要望の窓（youbou-mado）
   アプリの画面の上に「💡 このアプリ、もっとこうしてほしい」の細い帯を出し、
   タップすると要望を書いて送れる窓を開く。

   各アプリには、次の1行を足すだけ（</body> の直前がおすすめ）:
     <script src="https://tanaka19830210-rgb.github.io/youbou-mado/mado.js" data-app="sougei" defer></script>

   使える印（data-…）:
     data-app          … アプリの番号（受け口の「アプリ」タブにある id）。必須
     data-user-key     … ログイン名を読む localStorage のキー。中身が JSON なら name か email を使う
     data-skip-params  … この URL の印があるときは帯を出さない（例: "render"。画像づくり用の画面など）
     data-endpoint     … 受け口の URL を変えたいときだけ（ふだんは書かない）

   このファイルは公開されます。秘密・お名前は書かないこと。
   ============================================================ */
(function () {
  'use strict';

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbxUmJJJMgVJGs9mKFX2VMbQpDpZmkw8Fzs-2Ncn4fIY0Hj71_1p8nJRahUhshBC2hgC/exec';
  var MAX_LEN = 2000;

  var me = document.currentScript;
  if (!me || !me.dataset || !me.dataset.app) return;
  if (window.__youbouMado) return; // 2回読みこまれても1つだけ
  window.__youbouMado = true;

  var cfg = {
    app: me.dataset.app,
    userKey: me.dataset.userKey || '',
    skip: (me.dataset.skipParams || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
    endpoint: me.dataset.endpoint || ENDPOINT
  };

  try {
    var q = new URLSearchParams(location.search);
    for (var i = 0; i < cfg.skip.length; i++) if (q.has(cfg.skip[i])) return;
  } catch (e) { /* 読めなくても帯は出す */ }

  function userName() {
    if (!cfg.userKey) return '';
    try {
      var raw = window.localStorage.getItem(cfg.userKey);
      if (!raw) return '';
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') return String(o.name || o.email || '').slice(0, 100);
        return String(o).slice(0, 100);
      } catch (e) { return String(raw).slice(0, 100); }
    } catch (e) { return ''; }
  }

  var CSS = [
    '#ym-band{flex:none;display:flex;align-items:center;justify-content:center;gap:.4em;width:100%;box-sizing:border-box;',
    'min-height:26px;padding:3px 10px;margin:0;border:0;border-bottom:1px solid #f0d98a;background:#fff8dc;color:#6b5200;',
    'font:600 13px/1.3 system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI",sans-serif;cursor:pointer;text-align:center;}',
    '#ym-band:hover{background:#fff1b8;}',
    '#ym-shade{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;}',
    '#ym-box{background:#fff;color:#222;width:100%;max-width:480px;border-radius:14px;padding:16px;box-sizing:border-box;box-shadow:0 10px 30px rgba(0,0,0,.25);',
    'font:15px/1.6 system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI",sans-serif;-webkit-user-select:text;user-select:text;}',
    '#ym-box h2{font-size:17px;margin:0 0 6px;}',
    '#ym-box p{margin:0 0 8px;color:#555;font-size:13px;}',
    '#ym-box textarea{width:100%;box-sizing:border-box;min-height:120px;font:16px/1.5 inherit;padding:8px;border:1px solid #bbb;border-radius:8px;resize:vertical;-webkit-user-select:text;user-select:text;}',
    '#ym-box .ym-acts{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;}',
    '#ym-box button{font:600 15px inherit;padding:8px 16px;border-radius:8px;border:1px solid #bbb;background:#fff;cursor:pointer;}',
    '#ym-box button.ym-go{background:#3fa34d;border-color:#3fa34d;color:#fff;}',
    '#ym-box button:disabled{opacity:.5;cursor:default;}',
    '#ym-box .ym-msg{min-height:1.4em;font-size:14px;margin-top:6px;}',
    '#ym-box .ym-msg.err{color:#c0392b;}',
    '#ym-box .ym-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;}',
    '@media print{#ym-band,#ym-shade{display:none!important;}}'
  ].join('');

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }

  function openBox() {
    if (document.getElementById('ym-shade')) return;
    var shade = el('div', { id: 'ym-shade' });
    var box = el('div', { id: 'ym-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ym-title' });
    box.appendChild(el('h2', { id: 'ym-title' }, '💡 このアプリ、もっとこうしてほしい'));
    box.appendChild(el('p', null, '思いついたことを、そのまま書いてください。田中さんに届きます。利用者さんのお名前は書かなくて大丈夫です。'));
    var ta = el('textarea', { maxlength: String(MAX_LEN), placeholder: '例：印刷ボタンをもっと大きくしてほしい' });
    var hp = el('input', { 'class': 'ym-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    var msg = el('div', { 'class': 'ym-msg', 'aria-live': 'polite' });
    var acts = el('div', { 'class': 'ym-acts' });
    var cancel = el('button', { type: 'button' }, 'やめる');
    var send = el('button', { type: 'button', 'class': 'ym-go' }, '送る');
    acts.appendChild(cancel); acts.appendChild(send);
    box.appendChild(ta); box.appendChild(hp); box.appendChild(msg); box.appendChild(acts);
    shade.appendChild(box);
    document.body.appendChild(shade);
    setTimeout(function () { ta.focus(); }, 50);

    function close() { if (shade.parentNode) shade.parentNode.removeChild(shade); }
    cancel.addEventListener('click', close);
    shade.addEventListener('click', function (ev) { if (ev.target === shade && !send.disabled) close(); });

    send.addEventListener('click', function () {
      var text = ta.value.trim();
      if (!text) { msg.className = 'ym-msg err'; msg.textContent = '要望を書いてから「送る」を押してください。'; return; }
      send.disabled = true; cancel.disabled = true; ta.readOnly = true;
      msg.className = 'ym-msg'; msg.textContent = '送っています…';
      var payload = {
        action: 'youbou',
        app: cfg.app,
        url: String(location.href).slice(0, 500),
        text: text.slice(0, MAX_LEN),
        name: userName(),
        hp: hp.value
      };
      fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // 事前確認（CORS）を起こさない形
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); }).then(function (out) {
        if (!out || !out.ok) throw new Error((out && out.error) || '受け付けられませんでした');
        msg.className = 'ym-msg';
        msg.textContent = 'ありがとうございます！ 受け付けました（' + out.bangou + '番）。';
        acts.innerHTML = '';
        var ok = el('button', { type: 'button', 'class': 'ym-go' }, 'とじる');
        ok.addEventListener('click', close);
        acts.appendChild(ok);
        setTimeout(close, 4000);
      }).catch(function (e) {
        send.disabled = false; cancel.disabled = false; ta.readOnly = false;
        msg.className = 'ym-msg err';
        msg.textContent = '送れませんでした。時間をおいて、もう一度「送る」を押してください。（' + (e && e.message ? e.message : e) + '）';
      });
    });
  }

  function mount() {
    if (document.getElementById('ym-band')) return;
    var style = el('style'); style.textContent = CSS;
    document.head.appendChild(style);
    var band = el('button', { id: 'ym-band', type: 'button' }, '💡 このアプリ、もっとこうしてほしい');
    band.addEventListener('click', openBox);
    document.body.insertBefore(band, document.body.firstChild);
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
