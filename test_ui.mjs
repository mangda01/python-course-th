// ลองใช้เว็บแบบผู้เรียนใน Chrome จริง: node test_ui.mjs [ที่อยู่เว็บ]  ไม่ใส่ที่อยู่จะเปิดไฟล์ในโฟลเดอร์นี้
// ถ้า Chrome อยู่ที่อื่น ตั้งตัวแปร CHROME เป็นที่อยู่ของโปรแกรม
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const ROOT = fileURLToPath(new URL(".", import.meta.url));
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".html": "text/html" };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function usage({ ev, until, go, ok, sleep, width }) {
  const btn = (text, scope = "document") => `[...${scope}.querySelectorAll('button')].find(b=>b.textContent===${JSON.stringify(text)})`;
  const wide = `document.documentElement.scrollWidth<=${width} && document.querySelector("#top").lastChild.getBoundingClientRect().right<=${width}`;
  // --- ผู้มาใหม่
  await go("");
  ok("ผู้มาใหม่เห็น 3 ทางเลือก", await ev("document.querySelectorAll('.pick').length===3"));
  ok("หน้าแรกไม่ล้นจอ", await ev(wide));
  ok("แผนที่มีถนน", await until("document.querySelectorAll('.road path').length===3"));
  ok("streak", await ev(`(()=>{const d=(...a)=>Object.fromEntries(a.map(x=>[x,['a']]));return JSON.stringify([streak({},10),streak(d(10),10),streak(d(9),10),streak(d(8),10),streak(d(7),10),streak(d(10,8,6),10),streak(d(10,7,6),10),streak({10:[]},10)])})()`) === "[0,1,1,1,0,3,1,0]");
  await ev("document.querySelectorAll('.pick')[0].click()"); await until("location.hash==='#html/1' && document.querySelector('.tag')");
  ok("เลือกทำเว็บไป HTML", true);
  await go("#"); ok("จำเส้นทางเว็บ", await ev("document.querySelector('.tabs [aria-pressed=true]').textContent==='ทำเว็บ' && document.querySelectorAll('.map li').length===11"));
  ok("เรียนต่อชี้ HTML บท 1", await ev("document.querySelector('.hero .btn.main').getAttribute('href')==='#html/1'"));
 
  await ev("document.querySelectorAll('.tabs button')[0].click()"); await until("document.querySelector('.tabs [aria-pressed=true]')?.textContent.startsWith('ข้อมูล')"); ok("สลับเส้นทาง", true);
  // --- โหมดมืด
  const bg = "getComputedStyle(document.body).backgroundColor", b1 = await ev(bg);
  await ev("document.querySelector('#top button').click()"); ok("สลับโหมดมืด", await ev(bg) !== b1);
  await go("#work/1"); ok("จำโหมดมืด", await ev(bg) !== b1); await ev("document.querySelector('#top button').click()"); ok("สลับกลับ", await ev(bg) === b1);
  // --- ทำโจทย์ Python: ผิด 3 ครั้งแล้วผ่าน
  await go("#2"); ok("ลิงก์แบบเก่า #2", await ev("document.querySelector('h2').textContent.startsWith('บทที่ 2')"));
  await until("ENGINES.python.loaded()", 60000);
  const set = (t, field) => `(()=>{const c=document.querySelector('#task${t} .code textarea');c.value=lessons[chapter].tasks[${t}].${field};c.oninput()})()`;
  const check = async t => { await ev(btn("ตรวจคำตอบ", `document.querySelector('#task${t}')`) + ".click()"); await until(`!${btn("ตรวจคำตอบ", `document.querySelector('#task${t}')`)}.disabled`); };
  await ev(set(0, "start"));
  for (let i = 0; i < 3; i++) await check(0);
  ok("ผิด 3 ครั้งแนะให้เปิดคำใบ้", await ev("document.querySelector('#task0 .comfort').textContent.includes('คำใบ้')"));
  await ev("document.querySelector('#task0').scrollIntoView();scrollBy(0,-70)");
  await ev(set(0, "solution")); await check(0);
  await until("[...document.querySelectorAll('.cheer')].some(c=>c.textContent.includes('ไม่ยอมแพ้'))"); ok("ได้เหรียญไม่ยอมแพ้", true);
 
  for (const t of [1, 2]) { await ev(set(t, "solution")); await check(t); }
  ok("ข้อความเด้งไม่เกิน 2 ใบ", await ev("document.querySelectorAll('.cheer').length<=2"));
  ok("โจทย์มีเครื่องหมายผ่าน", await ev("[0,1,2].every(t=>document.querySelector('#task'+t+' h3').textContent.endsWith('✓'))"));
  await ev("document.querySelectorAll('form fieldset').forEach((f,q)=>{[...f.querySelectorAll('input')].find(i=>i.value===lessons[chapter].quiz[q][1]).checked=true});document.querySelector('form').requestSubmit()");
  await until("[...document.querySelectorAll('.cheer a')].some(a=>a.getAttribute('href')==='#python/3')"); ok("จบบทแล้วมีทางไปบทถัดไป", true);
  ok("จดวันนี้ 4 อย่าง", await ev("habit().days[today()].length===4 && document.querySelector('.chip').textContent==='เรียนมา 1 วัน'"));
 
  // --- ดูทีละบรรทัด
  await go("#python/11"); await until("ENGINES.python.loaded()", 60000);
  const ed = "[...document.querySelectorAll('.ed')].find(e=>e.querySelector('button.main')?.textContent==='ดูทีละบรรทัด')";
  await ev(`${btn("ดูทีละบรรทัด", ed)}.click()`); await until("document.querySelector('.steps .now')");
  await ev("for(let i=0;i<2;i++)" + btn("ถัดไป →") + ".click()"); await sleep(500);
  ok("เห็นกล่องในฟังก์ชัน", await ev("[...document.querySelectorAll('.stage h4')].some(h=>h.textContent==='ในฟังก์ชัน area')"));
  await ev(`${ed}.scrollIntoView();scrollBy(0,-70)`); ok("บทเรียนไม่ล้นจอ", await ev(wide));
  await ev("(()=>{const s=document.querySelector('.steps input');s.value=s.max;s.oninput()})()");
  ok("ขั้นสุดท้ายเห็นผลครบ", await ev("document.querySelector('.screen').textContent.trim()==='20\\n7' && " + btn("ถัดไป →") + ".disabled"));
  await ev(btn("เล่นอัตโนมัติ") + ".click()"); await sleep(1900); ok("เล่นอัตโนมัติเดินเอง", await ev("+document.querySelector('.steps input').value>=1 && !!" + btn("หยุด")));
  await ev(`(()=>{const c=${ed}.querySelector('.code textarea');c.value+='\\nprint(zzz)';c.oninput()})()`); ok("แก้โค้ดแล้วภาพเก่าหาย", await ev("!document.querySelector('.steps')"));
  await ev(`${btn("ดูทีละบรรทัด", ed)}.click()`); await until("document.querySelector('.steps .now') && !document.querySelector('.doc').hidden || [...document.querySelectorAll('.doc')].some(d=>!d.hidden)"); ok("โค้ดพังเห็นทั้งขั้นและตัวช่วย", await ev("!!document.querySelector('.steps') && [...document.querySelectorAll('.doc')].some(d=>!d.hidden&&d.textContent.includes('zzz'))"));
  // --- เขียนโค้ดเอง
  await go("#code"); await ev(btn("Python") + ".click()"); await until("document.querySelector('input.name')");
  await until("ENGINES.python.loaded()", 60000);
  await ev("(()=>{const c=document.querySelector('.code textarea');c.value='x = 5\\nprintt(x)';c.oninput()})()"); await ev(btn("▶ รัน") + ".click()");
  await until(btn("แก้ให้แล้วรันใหม่")); await ev(btn("แก้ให้แล้วรันใหม่") + ".click()"); await until("document.querySelector('.out').textContent.trim()==='5'"); ok("ตัวช่วยแก้แล้วรันผ่าน", true);
  ok("เขียนเองนับเป็นวันเรียน", await ev("habit().days[today()].some(k=>k.startsWith('code/'))"));
  // --- โปรเจกต์ SQL ทบทวน
  await go("#projects/1"); ok("โปรเจกต์ขั้น 2 ยังล็อก", await ev("document.querySelector('#task1').textContent.includes('ข้ามมาทำขั้นนี้')"));
  await until("ENGINES.python.loaded()", 60000); await ev(set(0, "solution")); await check(0); ok("ผ่านขั้น 1 แล้วขั้น 2 เปิด", await until("!!document.querySelector('#task1 .code textarea')"));
  await go("#sql/1"); ok("SQL มีตารางอ้างอิง ไม่มีปุ่มทีละบรรทัด", await ev("!!document.querySelector('main details') && !" + btn("ดูทีละบรรทัด")));
  await ev("(()=>{const r=reviewStore();for(const k in r)r[k][0]=today();localStorage.setItem('review',JSON.stringify(r))})()");
  await go("#review"); await until("document.querySelector('form')");
  await ev("document.querySelectorAll('form fieldset').forEach(f=>f.querySelector('input').checked=true);document.querySelector('form').requestSubmit()"); ok("ทบทวนนับเป็นวันเรียน", await ev("habit().days[today()].some(k=>k.startsWith('review/'))"));
  await go("#"); await until("document.querySelector('.badges')"); ok("หน้าแรกชี้ไปที่ทำล่าสุด", await ev("document.querySelector('.hero .btn.main').getAttribute('href')==='#projects/1'"));
  ok("เหรียญขึ้น", await ev("document.querySelectorAll('.badges .won').length>=4"));
  ok("แมวหายเองหลังพูดจบ", await ev("document.querySelectorAll('.cheer').length===0"));
  // --- ความต่างสีของทุกวิชา สองโหมด
  const low = await ev(`(()=>{const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=c=>{cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data]},L=c=>{const [r,g,b]=rgb(c).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b},R=(a,b)=>{const [x,y]=[L(a),L(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
    const bad=[];for(const mode of ['light','dark'])for(const id of ['',...Object.keys(COURSES)]){const e=document.createElement('div');e.dataset.c=id;e.style.cssText='color-scheme:'+mode;document.body.append(e);const v=n=>{e.style.color='var(--'+n+')';return getComputedStyle(e).color};const c=Object.fromEntries(['accent','on-accent','bg','card','tint','soft','ink','ok','bad'].map(n=>[n,v(n)]));
    for(const [a,b] of [['accent','bg'],['accent','card'],['accent','tint'],['on-accent','accent'],['soft','bg'],['soft','card'],['soft','tint'],['ok','card'],['ok','tint'],['bad','card'],['bad','tint']]){const r=R(c[a],c[b]);if(r<4.5)bad.push([mode,id,a,b,r.toFixed(2)].join(' '))}e.remove()}return bad.join('; ')})()`);
  ok("ความต่างสี " + low, !low);
}

