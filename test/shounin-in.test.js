// 承認の印の試し。GAS の部品をまねて、Code.js をそのまま動かす
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const code=fs.readFileSync(process.argv[2],'utf8');
const WORKER='worker-key-for-test';
const props={SHEET_ID:'x',ADMIN_KEY:'admin',NEXT_ID:'10'};
let COLS; const sent=[];
function mkSheet(rows){return{
  getLastRow:()=>rows.length,getMaxColumns:()=>Math.max(...rows.map(r=>r.length)),
  insertColumnsAfter(){},
  getDataRange:()=>({getValues:()=>rows.map(r=>{const o=r.slice();while(o.length<rows[0].length)o.push('');return o;})}),
  getRange(r,c,nr,nc){return{getValues:()=>[Array.from({length:nc},(_,j)=>rows[r-1][c-1+j]??'')],
    setValue(v){while(rows[r-1].length<c)rows[r-1].push('');rows[r-1][c-1]=v;return this;},setFontWeight(){return this;}};},
  appendRow(r){rows.push(r);}
};}
const y=[], a=[['id','名前','説明','リポジトリ','有効'],['sougei','送迎表','','r','はい']];
const sheets={'要望':mkSheet(y),'アプリ':mkSheet(a)};
const bytes=b=>Array.from(b).map(x=>x>127?x-256:x);
const ctx={console,JSON,Date,Math,String,Number,Object,Array,Error,RegExp,
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v},getProperties:()=>props})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  CacheService:{getScriptCache:()=>({get:()=>null,put(){}})},
  ScriptApp:{getProjectTriggers:()=>[],newTrigger:()=>({timeBased:()=>({after:()=>({create(){}})})})},
  SpreadsheetApp:{openById:()=>({getSheetByName:n=>sheets[n]})},
  Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},
    computeDigest:(a,s)=>bytes(crypto.createHash('sha256').update(s,'utf8').digest()),
    newBlob:s=>({getBytes:()=>bytes(Buffer.from(s,'utf8'))}),
    computeHmacSha256Signature:(m,k)=>bytes(crypto.createHmac('sha256',Buffer.from(k.map(x=>x&255))).update(Buffer.from(m.map(x=>x&255))).digest()),
    getUuid:()=>crypto.randomUUID(),formatDate:(d)=>d.toISOString()},
};
vm.createContext(ctx);
vm.runInContext(code.replace(/var WORKER_KEY_SHA256 = '[0-9a-f]+';/,"var WORKER_KEY_SHA256 = '"+crypto.createHash('sha256').update(WORKER).digest('hex')+"';"),ctx);
vm.runInContext("shiraseru_=function(t){__sent.push(t);return true;}; yoyaku_teian_=function(){};",ctx); ctx.__sent=sent;
COLS=vm.runInContext('COLS',ctx);
y.push(COLS.slice(0,COLS.length-1)); // 古い表：印の列がまだ無い
const row=(n,st,an)=>{const r=COLS.map(()=>'');r[0]=n;r[2]='sougei';r[4]='本文';r[6]=st;r[7]='要約'+n;r[8]=an;y.push(r);};
row(1,'承認待ち','案A'); row(2,'承認待ち','案B'); row(3,'承認待ち','案C');
const run=s=>vm.runInContext(s,ctx);
const st=n=>y.find(r=>r[0]===n)[6], cell=(n,c)=>y.find(r=>r[0]===n)[COLS.indexOf(c)];
const ichi=()=>run(`workerIchiran_({key:'${WORKER}'})`);
let t=0; const ok=(name,f)=>{f();t++;console.log('◯ '+name);};

ok('見出しに「承認の印」が足される',()=>{run("shounin_ichiran('admin')");assert.equal(y[0][COLS.length-1],'承認の印');});
ok('承認ページで承認 → 印が付き、直す係の一覧に出る',()=>{
  assert.equal(run("shounin_kimeru('admin',1,'承認','')"),'承認');
  assert.match(cell(1,'承認の印'),/^v1\.\d+\.[0-9a-f]{64}$/);
  const o=ichi(); assert.deepEqual(o.items.map(x=>x['番号']),[1]); assert.deepEqual(Array.from(o.modoshita),[]);
  assert.ok(!('承認の印' in o.items[0]));});
