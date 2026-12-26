// รัน SQL ด้วย SQLite ในเบราว์เซอร์ ทุกครั้งที่รันเริ่มจากฐานข้อมูลร้านค้าชุดเดิมเสมอ
// ลองใหม่ครั้งคี่ (?1 ?3) ใช้เซิร์ฟเวอร์สำรองที่มีไฟล์เดียวกัน
const SQLJS = `https://${/[13579]$/.test(location.search) ? "fastly" : "cdn"}.jsdelivr.net/npm/sql.js@1.17.0/dist/`;
importScripts(SQLJS + "sql-wasm.js");

const SHOP = `
PRAGMA foreign_keys = ON;
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, email TEXT, joined TEXT NOT NULL);
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, price REAL NOT NULL, stock INTEGER NOT NULL);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), ordered_on TEXT NOT NULL, status TEXT NOT NULL);
CREATE TABLE order_items (order_id INTEGER NOT NULL REFERENCES orders(id), product_id INTEGER NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL, price REAL NOT NULL, PRIMARY KEY (order_id, product_id));
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department TEXT NOT NULL, salary INTEGER NOT NULL, manager_id INTEGER REFERENCES employees(id));
INSERT INTO customers VALUES
 (1,'มะลิ','เชียงใหม่','mali@example.com','2025-01-15'),
 (2,'ต้น','กรุงเทพ','ton@example.com','2025-02-03'),
 (3,'ฟ้า','กรุงเทพ',NULL,'2025-03-20'),
 (4,'เก่ง','ขอนแก่น','keng@example.com','2025-05-11'),
 (5,'แพร','ภูเก็ต','prae@example.com','2025-06-30'),
 (6,'บอส','กรุงเทพ',NULL,'2025-09-08'),
 (7,'นุ่น','เชียงใหม่','noon@example.com','2025-11-25');
INSERT INTO products VALUES
 (1,'กาแฟคั่ว','เครื่องดื่ม',250,40),
 (2,'ชาเขียว','เครื่องดื่ม',120,0),
 (3,'โกโก้','เครื่องดื่ม',180,25),
 (4,'คุกกี้','ขนม',60,100),
 (5,'เค้กกล้วย','ขนม',85,12),
 (6,'แก้วเซรามิก','ของใช้',320,18),
 (7,'กระติกน้ำ','ของใช้',590,7),
 (8,'ถุงผ้า','ของใช้',150,60);
INSERT INTO orders VALUES
 (1,1,'2026-01-05','ส่งแล้ว'),
 (2,2,'2026-01-18','ส่งแล้ว'),
 (3,1,'2026-02-02','ส่งแล้ว'),
 (4,3,'2026-02-14','ยกเลิก'),
 (5,4,'2026-02-20','ส่งแล้ว'),
 (6,2,'2026-03-01','ส่งแล้ว'),
 (7,5,'2026-03-09','รอส่ง'),
 (8,1,'2026-03-15','รอส่ง');
INSERT INTO order_items VALUES
 (1,1,2,250),(1,4,5,60),(2,6,1,320),(2,3,1,180),(3,1,1,250),(3,5,2,85),(4,7,1,590),
 (5,4,10,60),(5,8,2,150),(6,7,1,550),(6,1,1,250),(7,6,2,320),(8,3,3,180),(8,4,2,60);
INSERT INTO employees VALUES
 (1,'สมชาย','บริหาร',90000,NULL),(2,'วิภา','ขาย',55000,1),(3,'ธนา','ไอที',62000,1),
 (4,'กานต์','ขาย',32000,2),(5,'ปิ่น','ขาย',35000,2),(6,'เอก','ไอที',48000,3),(7,'ดาว','ไอที',48000,3);
`;
// ข้อมูลอีกชุดสำหรับตรวจโจทย์ เพื่อให้คำตอบที่พิมพ์ตัวเลขตายตัวไม่ผ่าน
const MORE = `
INSERT INTO customers VALUES (8,'อาร์ม','ขอนแก่น',NULL,'2024-12-31'),(9,'จูน','กรุงเทพ','june@example.com','2026-02-10');
INSERT INTO products VALUES (9,'น้ำผึ้ง','เครื่องดื่ม',210,0),(10,'บราวนี่','ขนม',95,33),(11,'สมุดโน้ต','เครื่องเขียน',45,200);
INSERT INTO orders VALUES (9,8,'2026-01-29','ส่งแล้ว'),(10,9,'2026-03-20','ส่งแล้ว'),(11,2,'2026-04-02','รอส่ง');
INSERT INTO order_items VALUES (9,10,4,95),(9,2,1,120),(10,1,3,250),(10,11,2,45),(11,4,20,60);
INSERT INTO employees VALUES (8,'ฝน','บัญชี',41000,1),(9,'กล้า','บัญชี',38000,8);
UPDATE products SET price = 275 WHERE id = 1;
`;
const HINTS = [
  [/no such table/, "ไม่มีตารางชื่อนี้ เช็กการสะกด"],
  [/no such column/, "ไม่มีคอลัมน์ชื่อนี้ ถ้าตั้งใจให้เป็นข้อความต้องใส่ '...' ครอบ"],
  [/ambiguous column/, "ชื่อคอลัมน์นี้มีหลายตาราง ให้ใส่ชื่อตารางนำหน้า เช่น customers.id"],
  [/misuse of aggregate/, "ใช้ COUNT, SUM, AVG ใน WHERE ไม่ได้ ให้ใช้ HAVING หลัง GROUP BY"],
  [/UNIQUE constraint/, "มีค่านี้อยู่แล้ว ห้ามซ้ำ"],
  [/NOT NULL constraint/, "คอลัมน์นี้ห้ามว่าง"],
  [/CHECK constraint/, "ค่านี้ผิดกฎ CHECK ที่ตารางตั้งไว้"],
  [/FOREIGN KEY constraint/, "อ้างถึงแถวที่ไม่มีอยู่ หรือกำลังลบแถวที่ตารางอื่นยังอ้างถึง"],
  [/syntax error|incomplete input|unrecognized token/, "เขียนผิดรูปแบบ เช็กลำดับคำสั่ง จุลภาค วงเล็บ และเครื่องหมายคำพูด"],
];