// บั๊กที่เคยเจอ ส่วนใหญ่เกิดตอนผู้เรียนกดเร็วกว่าที่เว็บทำเสร็จ
async function races({ ev, until, go, ok, sleep }) {
  const btn = (card, text) => `[...document.querySelectorAll('${card} button')].find(b=>b.textContent==='${text}')`;
  const fill = (card, code) => ev(`(()=>{const c=document.querySelector('${card} .code textarea');c.value=${code};c.oninput()})()`);
  const click = (card, text) => ev(btn(card, text) + ".click()");
  const open = async hash => { await ev(`location.hash='${hash}'`); await until(`location.hash==='${hash}' && document.querySelector('#main h2')`); await sleep(300); };
  const fetchAs = rule => ev(`(()=>{window.realFetch??=fetch;window.fetch=(u,...a)=>(${rule})(String(u),()=>realFetch(u,...a))})()`);

  await go("#python/2");
  await fetchAs("(u,go)=>u==='js.json'?new Promise(r=>setTimeout(r,1500)).then(go):go()");
  await ev("location.hash='#js/1'"); await sleep(200); await ev("location.hash='#sql/1'"); await sleep(3000);
  ok("เน็ตช้า เปลี่ยนใจแล้วได้หน้าที่กดล่าสุด", await ev("course==='sql' && document.title.startsWith('SQL')"));

  await open("#python/2"); await fill("#task0", "lessons[1].tasks[0].solution"); await click("#task0", "ตรวจคำตอบ");
  await open("#js/2"); await until("progressOf('python').done['1.0'] || Object.keys(progressOf('js').done).length", 60000); await sleep(300);
  ok("ย้ายวิชาก่อนผลออก ผลลงวิชาเดิม", await ev("progressOf('python').done['1.0'] && !Object.keys(progressOf('js').done).length && JSON.stringify(Object.values(habit().days))==='[[\"python/2/1\"]]'"));

  await open("#projects/1"); await fill("#task0", "lessons[0].tasks[0].solution"); await click("#task0", "ตรวจคำตอบ"); await ev("location.hash='#projects/2'"); await until("chapter===1");
  const second = "document.querySelector('#task1 h3').textContent", before = await ev(second);
  await until("progressOf('projects').done['0.0']", 60000); await sleep(300);
  ok("ย้ายโปรเจกต์ก่อนผลออก หน้าใหม่ไม่ถูกแทนที่", await ev(second) === before && await ev("progressOf('projects').code['0.1']===lessons[0].tasks[0].solution"));

  await ev("localStorage.removeItem('projects-course')"); await open("#projects/1");
  await fill("#task0", "lessons[0].tasks[0].solution"); await click("#task0", "ตรวจคำตอบ"); await fill("#task0", "'พังแล้ว('"); await until("progressOf('projects').done['0.0']", 60000);
  ok("แก้โค้ดระหว่างรอตรวจ ขั้นต่อไปได้โค้ดที่ผ่านจริง", await ev("progressOf('projects').code['0.1']===lessons[0].tasks[0].solution"));

  await open("#python/2"); await fill("#task1", "'a = 1\\nb = 2\\nprint(a+b)'"); 
  // กดแล้วแก้ในคำสั่งเดียว ถ้าแยกกัน Python อาจตอบก่อน แล้วภาพถูกล้างตามปกติเมื่อโค้ดเปลี่ยน
  await ev(btn("#task1", "ดูทีละบรรทัด") + ".click();(()=>{const c=document.querySelector('#task1 .code textarea');c.value='x = 9';c.oninput()})()"); await until("document.querySelector('#task1 .lines .now')", 60000);
  ok("แก้โค้ดระหว่างรอ ภาพยังตรงกับโค้ดที่กดดู", await ev("document.querySelectorAll('#task1 .lines li').length===3"));

  await ev("(()=>{const p=progressOf('python');p.done['0.0']=true;p.quiz[0]=1;localStorage.setItem('python-course',JSON.stringify(p))})()"); await fill("#task0", "'print(1)'");
  ok("อีกแท็บทำผ่านแล้ว แท็บนี้พิมพ์ต่อ ไม่ทับกัน", await ev("(p=>p.done['0.0'] && p.quiz[0]===1 && p.code['1.0']==='print(1)')(progressOf('python'))"));

  await open("#code"); await click("", "SQL"); await until("document.querySelector('input.name')");
  await ev("(()=>{const p=progressOf('code');p.works.push({id:'99',lang:'js',name:'จากอีกแท็บ'});localStorage.setItem('code-course',JSON.stringify(p));const n=document.querySelector('input.name');n.value='ชื่อใหม่';n.oninput()})()");
  ok("เปลี่ยนชื่องาน ไม่ลบงานจากอีกแท็บ", await ev("progressOf('code').works.map(w=>w.name).join()==='ชื่อใหม่,จากอีกแท็บ'"));
  await ev("window.confirm=()=>true"); await click("", "ลบงานนี้");
  ok("ลบงาน เหลืองานจากอีกแท็บ", await until("location.hash==='#code'") && await ev("progressOf('code').works.map(w=>w.name).join()==='จากอีกแท็บ'"));

  await open("#react/1"); await fetchAs("(u,go)=>u==='react.js'?Promise.reject(new TypeError('Failed to fetch')):go()"); await click("#task0", "▶ รัน");
  ok("เน็ตหลุด ปุ่มกลับมากดได้และบอกเหตุผล", await until(`!${btn("#task0", "▶ รัน")}.disabled && document.querySelector('#task0 .out').textContent.includes('โหลด')`, 30000).catch(() => false));
  await fetchAs("(u,go)=>go()"); await fill("#task0", "lessons[0].tasks[0].solution"); await click("#task0", "▶ รัน");
  ok("เน็ตกลับมา กดใหม่แล้วใช้ได้", await until("!!document.querySelector('#task0 iframe')", 30000).catch(() => false));

  ok("ตอบถูกซ้ำวันเดียวกัน ไม่เลื่อนวันทบทวน", await ev(`(()=>{localStorage.removeItem('review');for(let i=0;i<4;i++)remember('x',true);const a=reviewStore().x.join();
    const s=reviewStore();s.x[0]=today();localStorage.setItem('review',JSON.stringify(s));remember('x',true);const b=reviewStore().x;remember('x',false);const c=reviewStore().x;
    return a===(today()+1)+',0' && b.join()===(today()+3)+',1' && c.join()===(today()+1)+',0'})()`));
}

