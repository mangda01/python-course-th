// หน้าฝึกที่ไม่ใช่บทเรียน: เขียนโค้ดเอง (#code) และทบทวน (#review) ใช้เครื่องมือจาก index.html

// ---------- เขียนโค้ดเอง ----------
const BLANK = {
  python: 'name = input("ชื่ออะไร: ")\nprint(f"สวัสดี {name}")',
  html: '<!doctype html>\n<html lang="th">\n<head>\n<meta charset="utf-8">\n<title>หน้าของฉัน</title>\n<style>\nbody { font-family: sans-serif; padding: 20px; }\n</style>\n</head>\n<body>\n<h1>สวัสดี</h1>\n<button id="go">กดดู</button>\n<p id="out"></p>\n<script>\ndocument.getElementById("go").addEventListener("click", () => {\n  document.getElementById("out").textContent = "ทำงานแล้ว";\n});\n</script>\n</body>\n</html>',
  js: 'const items = ["ลาเต้", "ชาไทย"];\nfor (const item of items) {\n  console.log(item);\n}',
  ts: 'type Item = { name: string; price: number };\n\nconst items: Item[] = [{ name: "ลาเต้", price: 65 }];\nconsole.log(items.reduce((sum, i) => sum + i.price, 0));',
  jsx: 'import { useState } from "react";\n\nfunction App() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>กดแล้ว {count} ครั้ง</button>;\n}',
  node: 'import express from "express";\n\nconst app = express();\napp.get("/", (req, res) => res.json({ ok: true }));\napp.listen(3000);\n\nconst res = await fetch("http://localhost:3000/");\nconsole.log(res.status, await res.json());',
  sql: "SELECT name, price\nFROM products\nORDER BY price DESC;",
  sh: 'git init\necho "งานแรก" > note.txt\ngit add .\ngit commit -m "เริ่มโปรเจกต์"\ngit log --oneline',
};
const LANG_NAME = { python: "Python", html: "HTML, CSS และ JavaScript", js: "JavaScript", ts: "TypeScript", jsx: "React", node: "Node.js", sql: "SQL", sh: "Git และ Terminal" };
const FILE_END = { python: "py", html: "html", js: "js", ts: "ts", jsx: "jsx", node: "mjs", sql: "sql", sh: "sh" };

function newWork(lang, name, code) {
  const id = String(Math.max(0, ...(progressOf("code").works ?? []).map(w => Number(w.id))) + 1);
  change("code", s => { (s.works ??= []).push({ id, lang, name }); s.code[id] = code; });
  location.hash = `#code/${id}`;
}

