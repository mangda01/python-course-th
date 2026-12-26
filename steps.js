// เล่นโค้ด Python ทีละบรรทัด: ข้อมูลแต่ละขั้นมาจาก Tracer ใน runner.py
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function stepper(code, { steps, out, error, more }) {
  const printed = [...out];  // Python นับตำแหน่งทีละตัวอักษร แต่ JavaScript นับอีโมจิเป็นสอง
  const lines = code.split("\n").map(text => make("li", {}, make("code", { textContent: text || " " })));
  const list = make("ol", { className: "lines" }, ...lines);
  const note = make("p", { className: "note" });
  note.setAttribute("aria-live", "polite");
  const vars = make("div", { className: "vars" }), screen = make("pre", { className: "screen" });
  const where = make("span", { className: "soft" });
  const slider = make("input", { type: "range", min: 0, max: steps.length - 1, value: 0, ariaLabel: "เลื่อนไปขั้นที่" });
  const back = make("button", { textContent: "← ย้อน" }), next = make("button", { className: "main", textContent: "ถัดไป →" });
  const play = make("button", { textContent: "เล่นอัตโนมัติ" });
  let at = 0, timer;

  const box = (name, value, fresh) => {
    const big = typeof value === "object";
    const cells = big && value.items.map(([k, v]) => make("span", { className: "cell" }, make("small", { textContent: k }), v));
    if (big && value.size > value.items.length) cells.push(`อีก ${value.size - value.items.length} ตัว`);
    return make("div", { className: "var" + (fresh ? " fresh" : "") }, make("strong", { textContent: name }),
      make("span", { className: "value" }, ...(big ? (cells.length ? cells : ["ว่าง"]) : [value])),
      make("small", { textContent: !big ? "" : value.same ? `ของชิ้นเดียวกับ ${value.same}` : value.kind }));
  };
  function show(to) {
    const forward = to > at || !vars.childNodes.length;
    at = Math.max(0, Math.min(steps.length - 1, to));
    const step = steps[at], old = steps[at - 1]?.frames ?? [];
    lines.forEach((li, i) => li.classList.toggle("now", i + 1 === step.line));
    const line = lines[step.line - 1];
    list.scrollTop = line.offsetTop - list.clientHeight / 2;
    note.innerHTML = inline(step.note);
    vars.replaceChildren(...step.frames.map((f, i) => make("section", {},
      make("h4", { textContent: f.name ? `ในฟังก์ชัน ${f.name}` : "ตัวแปร" }),
      ...(Object.keys(f.vars).length ? Object.entries(f.vars).map(([name, value]) =>
        box(name, value, JSON.stringify(value) !== JSON.stringify(old[i]?.vars[name]))) : [make("p", { className: "soft", textContent: "ยังไม่มี" })]))));
    screen.textContent = printed.slice(0, step.out).join("") || " ";
    screen.scrollTop = screen.scrollHeight;
    slider.value = at;
    where.textContent = `ขั้น ${at + 1} จาก ${steps.length}${more ? "+" : ""}`;
    back.disabled = !at;
    next.disabled = at === steps.length - 1;
    if (next.disabled) {
      stop();
      if (more) note.append(` (หยุดดูแค่ ${steps.length} ขั้นแรก)`);
    }
    // ค่าที่เพิ่งเปลี่ยนวิ่งจากบรรทัดที่ทำ เข้าไปในกล่องของตัวแปร
    if (forward && !still()) for (const value of vars.querySelectorAll(".fresh .value")) {
      const a = line.getBoundingClientRect(), b = value.getBoundingClientRect();
      value.animate([{ transform: `translate(${a.left + 60 - b.left}px, ${a.top - b.top}px)`, opacity: .3 }, { transform: "none", opacity: 1 }], { duration: 450, easing: "cubic-bezier(.2,.8,.3,1)" });
    }
  }
  function stop() { clearInterval(timer); timer = 0; play.textContent = "เล่นอัตโนมัติ"; }
  play.onclick = () => {
    if (timer) return stop();
    if (at === steps.length - 1) show(0);
    play.textContent = "หยุด";
    timer = setInterval(() => view.isConnected ? show(at + 1) : stop(), 1600);
  };
  back.onclick = () => { stop(); show(at - 1); };
  next.onclick = () => { stop(); show(at + 1); };
  slider.oninput = () => { stop(); show(+slider.value); };
  const view = make("div", { className: "steps" }, make("div", { className: "bar" }, back, next, play, where), slider, note,
    make("div", { className: "stage" }, list, make("div", {}, vars, make("h4", { textContent: "จอภาพ" }), screen)));
  requestAnimationFrame(() => show(0));
  return view;
}
