// หน้าแรก และทุกอย่างที่ชวนให้กลับมาเรียน: ไอคอน แมว วันเรียน เป้าหมาย เหรียญ แผนที่ ใช้เครื่องมือจาก index.html

// ---------- รูป ----------
const ICONS = {
  python: '<path d="M8 4h6a3.5 3.5 0 0 1 0 8h-4a3.5 3.5 0 0 0 0 8h7"/><path d="M8.5 7.5h.01"/>',
  html: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  js: '<path d="M9 4H8a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1"/>',
  ts: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5"/>',
  react: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  node: '<path d="M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01M12 7h4M12 17h4"/>',
  sql: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  git: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-8 3-11.5 7.5"/>',
  bugs: '<ellipse cx="12" cy="14" rx="5" ry="6"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0M12 11v9M7 12L3.5 10M17 12l3.5-2M7 15H3M17 15h4M7.5 18L4.5 20.5M16.5 18l3 2.5"/>',
  projects: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  work: '<path d="M3 8h18v12H3zM9 8V4h6v4M3 13h18"/>',
  code: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5"/>',
  review: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5"/>',
  flag: '<path d="M6 21V4h11l-2.5 4L17 12H6"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  heart: '<path d="M12 20C5 15 3.5 11.5 3.5 9a4.3 4.3 0 0 1 8.5-1.5A4.3 4.3 0 0 1 20.5 9c0 2.5-1.5 6-8.5 11z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
};
const icon = name => make("span", { className: "icon", ariaHidden: "true", innerHTML: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>` });

const FACES = {
  calm: '<g fill="#33200f" stroke="none"><circle cx="62" cy="80" r="8"/><circle cx="98" cy="80" r="8"/><circle cx="65" cy="77" r="2.5" fill="#fff"/><circle cx="101" cy="77" r="2.5" fill="#fff"/></g><path d="M80 98q-8 12-17 4M80 98q8 12 17 4" class="ln"/>',
  happy: '<path d="M53 83q9-12 18 0M89 83q9-12 18 0" class="ln" stroke-width="5"/><path d="M66 99q14 22 28 0z" fill="#b5423c"/>',
  think: '<circle cx="62" cy="80" r="9" fill="#fff"/><circle cx="98" cy="80" r="9" fill="#fff"/><circle cx="65" cy="76" r="5" fill="#33200f"/><circle cx="101" cy="76" r="5" fill="#33200f"/><path d="M72 104h16" class="ln"/>',
};
const cat = (mood = "calm") => make("span", { className: `cat ${mood}`, ariaHidden: "true", innerHTML: `<svg viewBox="16 18 128 114"><g fill="none" stroke="#7a4a1f" stroke-width="3" stroke-linecap="round"><path d="M38 70 44 26l28 24M122 70l-6-44-28 24" fill="#e8862e" stroke="none"/><ellipse cx="80" cy="84" rx="50" ry="44" fill="#f29b45" stroke="none"/><path d="M80 42v18M66 44l3 14M94 44l-3 14" stroke="#c9661b" stroke-width="5"/>${FACES[mood]}<path d="M75 92h10l-5 6z" fill="#b5423c" stroke="none"/><path d="M42 94l-24-4M42 101l-23 6M118 94l24-4M118 101l23 6"/></g></svg>` });

// ---------- วันเรียน เป้าหมาย และเหรียญ เก็บใน localStorage ชื่อ habit ----------
const habit = () => ({ days: {}, goal: 2, badges: {}, fails: {}, ...JSON.parse(localStorage.getItem("habit") || "{}") });
const keepHabit = h => localStorage.setItem("habit", JSON.stringify(h));

// นับเฉพาะวันที่ได้เรียน ขาดหนึ่งวันยังนับต่อ ขาดสองวันติดกันจึงเริ่มใหม่ วันนี้ที่ยังไม่ได้เรียนไม่ถือว่าขาด
function streak(days, now) {
  let count = 0;
  for (let day = now, missed = 0; missed < 2; day--) {
    if (days[day]?.length) { count++; missed = 0; } else if (day !== now) missed++;
  }
  return count;
}

// จดว่าวันนี้ทำอะไรสำเร็จ เรื่องเดิมในวันเดียวกันนับครั้งเดียว
function mark(key) {
  const h = habit(), list = h.days[today()] ??= [];
  const [id, n] = key.split("/");
  if (COURSES[id]) h.last = [id, Number(n) - 1];
  const fresh = !list.includes(key);
  if (fresh) list.push(key);
  keepHabit(h);
  topBar();
  if (fresh && list.length === h.goal) cheer("happy", "ครบเป้าของวันนี้แล้ว", "พักได้เลย หรือจะไปต่อก็ได้");
  award().catch(console.error);
}

const BADGES = [
  ["first", "star", "ก้าวแรก", "ทำโจทย์ผ่าน 1 ข้อ", s => s.tasks >= 1],
  ["chapter", "flag", "จบบทแรก", "ผ่านทั้งแบบทดสอบและโจทย์ของบทหนึ่ง", s => s.chapters >= 1],
  ["grit", "heart", "ไม่ยอมแพ้", "ผ่านโจทย์ที่เคยตรวจไม่ผ่าน 3 ครั้ง", s => s.habit.grit],
  ["own", "code", "งานของฉัน", "รันงานของตัวเองในหน้าเขียนโค้ดเอง", s => Object.values(s.habit.days).some(d => d.some(k => k.startsWith("code/")))],
  ["days3", "sun", "3 วันแล้วนะ", "เรียนต่อเนื่อง 3 วัน", s => s.streak >= 3],
  ["days7", "sun", "หนึ่งสัปดาห์", "เรียนต่อเนื่อง 7 วัน", s => s.streak >= 7],
  ["days30", "sun", "กลายเป็นนิสัย", "เรียนต่อเนื่อง 30 วัน", s => s.streak >= 30],
  ["memory", "review", "ความจำดี", "ตอบถูกซ้ำข้ามวันครบ 20 ข้อ", s => s.kept >= 20],
  ["fixer", "bugs", "นักซ่อมโค้ด", "ซ่อมบั๊กได้ 10 ข้อ", s => s.fixed >= 10],
  ["builder", "projects", "ช่างสร้าง", "ทำโปรเจกต์จริงจบ 1 ชิ้น", s => s.at.projects.count >= 1],
  ["course", "python", "จบหนึ่งวิชา", "ผ่านทุกบทของวิชาใดวิชาหนึ่ง", s => Object.entries(s.at).some(([id, c]) => !COURSES[id].practice && c.count === c.list.length)],
];

async function summary() {
  const ids = Object.keys(COURSES), lists = await Promise.all(ids.map(load)), at = {}, h = habit();
  ids.forEach((id, i) => {
    const list = lists[i], store = progressOf(id), ok = list.map((_, n) => passedIn(list, store, n));
    at[id] = { list, store, ok, count: ok.filter(Boolean).length, begun: Object.keys(store.quiz).length + Object.keys(store.done).length > 0 };
  });
  const sum = f => Object.values(at).reduce((n, c) => n + f(c), 0);
  return {
    at, habit: h, streak: streak(h.days, today()), chapters: sum(c => c.count), tasks: sum(c => Object.keys(c.store.done).length),
    fixed: Object.keys(at.bugs.store.done).length, kept: Object.values(reviewStore()).filter(([, step]) => step >= 1).length,
  };
}

async function award() {
  const s = await summary(), h = habit();
  const won = BADGES.filter(([id, , , , test]) => !h.badges[id] && test(s));
  if (!won.length) return s;
  for (const [id] of won) h.badges[id] = today();
  keepHabit(h);
  s.habit = h;
  if (won.length > 2) cheer("happy", `ได้ ${won.length} เหรียญ`, won.map(b => b[2]).join(", "));
  else for (const [, , name, how] of won) cheer("happy", `ได้เหรียญ "${name}"`, how);
  return s;
}

// ---------- แมวให้กำลังใจ ----------
const FAILED = ["ยังไม่ตรง ลองเทียบทีละบรรทัดกับที่โจทย์ขอ", "ใกล้ขึ้นทุกครั้งที่ลอง อ่านข้อความด้านล่างช้า ๆ", "คนเขียนโค้ดเก่งก็เจอแบบนี้ทุกวัน แก้ทีละจุดพอ"];
function cheer(mood, title, text, more) {
  const card = make("div", { className: "cheer" }, cat(mood), make("div", {}, make("strong", { textContent: title }), make("p", { textContent: text }), more ?? ""));
  const close = make("button", { textContent: "×", ariaLabel: "ปิดข้อความ" });
  close.onclick = () => card.remove();
  card.append(close);
  card.dataset.keep = more ? "1" : "";
  byId("cheers").append(card);
  // บนมือถือซ้อนกันเยอะแล้วบังบทเรียน เหลือไว้สองใบ และเก็บใบที่มีลิงก์ไปต่อไว้ก่อน
  const all = [...byId("cheers").children];
  if (all.length > 2) (all.find(c => !c.dataset.keep) ?? all[0]).remove();
  setTimeout(() => card.remove(), more ? 12000 : 6000);
}
function confetti(from) {
  if (still() || !from.isConnected) return;
  const { left, top, width } = from.getBoundingClientRect(), colors = ["#f29b45", "#2f9e78", "#3b7dd8", "#d9577a", "#ecc94b"];
  for (let i = 0; i < 24; i++) {
    const bit = make("i", { className: "bit" });
    bit.style.cssText = `left:${left + width / 2}px;top:${top}px;background:${colors[i % 5]}`;
    document.body.append(bit);
    const x = (Math.random() - .5) * 340, y = -60 - Math.random() * 140;
    bit.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * .7}px, ${y}px) rotate(200deg)`, opacity: 1, offset: .4 }, { transform: `translate(${x}px, ${y + 260}px) rotate(560deg)`, opacity: 0 }],
      { duration: 1100 + Math.random() * 500, easing: "ease-out" }).onfinish = () => bit.remove();
  }
}
// ผ่านโจทย์หรือแบบทดสอบ ถ้าทำให้จบบทพอดีจะบอกทางไปบทถัดไป
function celebrate(from, key, finished) {
  confetti(from);
  const h = habit();
  if (h.fails[key] >= 3) h.grit = true;
  delete h.fails[key];
  keepHabit(h);
  mark(key);
  if (!finished) return;
  const unit = unitOf(course), last = chapter === lessons.length - 1;
  cheer("happy", `จบ${unit}ที่ ${chapter + 1} แล้ว`, lessons[chapter].title,
    make("a", last ? { href: "#", textContent: "กลับไปดูแผนที่ →" } : { href: link(chapter + 1), textContent: `ไป${unit}ถัดไป →` }));
}
function comfort(key, lang) {
  const h = habit(), times = h.fails[key] = (h.fails[key] || 0) + 1;
  keepHabit(h);
  return times < 3 ? FAILED[(times - 1) % FAILED.length]
    : `ลองมา ${times} ครั้งแล้ว เปิด "คำใบ้" ใต้กล่องนี้ดูได้เลย${lang === "python" ? ' หรือกด "ดูทีละบรรทัด" ว่าค่าไหนผิดไปจากที่คิด' : ""}`;
}