function showCode(id) {
  course = "code";
  saved = progressOf("code");
  saved.works ??= [];
  const work = saved.works.find(w => w.id === id);
  document.title = work ? work.name : "เขียนโค้ดเอง";
  const back = make("p", {}, work ? make("a", { href: "#code", textContent: "← งานทั้งหมดของฉัน" }) : make("a", { href: "#", textContent: "← หน้าแรก" }));
  if (!work) {
    const pick = make("div", { className: "bar plain" }, ...Object.entries(LANG_NAME).map(([lang, name]) => {
      const b = make("button", { textContent: name });
      b.onclick = () => newWork(lang, `งาน ${name} ${saved.works.length + 1}`, BLANK[lang]);
      return b;
    }));
    byId("main").replaceChildren(back, make("h2", { textContent: "เขียนโค้ดเอง" }),
      md("เขียนอะไรก็ได้ กดรันดูผล ถ้าโค้ดพัง ตัวช่วยจะบอกว่าบรรทัดไหน เพราะอะไร และแก้อย่างไร"),
      make("h3", { textContent: "เริ่มงานใหม่" }), pick,
      make("h3", { textContent: "งานของฉัน" }),
      saved.works.length ? make("ul", { className: "courses" }, ...[...saved.works].reverse().map(w => make("li", {}, make("a", { href: `#code/${w.id}` }, make("h3", { textContent: w.name }), make("small", { textContent: LANG_NAME[w.lang] })))))
        : make("p", { textContent: "ยังไม่มีงาน เลือกภาษาด้านบนเพื่อเริ่ม" }),
      md("> งานเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น ถ้าล้างข้อมูลเบราว์เซอร์งานจะหาย งานสำคัญให้กด **บันทึกเป็นไฟล์** เก็บไว้ด้วย หรือสำรองทุกอย่างพร้อมกันได้ที่ท้ายหน้าแรก"));
    return;
  }
  const name = make("input", { type: "text", value: work.name, ariaLabel: "ชื่องาน", className: "name" });
  name.oninput = () => {
    work.name = name.value.trim() || "งานไม่มีชื่อ";
    change("code", s => { const w = s.works?.find(w => w.id === id); if (w) w.name = work.name; });
  };
  const keep = make("button", { textContent: "บันทึกเป็นไฟล์" });
  keep.onclick = () => {
    const url = URL.createObjectURL(new Blob([saved.code[id]], { type: "text/plain" }));
    make("a", { href: url, download: `${work.name.replace(/[\\/:*?"<>|]/g, "-")}.${FILE_END[work.lang]}` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const drop = make("button", { textContent: "ลบงานนี้" });
  drop.onclick = () => {
    if (!confirm(`ลบ "${work.name}" ถาวรใช่ไหม กู้คืนไม่ได้`)) return;
    change("code", s => { s.works = s.works?.filter(w => w.id !== id); delete s.code[id]; });
    location.hash = "#code";
  };
  const aside = asideOf(work.lang);
  engineOf(work.lang)?.start();
  byId("main").replaceChildren(back, name, make("p", {}, make("small", { textContent: LANG_NAME[work.lang] })),
    aside ? make("details", {}, make("summary", { textContent: aside[0] }), md(aside[1])) : "",
    editor(BLANK[work.lang], { key: id, lang: work.lang }), make("div", { className: "bar plain" }, keep, drop));
}

// ---------- ทบทวนแบบเว้นช่วง: ตอบถูกจะเว้นนานขึ้นเรื่อย ๆ ตอบผิดเริ่มนับใหม่ ----------
const GAPS = [1, 3, 7, 16, 35, 90];
const ROUND = 10;
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const reviewStore = () => JSON.parse(localStorage.getItem("review") || "{}");
function remember(id, right) {
  const store = reviewStore();
  if (right && store[id]?.[0] > today()) return;  // ยังไม่ถึงกำหนด ตอบถูกซ้ำวันเดียวกันไม่ได้แปลว่าจำได้นาน
  const step = right ? Math.min((store[id]?.[1] ?? -1) + 1, GAPS.length - 1) : 0;
  store[id] = [today() + GAPS[step], step];
  localStorage.setItem("review", JSON.stringify(store));
}
async function dueItems() {
  const store = reviewStore(), now = today(), items = [];
  for (const id of Object.keys(COURSES)) {
    const done = progressOf(id).quiz;
    if (!Object.keys(done).length) continue;
    const list = await load(id);
    for (const n of Object.keys(done)) (list[n]?.quiz ?? []).forEach((item, q) => {
      const key = `${id}/${Number(n) + 1}/${q}`, due = store[key]?.[0] ?? now;
      if (due <= now) items.push({ key, item, due, from: `#${id}/${Number(n) + 1}`, title: `${COURSES[id].title} บทที่ ${Number(n) + 1}` });
    });
  }
  return items.map(i => ({ ...i, mix: Math.random() })).sort((a, b) => a.due - b.due || a.mix - b.mix);
}
async function showReview() {
  document.title = "ทบทวนวันนี้";
  const items = await dueItems(), now = items.slice(0, ROUND);
  if (location.hash !== "#review") return;
  const begun = Object.keys(COURSES).some(id => Object.keys(progressOf(id).quiz).length);
  const main = byId("main");
  main.replaceChildren(make("p", {}, make("a", { href: "#", textContent: "← หน้าแรก" })), make("h2", { textContent: "ทบทวนวันนี้" }),
    md("คำถามจากบทที่ทำไปแล้ว ข้อที่ตอบถูกจะกลับมาอีกใน 3, 7, 16, 35 วัน ข้อที่ตอบผิดจะกลับมาพรุ่งนี้ นึกคำตอบในใจก่อนมองตัวเลือก จะจำได้นานกว่า"));
  if (!now.length) {
    main.append(make("p", { className: "good", textContent: begun ? "✓ วันนี้ทบทวนครบแล้ว พรุ่งนี้ค่อยกลับมา" : "ยังไม่มีอะไรให้ทบทวน ทำแบบทดสอบท้ายบทสักบทก่อน" }));
    return;
  }
  main.append(make("p", { textContent: `รอบนี้ ${now.length} ข้อ จากที่ถึงกำหนด ${items.length} ข้อ` }),
    quizForm(now.map(i => i.item), {
      title: "คำถาม",
      note: q => make("a", { href: now[q].from, textContent: `กลับไปอ่าน ${now[q].title}` }),
      finish: marks => { mark("review/" + now[0].key); marks.forEach((right, q) => remember(now[q].key, right)); return items.length > now.length ? "ยังมีข้อที่ถึงกำหนดเหลืออยู่" : "ครบแล้วสำหรับวันนี้"; },
      again: "ทำรอบต่อไป", restart: showReview,
    }));
}