ok('裏口：表を直接「承認」に書き換え → 一覧に出ず、承認待ちへ戻り、知らせが1通',()=>{
  y.find(r=>r[0]===2)[6]='承認';
  const o=ichi(); assert.deepEqual(o.items.map(x=>x['番号']),[1]); assert.deepEqual(Array.from(o.modoshita),[2]);
  assert.equal(st(2),'承認待ち'); assert.equal(sent.length,1); assert.match(sent[0],/#2.*承認ページを通っていない/s);
  ichi(); assert.equal(sent.length,1);});
ok('裏口：ほかの行の印を写しても通らない',()=>{
  const r=y.find(r=>r[0]===3); r[6]='承認'; r[COLS.length-1]=cell(1,'承認の印');
  const o=ichi(); assert.deepEqual(Array.from(o.modoshita),[3]); assert.equal(st(3),'承認待ち');});
ok('裏口：印の無い行へ結果を書こうとしても断る',()=>{
  y.find(r=>r[0]===3)[6]='作業中';
  assert.throws(()=>run(`workerKekka_({key:'${WORKER}',bangou:3,joutai:'直した',kekka:'x'})`),/承認ページを通っていません/);
  assert.equal(st(3),'承認待ち');});
ok('承認のあとで案を書き換えられたら進まない',()=>{
  run("shounin_kimeru('admin',2,'承認','')"); y.find(r=>r[0]===2)[8]='すりかえた案';
  const o=ichi(); assert.deepEqual(Array.from(o.modoshita),[2]);});
ok('本物の承認：作業中 → 直した。印は消え、状態を戻しても二度は進まない',()=>{
  run(`workerKekka_({key:'${WORKER}',bangou:1,joutai:'作業中'})`); assert.equal(st(1),'作業中');
  assert.deepEqual(ichi().items.map(x=>x['番号']),[1]);
  const n=sent.length; run(`workerKekka_({key:'${WORKER}',bangou:1,joutai:'直した',kekka:'やった'})`);
  assert.equal(st(1),'直した'); assert.equal(cell(1,'承認の印'),''); assert.equal(sent.length,n+1);
  y.find(r=>r[0]===1)[6]='承認'; assert.deepEqual(Array.from(ichi().modoshita),[1]);});
ok('確認を出すと印は消える（答えの承認が要る）',()=>{
  y.find(r=>r[0]===3)[8]='案C'; run("shounin_kimeru('admin',3,'承認','')");
  run(`workerKekka_({key:'${WORKER}',bangou:3,joutai:'確認',kekka:'これでいい？'})`);
  assert.equal(st(3),'承認待ち'); assert.equal(cell(3,'承認の印'),'');});
ok('見送り・保留・注文つき承認では印が付かない',()=>{
  run("shounin_kimeru('admin',3,'承認','')"); assert.ok(cell(3,'承認の印'));
  assert.equal(run("shounin_kimeru('admin',3,'承認','色は変えないで')"),'作りなおし'); assert.equal(cell(3,'承認の印'),'');
  y.find(r=>r[0]===3)[6]='承認待ち'; run("shounin_kimeru('admin',3,'保留','')"); assert.equal(cell(3,'承認の印'),'');});
ok('承認ページの一覧は印の中身を出さず、あり・なしだけ出す',()=>{
  run("shounin_kimeru('admin',3,'承認','')");
  const l=JSON.parse(run("JSON.stringify(shounin_ichiran('admin'))"));
  assert.ok(l.every(x=>!('承認の印' in x))); assert.equal(l.find(x=>x['番号']==='3')['印'],'あり'); assert.equal(l.find(x=>x['番号']==='1')['印'],'なし');});
ok('合言葉なしでは承認できない',()=>{assert.throws(()=>run("shounin_kimeru('bad',2,'承認','')"),/開けません/);});
console.log(t+' 件 すべて通りました');