// ---------- แถบบนสุด ----------
const wearTheme = () => { document.documentElement.style.colorScheme = localStorage.getItem("theme") ?? ""; };
wearTheme();
function topBar() {
  const h = habit(), days = streak(h.days, today());
  const dark = (localStorage.getItem("theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  const theme = make("button", { className: "round", ariaLabel: dark ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด" }, icon(dark ? "sun" : "moon"));
  theme.title = theme.ariaLabel;
  theme.onclick = () => { localStorage.setItem("theme", dark ? "light" : "dark"); wearTheme(); topBar(); byId("top").querySelector("button").focus(); };
  byId("top").replaceChildren(make("a", { href: "#", className: "brand" }, cat(), "เรียนเขียนโปรแกรม"),
    make("span", { className: "chip", textContent: days ? `เรียนมา ${days} วัน` : "เริ่มวันแรกกัน" }), theme);
}

// ---------- เรียนต่อ ----------
const TRACKS = {
  data: { title: "ข้อมูล งานอัตโนมัติ และ AI", courses: ["python", "sql", "git"], langs: ["python", "sql", "sh"] },
  web: { title: "ทำเว็บ", courses: ["html", "js", "git", "ts", "react", "node", "sql"], langs: ["html", "js", "ts", "jsx", "node", "sql", "sh"] },
};
const minutesOf = l => Math.max(5, Math.round((l.lesson.length / 500 + l.quiz.length * .7 + l.tasks.length * 5) / 5) * 5);
// คลินิกกับโปรเจกต์มีหลายภาษา เส้นทางหนึ่งใช้เฉพาะชุดที่ตรงกับภาษาที่เรียน
const partsOf = (s, track, id) => s.at[id].list.map((_, n) => n).filter(n => COURSES[id].lang || id === "work" || TRACKS[track].langs.includes(s.at[id].list[n].tasks[0].lang));
const trackOf = s => s.habit.track ?? (["html", "js", "ts", "react", "node"].some(id => s.at[id].begun) && !s.at.python.begun ? "web" : "data");
const stopsOf = track => [...TRACKS[track].courses, "bugs", "projects", "work"];

