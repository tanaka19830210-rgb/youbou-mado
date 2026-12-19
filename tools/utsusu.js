/* mado.js の中身を、外の部品を読みこまないアプリ（個人情報・合言葉のあるアプリ）へ写す。

   node tools/utsusu.js js  <書き出し先>   … 先頭の説明を省いた .js（Vercel などの public/ に置く）
   node tools/utsusu.js gas <書き出し先>   … GAS 用。youbouTag_({app:..., mount:...}) が <script> を丸ごと返す

   写した先は手で直さない。mado.js を直したら、もう一度これで写す。 */
'use strict';
const fs = require('fs');
const path = require('path');

const [kata, saki] = process.argv.slice(2);
if (!kata || !saki) { console.error('使い方: node tools/utsusu.js <js|gas> <書き出し先>'); process.exit(1); }

const src = fs.readFileSync(path.join(__dirname, '..', 'mado.js'), 'utf8').replace(/\r\n/g, '\n');
const code = src.slice(src.indexOf('(function () {')).trim() + '\n';
if (/<\/script|<!--|<\?/i.test(code)) throw new Error('そのまま埋めこめない文字（</script・<!--・<?）が入っています');
const HEAD = '要望の窓（youbou-mado の mado.js の写し）。手で直さず、youbou-mado の tools/utsusu.js で写しなおす。';

let out;
if (kata === 'js') {
  out = '/* ' + HEAD + ' */\n' + code;
} else if (kata === 'gas') {
  out = [
    '/* ' + HEAD,
    '   外の部品は読みこまない。押して「送信」したときだけ、書いた文と画面の場所（? より後ろは除く）を受け口へ送る。 */',
    '',
    '/** 「要望」ボタンの <script>。o.app は受け口に登録したアプリの id。o.mount / before / buttonClass / quiet は mado.js の data-… と同じ */',
    'function youbouTag_(o) {',
    "  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/\"/g, '&quot;').replace(/</g, '&lt;'); };",
    "  var a = ' data-app=\"' + esc(o.app) + '\"';",
    "  if (o.mount) a += ' data-mount=\"' + esc(o.mount) + '\"';",
    "  if (o.before) a += ' data-before=\"' + esc(o.before) + '\"';",
    "  if (o.buttonClass) a += ' data-button-class=\"' + esc(o.buttonClass) + '\"';",
    "  if (o.quiet) a += ' data-quiet=\"1\"';",
    "  return '<script' + a + '>' + YOUBOU_MADO_JS_ + '</' + 'script>';",
    '}',
    '',
    'var YOUBOU_MADO_JS_ = [',
    code.split('\n').map((l) => '  ' + JSON.stringify(l)).join(',\n'),
    "].join('\\n');",
    ''
  ].join('\n');
} else { console.error('種類は js か gas'); process.exit(1); }
fs.writeFileSync(saki, out);
console.log('書き出しました: ' + saki);
