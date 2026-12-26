// โหลดไฟล์ชุดใหญ่จากเซิร์ฟเวอร์แรกที่ส่งครบ ใช้ใน worker.js และ test.html
// ตัวโหลดของ Python ไม่บอกเมื่อไฟล์ขาดกลางทาง จึงต้องเฝ้าเอง: ขาดหรือไม่มีอะไรเข้ามานานเกิน stall ให้ไปที่ถัดไป
self.downloadAll = async (hosts, names, { stall = 8000, get = fetch } = {}) => {
  let problem;
  for (const host of hosts) {
    const stop = new AbortController();
    let timer;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(new Error("ค้าง")), stall); };
    const one = async name => {
      const reply = await get(host + name, { signal: stop.signal });
      if (!reply.ok) throw new Error(`${name} ${reply.status}`);
      const parts = [], reader = reply.body.getReader();
      for (let piece; !(piece = await reader.read()).done;) { parts.push(piece.value); alive(); }
      return [name, new Blob(parts, { type: reply.headers.get("content-type") ?? "" })];
    };
    alive();
    try {
      return { host, files: new Map(await Promise.all(names.map(one))) };
    } catch (e) {
      problem = e;
      stop.abort(e);
    } finally {
      clearTimeout(timer);
    }
  }
  throw problem;
};