function nextStep(s, track) {
  const stops = stopsOf(track), left = id => partsOf(s, track, id).filter(n => !s.at[id].ok[n]);
  const [lastId, lastN = 0] = s.habit.last ?? [];
  if (lastId) {
    const rest = s.at[lastId].list.map((_, n) => n).filter(n => !s.at[lastId].ok[n]);
    if (rest.length && (stops.includes(lastId) || !s.habit.track)) return [lastId, rest.find(n => n >= lastN) ?? rest[0]];
  }
  const id = stops.findLast(id => s.at[id].begun && left(id).length) ?? stops.find(id => left(id).length);
  return id && [id, left(id)[0]];
}

function todayCard(s, due, track) {
  const step = nextStep(s, track), fresh = !s.tasks && !Object.values(s.at).some(c => c.begun) && !s.habit.track;
  const review = make("a", { className: "btn", href: "#review", textContent: due ? `ทบทวน ${Math.min(due, ROUND)} ข้อ` : "ทบทวน" });
  if (fresh) {
    const pick = (to, title, about) => {
      const b = make("button", { className: "pick" }, make("strong", { textContent: title }), make("span", { textContent: about }));
      b.onclick = () => { keepHabit({ ...habit(), track: to }); location.hash = `#${TRACKS[to].courses[0]}/1`; };
      return b;
    };
    return make("section", { className: "hero" }, cat("happy"), make("div", {}, make("h2", { textContent: "อยากเขียนโปรแกรมไปทำอะไร" }),
      make("p", { textContent: "เลือกหนึ่งข้อ แล้วเริ่มบทแรกได้เลย เปลี่ยนทีหลังได้" }),
      make("div", { className: "picks" }, pick("web", "ทำเว็บ", "เริ่มที่ HTML เห็นผลเป็นหน้าเว็บทันที"), pick("data", "งานข้อมูล อัตโนมัติ หรือ AI", "เริ่มที่ Python"), pick("data", "ยังไม่แน่ใจ", "เริ่มที่ Python แล้วค่อยเลือกทาง"))));
  }
  if (!step) return make("section", { className: "hero" }, cat("happy"), make("div", {}, make("h2", { textContent: "จบเส้นทางนี้แล้ว" }),
    make("p", { textContent: "ต่อไปคือสร้างของตัวเอง โดยไม่มีเฉลยให้ดู" }), make("div", { className: "bar plain" }, make("a", { className: "btn main", href: "#code", textContent: "เขียนโค้ดเอง" }), review)));
  const [id, n] = step, { list, store, ok } = s.at[id], l = list[n];
  const quizLeft = l.quiz.length && (store.quiz[n] || 0) < PASS, tasksLeft = l.tasks.filter((_, t) => !store.done[`${n}.${t}`]).length;
  const half = tasksLeft < l.tasks.length || (l.quiz.length && !quizLeft);
  const card = make("section", { className: "hero" }, cat("calm"), make("div", {},
    make("p", { className: "soft", textContent: half ? "ค้างไว้ตรงนี้" : "วันนี้เรียนต่อกัน" }),
    make("h2", { textContent: l.title }),
    make("p", { textContent: `${COURSES[id].title} ${unitOf(id)}ที่ ${n + 1} · ` + (half ? `เหลือ${quizLeft ? "แบบทดสอบ" : ""}${quizLeft && tasksLeft ? "และ" : ""}${tasksLeft ? `โจทย์ ${tasksLeft} ข้อ` : ""}` : `ประมาณ ${minutesOf(l)} นาที`) }),
    make("div", { className: "bar plain" }, make("a", { className: "btn main", href: `#${id}/${n + 1}`, textContent: "เรียนต่อ" }), review),
    make("div", { className: "beads", role: "img", ariaLabel: `ผ่านแล้ว ${ok.filter(Boolean).length} จาก ${list.length} ${unitOf(id)}` },
      ...list.map((_, i) => make("i", { className: i === n ? "here" : ok[i] ? "ok" : "" })))));
  card.dataset.c = id;
  return card;
}

