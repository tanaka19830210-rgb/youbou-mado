/* ============================================================
   要望の窓（youbou-mado）
   アプリの上の帯（印刷・注意などのボタンが並ぶところ）に「要望」ボタンを1つ足し、
   押すと要望を書いて送信できる小さな窓（ポップアップ）を開く。
   ボタンを置く場所が見つからないアプリでは、画面のいちばん上に細い帯を出す。

   各アプリには、次の1行を足すだけ（</body> の直前がおすすめ）:
     <script src="https://tanaka19830210-rgb.github.io/youbou-mado/mado.js" data-app="sougei" defer></script>

   使える印（data-…）:
     data-app          … アプリの番号（受け口の「アプリ」タブにある id）。必須
     data-user-key     … ログインした人を読む localStorage のキー。中身が JSON なら 名前（name / displayName）を
                         お名前の欄にはじめから入れ、アカウント（email / id）を名前のうしろに付けて送る

   お名前はどのアプリでも必ず書いてもらう（「名前（アカウント）」の形で届く）。内容が分かりにくいとき、
   田中さんが本人に聞けるようにするため。共用の端末があるので、書いた名前はおぼえない（毎回書く）。
     data-mount        … ボタンを置く入れ物（CSS の書き方。例: ".bar"）。無ければ細い帯を出す
     data-before       … 入れ物の中で、このボタンの前に置く（例: "#print"）。無ければ入れ物の最後
     data-button-class … ボタンに付ける class（そのアプリのボタンと同じ見た目にする。例: "tb"）
     data-skip-params  … この URL の印があるときは出さない（例: "render"。画像づくり用の画面など）
     data-watch        … "1" にすると、画面が作りなおされてボタンが消えても置きなおす（Next.js などのアプリ用）。
                         置き場所が無い画面では何も出さない（細い帯も出さない）
     data-quiet        … "1" にすると、置き場所が無いときに細い帯を出さない
     data-endpoint     … 受け口の URL を変えたいときだけ（ふだんは書かない）

   画面の URL は「?」より後ろ（合言葉などが入ることがある）を送りません。
   個人情報を扱うアプリでは、このファイルを読みこまず、中身を写して使います（tools/utsusu.js）。

   このファイルは公開されます。秘密・お名前は書かないこと。
   ============================================================ */