// รันทุกเฉลยและตัวอย่างใน test.html
const suite = groups => async ({ send, until, ev, ok, base }) => {
  await send("Page.navigate", { url: `${base}test.html?${groups}` });
  await until("typeof T !== 'undefined' && T.finished", 120000);
  const [done, bad, again] = JSON.parse(await ev("JSON.stringify([T.done, T.bad, T.again])"));
  if (again.length) console.log(`  ผ่านเมื่อตรวจซ้ำทีละข้อ: ${again.join(", ")}`);
  console.log(`  ${groups}: ตรวจ ${done} รายการ`);
  ok("มีรายการให้ตรวจ", done > 0);
  for (const text of bad) ok(text, false);
};

// โหลดตัวรันทุกภาษาครั้งเดียว แล้วให้ทุกหน้าต่างใช้สำเนา ไม่อย่างนั้นโหลดพร้อมกันหลายชุดจนเน็ตหลุดได้
async function warm({ go, until, ok }) {
  await go("");
  for (const [hash, id] of [["#python/2", "python"], ["#ts/1", "ts"], ["#sql/1", "sql"]]) { await go(hash); await until(`ENGINES.${id}.loaded()`, 120000); }
  ok("โหลดตัวรันครบ", true);
}

async function backup({ ev, until, go, ok, sleep }) {
  const btn = text => `[...document.querySelectorAll('#backup button')].find(b=>b.textContent==='${text}')`;
  const all = "JSON.stringify(allSaved())", said = "document.querySelector('#backup [aria-live]').textContent";
  const give = async text => {
    await ev(`(()=>{const d=new DataTransfer();d.items.add(new File([${text}],'x.json'));const i=document.querySelector('#backup input');i.files=d.files;i.dispatchEvent(new Event('change'))})()`);
    await sleep(700);
  };
  await go("");
  await ev(`(()=>{change('python',s=>{s.done['0.0']=true;s.quiz[0]=1;s.code['0.0']='print("สวัสดี 😀")'});newWork('js','งานหนึ่ง','console.log(1)');remember('python/1/0',true);mark('python/1/1')})()`);
  await go("#"); await until("document.querySelector('#backup')"); await sleep(300);
  await ev("(()=>{window.asked=[];window.confirm=t=>{asked.push(t);return window.yes};const c=URL.createObjectURL;URL.createObjectURL=b=>{window.blob=b;return c(b)};HTMLAnchorElement.prototype.click=function(){window.named=this.download}})()");
  const before = await ev(all);
  await ev(btn("บันทึกความคืบหน้าเป็นไฟล์") + ".click()"); await ev("blob.text().then(t=>{window.file=t})");
  ok("ชื่อไฟล์มีวันที่", /^ความคืบหน้า-\d{4}-\d\d-\d\d\.json$/.test(await ev("named")));

  await ev("localStorage.clear()"); await ev("change('sql',s=>{s.done['0.0']=s.done['0.1']=true}); showHome()"); const other = await ev(all);
  await ev("window.yes=false"); await give("file");
  ok("ถามก่อน และบอกจำนวนทั้งสองฝั่ง", await ev("asked.length===1 && asked[0].includes('ในไฟล์: ผ่านโจทย์ 1 ข้อ') && asked[0].includes('ในเครื่องนี้: ผ่านโจทย์ 2 ข้อ')"));
  ok("ตอบไม่ ข้อมูลเดิมอยู่ครบ", await ev(all) === other);
  await ev("window.yes=true"); await give("file"); await until(btn("ย้อนกลับเป็นของเดิม"));
  ok("นำเข้าแล้วได้ทุกอย่างกลับมา", await ev(all) === before);
  ok("หน้าแรกแสดงของที่นำเข้า", await ev("document.querySelector('.hero .btn.main').getAttribute('href')==='#python/1' && document.querySelector('.chip').textContent==='เรียนมา 1 วัน'"));
  await ev("window.yes=false"); await ev(btn("ย้อนกลับเป็นของเดิม") + ".click()"); await sleep(300);
  ok("ย้อนกลับถามก่อน ตอบไม่แล้วไม่เปลี่ยน", await ev(all) === before);
  await ev("window.yes=true"); await ev(btn("ย้อนกลับเป็นของเดิม") + ".click()"); await sleep(500);
  ok("ย้อนกลับได้ของเดิม", await ev(all) === other && await ev("!" + btn("ย้อนกลับเป็นของเดิม")));

  const spoil = change => `(()=>{const f=JSON.parse(file);(${change})(f.data,f);return JSON.stringify(f)})()`;
  for (const [what, text] of [
    ["ไม่ใช่ JSON", "'สวัสดี'"], ["ไฟล์ว่าง", "''"], ["null", "'null'"], ["JSON ของที่อื่น", "'{\"a\":1}'"], ["ไฟล์ขาดครึ่ง", "file.slice(0,file.length/2)"],
    ["วิชาล่าสุดไม่มีจริง", spoil("d=>{d.habit.last=['zzz',0]}")], ["วิชาล่าสุดเป็นชื่อพิเศษ", spoil("d=>{d.habit.last=['constructor',0]}")], ["วันเรียนผิดรูป", spoil("d=>{d.habit.days={1:5}}")],
    ["โค้ดไม่ใช่ข้อความ", spoil("d=>{d['python-course'].code['0.0']={}}")], ["ไม่มีช่อง done", spoil("d=>{delete d['python-course'].done}")], ["คอร์สเป็น null", spoil("d=>{d['js-course']=null}")],
    ["ภาษาไม่มีจริง", spoil("d=>{d['code-course'].works[0].lang='zz'}")], ["งานไม่มีโค้ด", spoil("d=>{d['code-course'].code={}}")], ["ทบทวนผิดรูป", spoil("d=>{d.review.x='y'}")], ["วันที่เสีย", spoil("(d,f)=>{f.saved='x'}")],
  ]) {
    await ev("asked.length=0"); await give(text);
    ok("ไม่รับไฟล์เสีย: " + what, await ev(all) === other && await ev(`!asked.length && ${said}.includes('ใช้ไม่ได้')`));
  }
  await give(spoil("(d,f)=>{d.แปลก='x'}")); ok("ส่วนที่ไม่รู้จักถูกข้าม ไม่ถูกเขียนลงเครื่อง", await ev("localStorage.getItem('แปลก')===null") && await ev(all) === before);
  await ev("putAll(JSON.parse(" + JSON.stringify(other) + "))");
  await ev("(()=>{const s=Storage.prototype.setItem;let n=0;Storage.prototype.setItem=function(...a){if(++n===2)throw new DOMException('full','QuotaExceededError');return s.apply(this,a)}})()"); await give("file");
  ok("ที่เก็บเต็มกลางทาง ของเดิมไม่หาย", await ev(all) === other && await ev(`${said}.includes('เต็ม')`));
}