function dayCard(s) {
  const h = s.habit, now = today(), did = h.days[now]?.length ?? 0;
  const week = make("ol", { className: "week" }, ...Array.from({ length: 7 }, (_, i) => {
    const day = now - 6 + i, on = !!h.days[day]?.length;
    const name = weekday => new Date(day * 86400000).toLocaleDateString("th-TH", { weekday, timeZone: "UTC" });
    return make("li", { className: (on ? "on" : "") + (day === now ? " now" : ""), ariaLabel: `${name("long")} ${on ? "ได้เรียน" : "ไม่ได้เรียน"}` }, make("i", {}), make("small", { textContent: name("narrow") }));
  }));
  const goal = make("select", { ariaLabel: "เป้าหมายต่อวัน" }, ...[[1, "เบา ๆ วันละ 1 อย่าง"], [2, "กำลังดี วันละ 2 อย่าง"], [4, "จริงจัง วันละ 4 อย่าง"]].map(([value, textContent]) => make("option", { value, textContent })));
  goal.value = h.goal;
  goal.onchange = () => { keepHabit({ ...habit(), goal: +goal.value }); showHome(); };
  return make("section", { className: "day" }, make("h3", { textContent: s.streak ? `เรียนมา ${s.streak} วัน` : "เริ่มนับวันแรก" }), week,
    make("p", { textContent: did >= h.goal ? `วันนี้ครบเป้าแล้ว ทำไป ${did} อย่าง` : `วันนี้ ${did} จาก ${h.goal} อย่าง` }),
    make("progress", { max: h.goal, value: Math.min(did, h.goal), ariaLabel: "เป้าหมายวันนี้" }), goal,
    make("small", { textContent: "นับแบบทดสอบหรือโจทย์ที่ผ่าน การทบทวน และงานที่เขียนเอง ขาดวันเดียวไม่เริ่มนับใหม่" }));
}

