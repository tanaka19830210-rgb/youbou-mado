// Claude Code が受け口と話すための鍵を作る（1回だけ）。
// 鍵そのものは C:\Users\hitoi\.youbou-mado\worker-key.txt にだけ置き、画面には「指紋（SHA-256）」だけ出す。
// 指紋は gas/Code.js の WORKER_KEY_SHA256 に書く（指紋から鍵は戻せない）。
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const dir = path.join(os.homedir(), '.youbou-mado');
const file = path.join(dir, 'worker-key.txt');
if (fs.existsSync(file)) {
  console.log('もうあります。作りなおしません:', file);
} else {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  console.log('作りました:', file);
}
const key = fs.readFileSync(file, 'utf8').trim();
console.log('指紋（SHA-256）:', crypto.createHash('sha256').update(key, 'utf8').digest('hex'));