let SQL;
class Wrong extends Error {}
const explain = e => {
  const hint = HINTS.find(([test]) => test.test(e.message))?.[1];
  return e.message + (hint ? `\n\nคำแนะนำ: ${hint}` : "");
};

function open(more) {
  const db = new SQL.Database();
  db.run(SHOP);
  if (more) db.run(MORE);
  return db;
}

// รันทีละคำสั่ง เพื่อให้ยังเห็นผลของคำสั่งก่อนหน้าแม้คำสั่งหลังจะพัง
function execute(db, code) {
  const results = [];
  try {
    for (const statement of db.iterateStatements(code)) {
      const columns = statement.getColumnNames();
      const rows = [];
      let total = 0;
      while (statement.step()) if (total++ < 200) rows.push(statement.get());
      if (columns.length) results.push({ columns, rows, total });
      else if (/^\s*(--.*\s+)*(insert|update|delete|replace|with)/i.test(statement.getSQL())) results.push({ note: `สำเร็จ เปลี่ยนไป ${db.getRowsModified()} แถว` });
      else if (statement.getSQL().trim()) results.push({ note: "สำเร็จ" });
    }
    return { results, error: null };
  } catch (e) {
    return { results, error: explain(e) };
  }
}

const round = v => typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v;
const lineOf = row => row.map(v => v === null ? "NULL" : round(v)).join(" | ");
const tableText = ({ columns, rows }) => [columns.join(" | "), ...rows.slice(0, 12).map(lineOf), ...(rows.length > 12 ? ["..."] : [])].join("\n");

function grade(code, check) {
  const need = (condition, message) => { if (!condition) throw new Wrong(message); };
  const run = more => {
    const db = open(more);
    const { results, error } = execute(db, code);
    if (error) throw new Wrong(error);
    const tables = results.filter(r => r.columns);
    return { db, last: tables.at(-1), tables };
  };
  const compare = (got, want, ordered, note = "") => {
    need(got, "ยังไม่มีผลลัพธ์ ต้องจบด้วย SELECT");
    const key = t => { const lines = t.rows.map(lineOf); return (ordered ? lines : lines.sort()).join("\n"); };
    need(got.columns.length === want.columns.length && key(got) === key(want),
      `${note}ควรได้:\n${tableText(want)}\n\nแต่ได้:\n${tableText(got)}`);
  };
  // เทียบผล SELECT ตัวสุดท้ายกับคำสั่งอ้างอิง ทั้งข้อมูลที่เห็นและข้อมูลอีกชุด
  const match = (sql, { ordered = false, names = false } = {}) => {
    for (const more of [false, true]) {
      const got = run(more).last, want = execute(open(more), sql).results.at(-1);
      compare(got, want, ordered, more ? "กับข้อมูลที่เห็นถูกแล้ว แต่พอเปลี่ยนข้อมูลในร้านกลับผิด\n" : "");
      if (names) need(got.columns.join() === want.columns.join(), `ชื่อคอลัมน์ควรเป็น ${want.columns.join(", ")} แต่ได้ ${got.columns.join(", ")}`);
    }
  };
  // เทียบสภาพฐานข้อมูลหลังรัน กับหลังรันคำสั่งอ้างอิง
  const state = (query, reference) => {
    for (const more of [false, true]) {
      const mine = execute(run(more).db, query), other = open(more);
      const setup = execute(other, reference);
      if (setup.error) throw new Error(setup.error);
      if (mine.error) throw new Wrong(mine.error);
      compare(mine.results.at(-1), execute(other, query).results.at(-1), false, `ตรวจด้วย ${query}\n`);
    }
  };
  const rejects = (sql, message) => need(execute(run().db, sql).error, message);
  const accepts = (sql, message) => { const { error } = execute(run().db, sql); need(!error, `${message}\n${error}`); };
  const rows = sql => { const r = execute(run().db, sql); if (r.error) throw new Wrong(r.error); return r.results.at(-1).rows; };
  try {
    new Function("need", "match", "state", "rejects", "accepts", "rows", "run", "code", check)(need, match, state, rejects, accepts, rows, run, code);
    return { passed: true };
  } catch (e) {
    return e instanceof Wrong ? { passed: false, message: e.message } : { passed: false, error: String(e) };
  }
}

initSqlJs({ locateFile: file => SQLJS + file }).then(sql => {
  SQL = sql;
  onmessage = ({ data: { code, check } }) => postMessage(check ? grade(code, check) : execute(open(), code));
  postMessage("ready");
}).catch(e => postMessage("failed: " + e));