// ---------- แผนที่: จุดเรียงแบบงูเลื้อย แล้วลากถนนผ่านกลางทุกจุด ----------
function mapCard(s, track) {
  const stops = stopsOf(track), here = nextStep(s, track)?.[0];
  const nodes = stops.map(id => {
    const parts = partsOf(s, track, id), done = parts.filter(n => s.at[id].ok[n]).length, first = parts.find(n => !s.at[id].ok[n]) ?? parts[0];
    return { id, icon: id, title: COURSES[id].title, note: done === parts.length ? "ผ่านครบแล้ว" : `${done} จาก ${parts.length} ${unitOf(id)}`, part: done / parts.length, href: `#${id}/${first + 1}` };
  });
  const works = progressOf("code").works?.length ?? 0;
  nodes.push({ id: "code", icon: "flag", title: "สร้างของตัวเอง", note: works ? `มี ${works} งาน` : "ปลายทางของเรา", part: works ? 1 : 0, href: "#code" });
  const road = make("div", { className: "road", ariaHidden: "true" });
  const items = nodes.map(n => {
    const disc = make("span", { className: "disc" }, icon(n.icon));
    disc.style.setProperty("--part", `${n.part * 100}%`);
    const li = make("li", { className: n.id === here ? "here" : "" }, make("a", { href: n.href }, n.id === here ? cat("calm") : "", disc, make("strong", { textContent: n.title }), make("small", { textContent: n.note })));
    li.dataset.c = n.id;
    return li;
  });
  const list = make("ol", { className: "map" }, ...items);
  const wrap = make("div", { className: "mapbox" }, road, list);
  const draw = () => {
    if (!wrap.isConnected) return;
    const cols = wrap.clientWidth > 820 ? 5 : wrap.clientWidth > 520 ? 4 : 2;
    list.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    items.forEach((li, i) => {
      const row = Math.floor(i / cols), spot = i % cols;
      li.style.gridRow = row + 1;
      li.style.gridColumn = (row % 2 ? cols - spot : spot + 1);
      li.style.marginTop = i % 2 ? "28px" : "0";
    });
    const box = wrap.getBoundingClientRect();
    const spots = items.map(li => { const d = li.querySelector(".disc").getBoundingClientRect(); return [d.left - box.left + d.width / 2, d.top - box.top + d.height / 2]; });
    const pathTo = end => spots.slice(1, end + 1).reduce((d, [x, y], i) => {
      const [px, py] = spots[i];
      if (Math.floor(i / cols) === Math.floor((i + 1) / cols)) return d + ` C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`;
      const out = Math.floor(i / cols) % 2 ? -1 : 1, far = Math.min(110, box.width / cols * .57);
      return d + ` C${px + out * far} ${py} ${x + out * far} ${y} ${x} ${y}`;
    }, `M${spots[0].join(" ")}`);
    const left = nodes.findIndex(n => n.part < 1), reached = left < 0 ? nodes.length - 1 : left;  // ระบายถนนเฉพาะช่วงที่ผ่านครบจริง
    road.innerHTML = `<svg width="${box.width}" height="${box.height}" fill="none" stroke-linecap="round"><path d="${pathTo(nodes.length - 1)}" class="base"/><path d="${pathTo(nodes.length - 1)}" class="dash"/><path d="${pathTo(reached)}" class="gone"/></svg>`;
  };
  new ResizeObserver(draw).observe(wrap);
  const pick = make("div", { className: "tabs", role: "group", ariaLabel: "เลือกเส้นทาง" }, ...Object.entries(TRACKS).map(([id, t]) => {
    const b = make("button", { textContent: t.title, ariaPressed: String(id === track) });
    b.onclick = () => { keepHabit({ ...habit(), track: id }); showHome(); };
    return b;
  }));
  return make("section", {}, make("h3", { textContent: "แผนที่การเรียน" }), pick, wrap);
}