(function () {
  'use strict';

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbySpJXH6nNO7MdZ6b79kLCfbTgOZGBuj_uo0tPZ4lfaf_VkDElbmoIKMzc09KsS-Ywn/exec';
  var MAX_LEN = 2000;

  var me = document.currentScript;
  if (!me || !me.dataset || !me.dataset.app) return;
  if (window.__youbouMado) return; // 2回読みこまれても1つだけ
  window.__youbouMado = true;

  var cfg = {
    app: me.dataset.app,
    userKey: me.dataset.userKey || '',
    mount: me.dataset.mount || '',
    before: me.dataset.before || '',
    btnClass: me.dataset.buttonClass || '',
    skip: (me.dataset.skipParams || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
    watch: me.dataset.watch === '1',
    quiet: me.dataset.quiet === '1' || me.dataset.watch === '1',
    endpoint: me.dataset.endpoint || ENDPOINT
  };

  try {
    var q = new URLSearchParams(location.search);
    for (var i = 0; i < cfg.skip.length; i++) if (q.has(cfg.skip[i])) return;
  } catch (e) { /* 読めなくても帯は出す */ }

  // ログインした人（data-user-key の localStorage から）。name＝名前、account＝連絡のつくアカウント（メールなど）
  function loginUser() {
    var u = { name: '', account: '' };
    if (!cfg.userKey) return u;
    try {
      var raw = window.localStorage.getItem(cfg.userKey);
      if (!raw) return u;
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          u.name = String(o.name || o.displayName || '').trim();
          u.account = String(o.email || o.id || '').trim();
          if (u.name === u.account) u.name = '';
        } else u.name = String(o).trim();
      } catch (e) { u.name = String(raw).trim(); }
    } catch (e) { /* 読めなくても、名前は手で書ける */ }
    return u;
  }

  var CSS = [
    '#ym-band{flex:none;display:flex;align-items:center;justify-content:center;gap:.4em;width:100%;box-sizing:border-box;',
    'min-height:26px;padding:3px 10px;margin:0;border:0;border-bottom:1px solid #f0d98a;background:#fff8dc;color:#6b5200;',
    'font:600 13px/1.3 system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI",sans-serif;cursor:pointer;text-align:center;}',
    '#ym-band:hover{background:#fff1b8;}',
    '#ym-shade{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;}',
    '#ym-box{background:#fff;color:#222;width:100%;max-width:480px;border-radius:14px;padding:16px;box-sizing:border-box;box-shadow:0 10px 30px rgba(0,0,0,.25);',
    'font:15px/1.6 system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI",sans-serif;-webkit-user-select:text;user-select:text;}',
    '#ym-box h2{font-size:17px;line-height:1.5;margin:0 0 6px;padding:0;border:0;background:none;color:#222;text-align:left;}',
    '#ym-box p{margin:0 0 8px;padding:0;background:none;text-align:left;color:#555;font-size:13px;}',
    '#ym-box textarea{width:100%;box-sizing:border-box;min-height:120px;font:16px/1.5 inherit;padding:8px;border:1px solid #bbb;border-radius:8px;resize:vertical;-webkit-user-select:text;user-select:text;}',
    '#ym-box label.ym-nm{display:block;margin:10px 0 0;font-size:13px;font-weight:600;color:#333;text-align:left;}',
    '#ym-box input.ym-name{display:block;width:100%;box-sizing:border-box;margin-top:4px;font:16px/1.5 inherit;padding:8px;border:1px solid #bbb;border-radius:8px;background:#fff;color:#222;-webkit-user-select:text;user-select:text;}',
    '#ym-box .ym-acts{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;}',
    '#ym-box button{font:600 15px inherit;padding:8px 16px;border-radius:8px;border:1px solid #bbb;background:#fff;cursor:pointer;}',
    '#ym-box button.ym-go{background:#3fa34d;border-color:#3fa34d;color:#fff;}',
    '#ym-box button:disabled{opacity:.5;cursor:default;}',
    '#ym-box .ym-msg{min-height:1.4em;font-size:14px;margin-top:6px;}',
    '#ym-box .ym-msg.err{color:#c0392b;}',
    '#ym-box .ym-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;}',
    ':where(#ym-btn){display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;}',
    ':where(.ym-own){margin:0 0 0 8px;}',
    '#ym-btn svg{width:18px;height:18px;fill:currentColor;flex:none;}',
    '#ym-btn.ym-own{display:inline-flex;align-items:center;gap:5px;font:600 14px system-ui,sans-serif;padding:6px 12px;border-radius:9px;border:1px solid #ccc;background:#fff;cursor:pointer;}',
    '@media print{#ym-band,#ym-btn,#ym-shade{display:none!important;}}'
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
    // お名前（必ず書く）。内容が分かりにくいとき、田中さんが本人に聞けるようにするため
    var who = loginUser();
    var nmLab = el('label', { 'class': 'ym-nm', 'for': 'ym-name' }, 'あなたのお名前（かならず書いてください）');
    var nm = el('input', { id: 'ym-name', 'class': 'ym-name', type: 'text', maxlength: '40', autocomplete: 'name', placeholder: '例：山田' });
    nm.value = who.name.slice(0, 40); // 共用の端末で前の人の名前が残らないよう、書いた名前はおぼえない
    nmLab.appendChild(nm);
    var hp = el('input', { 'class': 'ym-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    var msg = el('div', { 'class': 'ym-msg', 'aria-live': 'polite' });
    var acts = el('div', { 'class': 'ym-acts' });
    var cancel = el('button', { type: 'button' }, 'やめる');
    var send = el('button', { type: 'button', 'class': 'ym-go' }, '送信');
    acts.appendChild(cancel); acts.appendChild(send);
    box.appendChild(ta); box.appendChild(nmLab); box.appendChild(hp); box.appendChild(msg); box.appendChild(acts);
    shade.appendChild(box);
    document.body.appendChild(shade);
    setTimeout(function () { ta.focus(); }, 50);

    function close() { if (shade.parentNode) shade.parentNode.removeChild(shade); }
    cancel.addEventListener('click', close);
    shade.addEventListener('click', function (ev) { if (ev.target === shade && !send.disabled) close(); });

    send.addEventListener('click', function () {
      var text = ta.value.trim();
      if (!text) { msg.className = 'ym-msg err'; msg.textContent = '要望を書いてから「送信」を押してください。'; return; }
      var namae = nm.value.replace(/\s+/g, ' ').trim();
      if (!namae) { msg.className = 'ym-msg err'; msg.textContent = 'お名前を書いてから「送信」を押してください。'; nm.focus(); return; }
      nm.readOnly = true;
      send.disabled = true; cancel.disabled = true; ta.readOnly = true;
      msg.className = 'ym-msg'; msg.textContent = '送っています…';
      var payload = {
        action: 'youbou',
        app: cfg.app,
        url: String(location.origin + location.pathname).slice(0, 500), // 「?」より後ろは送らない（合言葉が入るアプリがある）
        text: text.slice(0, MAX_LEN),
        name: (who.account && who.account !== namae ? namae + '（' + who.account + '）' : namae).slice(0, 100),
        hp: hp.value
      };
      fetch(cfg.endpoint, {
        method: 'POST',
        referrerPolicy: 'no-referrer',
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
        send.disabled = false; cancel.disabled = false; ta.readOnly = false; nm.readOnly = false;
        msg.className = 'ym-msg err';
        msg.textContent = '送れませんでした。時間をおいて、もう一度「送信」を押してください。（' + (e && e.message ? e.message : e) + '）';
      });
    });
  }

  var BULB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21h6v-1H9v1zm3-19a7 7 0 00-4 12.7V17a1 1 0 001 1h6a1 1 0 001-1v-2.3A7 7 0 0012 2zm2.9 11.6l-.9.6V16h-4v-1.8l-.9-.6A5 5 0 1114.9 13.6z"/></svg>';

  /** アプリの帯の中にボタンを置く。置けたら true */
  function mountButton() {
    if (!cfg.mount) return false;
    var box = document.querySelector(cfg.mount);
    if (!box) return false;
    var btn = el('button', { id: 'ym-btn', type: 'button', 'class': cfg.btnClass || 'ym-own', title: 'このアプリへの要望を送る', 'aria-label': 'このアプリへの要望を送る' });
    btn.innerHTML = BULB + '<span>要望</span>';
    btn.addEventListener('click', openBox);
    var ref = cfg.before ? box.querySelector(cfg.before) : null;
    if (ref && ref.parentNode) ref.parentNode.insertBefore(btn, ref);
    else box.appendChild(btn);
    return true;
  }

  function mount() {
    if (document.getElementById('ym-band') || document.getElementById('ym-btn')) return;
    if (!document.getElementById('ym-style')) {
      var style = el('style', { id: 'ym-style' }); style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (mountButton() || cfg.quiet) return;
    var band = el('button', { id: 'ym-band', type: 'button' }, '💡 このアプリ、もっとこうしてほしい');
    band.addEventListener('click', openBox);
    document.body.insertBefore(band, document.body.firstChild);
  }

  function start() {
    mount();
    if (cfg.watch) setInterval(mount, 1000);
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