async function drive(name, scenario, base, { width = 1280, height = 900, mobile, scheme = "light", from, keep } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "course-ui-"));
  if (from) cpSync(from, dir, { recursive: true });
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", `--window-size=${width},${height}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const results = [], ok = (what, good) => results.push([!!good, what]);
  let send = async () => {};
  try {
    const port = await new Promise((resolve, reject) => {
      let text = "";
      chrome.on("error", reject);
      chrome.stderr.on("data", d => { const m = /127\.0\.0\.1:(\d+)/.exec(text += d); if (m) resolve(m[1]); });
    });
    const pages = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json());
    const socket = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl), waiting = {};
    await new Promise(r => { socket.onopen = r; });
    let id = 0;
    socket.onmessage = e => { const m = JSON.parse(e.data); waiting[m.id]?.(m); };
    send = (method, params = {}) => new Promise(r => { waiting[++id] = r; socket.send(JSON.stringify({ id, method, params })); });
    const ev = async expression => {
      const { result } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description + "\n" + expression.slice(0, 200));
      return result.result.value;
    };
    const until = async (expression, ms = 30000) => {
      for (const start = Date.now(); Date.now() - start < ms;) { if (await ev(expression).catch(() => false)) return true; await sleep(100); }
      throw new Error("รอนานเกินไป: " + expression);
    };
    await send("Page.enable");
    if (mobile) await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    const go = async hash => { await send("Page.navigate", { url: base + hash }); await sleep(300); await until("document.readyState==='complete' && document.querySelector('main').children.length>1"); };
    await scenario({ ev, until, go, ok, sleep, width, send, base });
  } catch (e) {
    ok(e.message, false);
  }
  send("Browser.close");
  await Promise.race([new Promise(r => chrome.on("exit", r)), sleep(3000)]);
  chrome.kill();
  const remove = () => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  if (!keep) remove();
  const bad = results.filter(([good]) => !good);
  console.log(`${name}: ผ่าน ${results.length - bad.length} จาก ${results.length}${bad.map(([, what]) => "\n  พัง " + what).join("")}`);
  return { bad: bad.length, dir, remove };
}