function badgeCard(s) {
  const won = BADGES.filter(([id]) => s.habit.badges[id]).length;
  return make("section", {}, make("h3", { textContent: `เหรียญ ${won} จาก ${BADGES.length}` }), make("ul", { className: "badges" }, ...BADGES.map(([id, pic, name, how]) =>
    make("li", { className: s.habit.badges[id] ? "won" : "" }, icon(pic), make("div", {}, make("strong", { textContent: name }), make("small", { textContent: (s.habit.badges[id] ? "ได้แล้ว: " : "") + how }))))));
}

// ---------- สำรองความคืบหน้าเป็นไฟล์ และนำกลับเข้ามา ----------
const KEPT = () => [...Object.keys(COURSES), "code"].map(id => id + "-course").concat("habit", "review");
const allSaved = () => Object.fromEntries(KEPT().map(key => [key, JSON.parse(localStorage.getItem(key))]).filter(([, value]) => value));
const passedCount = data => Object.entries(data).reduce((sum, [key, value]) => sum + (key.endsWith("-course") ? Object.keys(value.done).length : 0), 0);

// ไฟล์อาจเสียหรือไม่ใช่ของเว็บนี้ ข้อมูลผิดรูปเพียงจุดเดียวทำให้หน้าแรกเปิดไม่ขึ้นได้ จึงตรวจทุกส่วนก่อนรับ
function readBackup(text) {
  const map = (v, test) => v !== null && typeof v === "object" && !Array.isArray(v) && Object.values(v).every(test);
  const number = v => typeof v === "number", string = v => typeof v === "string";
  const works = (list, code) => Array.isArray(list) && list.every(w => /^\d+$/.test(w?.id) && string(w.id) && Object.hasOwn(LANG_NAME, w.lang) && string(w.name) && string(code[w.id]));
  const progress = v => map(v?.quiz, number) && map(v.done, d => d === true) && map(v.code, string) && (v.works === undefined || works(v.works, v.code));
  const tests = {
    review: v => map(v, r => Array.isArray(r) && r.length === 2 && r.every(number)),
    habit: v => map(v, () => true) && map(v.days ?? {}, d => Array.isArray(d) && d.every(string)) && [undefined, 1, 2, 4].includes(v.goal) && map(v.badges ?? {}, number) && map(v.fails ?? {}, number)
      && (v.track === undefined || Object.hasOwn(TRACKS, v.track)) && (v.last === undefined || Array.isArray(v.last) && Object.hasOwn(COURSES, v.last[0]) && number(v.last[1])),
  };
  try {
    const { app, saved, data } = JSON.parse(text);
    if (app !== "python-course-th" || isNaN(new Date(saved)) || !map(data, () => true)) return null;
    const known = Object.fromEntries(KEPT().filter(key => Object.hasOwn(data, key)).map(key => [key, data[key]]));
    return Object.entries(known).every(([key, value]) => (tests[key] ?? progress)(value)) ? { saved: new Date(saved), data: known } : null;
  } catch {
    return null;
  }
}

function putAll(data) {
  for (const key of KEPT()) if (data[key]) localStorage.setItem(key, JSON.stringify(data[key])); else localStorage.removeItem(key);
}

let replaced;  // ของเดิมก่อนนำไฟล์เข้ามา เก็บไว้ให้ย้อนกลับจนกว่าจะปิดหน้า
function backupCard() {
  const said = make("p");
  said.setAttribute("aria-live", "polite");
  const keep = make("button", { textContent: "บันทึกความคืบหน้าเป็นไฟล์" });
  keep.onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: "python-course-th", saved: new Date(), data: allSaved() })], { type: "application/json" }));
    make("a", { href: url, download: `ความคืบหน้า-${new Date().toLocaleDateString("sv")}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    said.textContent = "บันทึกแล้ว ไฟล์อยู่ในโฟลเดอร์ดาวน์โหลด";
  };
  const file = make("input", { type: "file", accept: ".json,application/json", hidden: true });
  file.onchange = async () => {
    const backup = readBackup(await file.files[0].text());
    file.value = "";
    if (!backup) { said.textContent = "ไฟล์นี้ใช้ไม่ได้ ต้องเป็นไฟล์ที่บันทึกจากหน้านี้และไม่ถูกแก้ ความคืบหน้าในเครื่องยังเหมือนเดิม"; return; }
    const old = allSaved(), day = backup.saved.toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
    if (!confirm(`แทนที่ความคืบหน้าในเครื่องนี้ด้วยไฟล์ใช่ไหม\n\nในไฟล์: ผ่านโจทย์ ${passedCount(backup.data)} ข้อ (บันทึกเมื่อ ${day})\nในเครื่องนี้: ผ่านโจทย์ ${passedCount(old)} ข้อ`)) return;
    try {
      putAll(backup.data);
    } catch (e) {
      console.error(e);
      putAll(old);
      said.textContent = "ที่เก็บของเบราว์เซอร์เต็ม จึงนำเข้าไม่ได้ ความคืบหน้าในเครื่องยังเหมือนเดิม";
      return;
    }
    replaced = old;
    await showHome();
    byId("backup").scrollIntoView({ block: "center" });
  };
  const bring = make("button", { textContent: "นำไฟล์กลับเข้ามา" });
  bring.onclick = () => file.click();
  const undo = make("button", { textContent: "ย้อนกลับเป็นของเดิม" });
  undo.onclick = async () => {
    if (!confirm(`กลับไปใช้ของเดิมก่อนนำไฟล์เข้ามาใช่ไหม (ผ่านโจทย์ ${passedCount(replaced)} ข้อ)\n\nสิ่งที่เรียนหลังนำไฟล์เข้ามาจะหายไป`)) return;
    putAll(replaced);
    replaced = undefined;
    await showHome();
    byId("backup").scrollIntoView({ block: "center" });
  };
  if (replaced) said.textContent = "นำไฟล์เข้ามาแล้ว ถ้าเลือกผิดไฟล์ กดย้อนกลับได้จนกว่าจะปิดหน้านี้";
  return make("section", { id: "backup" }, make("h3", { textContent: "สำรองความคืบหน้า" }),
    make("p", { textContent: "บทที่ผ่าน โค้ด วันเรียน และเหรียญ เก็บอยู่ในเบราว์เซอร์นี้เท่านั้น บันทึกเป็นไฟล์ไว้กันหาย หรือส่งไฟล์ไปเปิดในเครื่องอื่นเพื่อเรียนต่อ" }),
    make("div", { className: "bar plain" }, keep, bring, replaced ? undo : "", file), said);
}

async function showHome() {
  const at = location.hash;
  document.title = "เรียนเขียนโปรแกรม 0–100";
  const s = await award(), due = (await dueItems()).length, track = trackOf(s);
  if (location.hash !== at) return;
  const tile = (id, pic, href, title, about, note, bar) => {
    const li = make("li", {}, make("a", { href }, icon(pic), make("div", {}, make("h3", { textContent: title }), make("p", { textContent: about }), bar ?? "", make("small", { textContent: note }))));
    li.dataset.c = id;
    return li;
  };
  const group = practice => Object.keys(COURSES).filter(id => !!COURSES[id].practice === practice).map(id => {
    const { list, ok, count, begun } = s.at[id], total = `${list.length} ${unitOf(id)}`;
    return tile(id, id, `#${id}/${Math.max(0, ok.indexOf(false)) + 1}`, COURSES[id].title, COURSES[id].about, count || begun ? `ผ่านแล้ว ${count} จาก ${total}` : total,
      make("progress", { max: list.length, value: count, ariaLabel: `ความคืบหน้า ${COURSES[id].title}` }));
  });
  const works = progressOf("code").works?.length ?? 0;
  byId("main").replaceChildren(
    make("div", { className: "now-row" }, todayCard(s, due, track), dayCard(s)),
    mapCard(s, track),
    make("h3", { textContent: "เรียนพื้นฐาน" }), make("ul", { className: "courses" }, ...group(false)),
    make("h3", { textContent: "ฝึกให้ทำเป็น" }), make("ul", { className: "courses" }, ...group(true),
      tile("code", "code", "#code", "เขียนโค้ดเอง", "หน้าว่างให้เขียนอะไรก็ได้ 8 ภาษา โค้ดพังมีตัวช่วยบอกจุดผิด", works ? `มี ${works} งาน` : "เริ่มงานแรก"),
      tile("review", "review", "#review", "ทบทวนวันนี้", "คำถามจากบทที่เรียนแล้ว กลับมาถามก่อนที่จะลืม", due ? `ถึงกำหนด ${due} ข้อ` : "ยังไม่มีข้อที่ถึงกำหนด")),
    badgeCard(s),
    backupCard(),
    md(`## เรียนอย่างไรให้ทำเป็น
1. **เรียนวันละบท** พิมพ์ตัวอย่างเอง แล้วแก้ให้ต่างจากเดิมก่อนไปต่อ อย่าคัดลอกวาง
2. **ทบทวนทุกวัน** วันละ 10 ข้อ ใช้เวลาไม่ถึง 5 นาที
3. **จบภาษาหนึ่งแล้ว** ทำคลินิกซ่อมโค้ดชุดของภาษานั้น ฝึกอ่าน error จนไม่กลัวมัน
4. **ทำโปรเจกต์จริง** ของภาษานั้น โดยเปิดเฉลยให้น้อยที่สุด ติดได้ นั่นคือตอนที่กำลังเก่งขึ้น
5. **สร้างของตัวเองหนึ่งชิ้น** ในหน้าเขียนโค้ดเอง แล้วเรียนคอร์ส "เอาไปใช้จริง" เพื่อนำมันขึ้นเว็บ

ตัววัดว่าทำเป็นแล้วไม่ใช่จำนวนบทหรือเหรียญ แต่คือสร้างของที่คนอื่นใช้ได้ โดยไม่มีเฉลยให้ดู`));
}