const server = http.createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
  try {
    const body = await readFile(join(ROOT, path === "/" ? "index.html" : path));
    response.writeHead(200, { "content-type": (path === "/" ? "text/html" : TYPES[extname(path)] ?? "text/plain") + "; charset=utf-8", "cache-control": "no-store" });
    response.end(body);
  } catch { response.writeHead(404); response.end(); }
});
let base = process.argv[2];
if (!base) {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}/`;
}
const first = await drive("เตรียมตัวรัน", warm, base, { keep: true }), from = first.dir, all = [first];
const phone = { mobile: true, from };
for (const batch of [
  [["จอคอม", usage, { from }], ["มือถือ", usage, { ...phone, width: 375, height: 812, scheme: "dark" }],
    ["มือถือจอเล็ก", usage, { ...phone, width: 320, height: 640 }], ["กดเร็วและเน็ตไม่ดี", races, { from }], ["สำรองความคืบหน้า", backup, { from }]],
  ["python,load", "html,js,ts", "react,node,sql,git", "bugs,projects,work,doctor"].map(groups => [groups, suite(groups), { from }]),
]) all.push(...await Promise.all(batch.map(([name, scenario, options]) => drive(name, scenario, base, options))));
first.remove();
server.close();
process.exit(all.some(r => r.bad) ? 1 : 0);
