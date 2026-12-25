title = "ฐานข้อมูล ข้อมูลจากเว็บ และโปรเจกต์จบ"

lesson = r"""
บทสุดท้ายรวมทุกอย่างเข้าด้วยกัน: เก็บข้อมูลจริงในฐานข้อมูล ดึงข้อมูลจากอินเทอร์เน็ต แล้วสร้างแอปบันทึกรายจ่ายของคุณเอง

## ทำไมต้องใช้ฐานข้อมูล
JSON ต้องอ่านและเขียนทั้งไฟล์ทุกครั้ง พอข้อมูลเยอะขึ้น หรืออยากค้นเฉพาะบางส่วน ฐานข้อมูลเหมาะกว่า `sqlite3` มากับ Python เก็บทั้งฐานข้อมูลในไฟล์เดียว

## สร้างตารางและเพิ่มข้อมูล
```python
import sqlite3

db = sqlite3.connect("shop.db")
db.execute("CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL)")
with db:
    db.execute("INSERT INTO items (name, price) VALUES (?, ?)", ("ไข่", 5))
    db.executemany("INSERT INTO items (name, price) VALUES (?, ?)", [("นม", 15), ("เนื้อ", 200)])

for row in db.execute("SELECT id, name, price FROM items WHERE price > ? ORDER BY price DESC", (10,)):
    print(row)
db.close()
```

- ภาษาที่อยู่ในข้อความคือ SQL ใช้สั่งฐานข้อมูล
- `with db:` บันทึก (commit) ให้เมื่อจบ และยกเลิกทั้งก้อนถ้าเกิด error ข้อมูลจึงไม่ค้างครึ่ง ๆ กลาง ๆ
- `with db:` ไม่ได้ปิดฐานข้อมูล ต้อง `db.close()` เอง
- `(10,)` คือ tuple ตัวเดียว อย่าลืม `,`

| คำสั่ง SQL | ทำอะไร |
|---|---|
| `SELECT ... FROM ... WHERE` | อ่าน |
| `INSERT INTO` | เพิ่ม |
| `UPDATE ... SET ... WHERE` | แก้ |
| `DELETE FROM ... WHERE` | ลบ |

> `UPDATE` หรือ `DELETE` ที่ลืม `WHERE` จะมีผลกับทุกแถว

## กฎเหล็ก: ใช้ ? เสมอ
อย่าเอาค่าจากผู้ใช้ไปต่อในข้อความ SQL เพราะเขาแทรกคำสั่งเข้ามาได้ (SQL injection)

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (name TEXT, secret TEXT)")
db.executemany("INSERT INTO users VALUES (?, ?)", [("mali", "1111"), ("kong", "2222")])

typed = "x' OR '1'='1"
print("แบบผิด:", db.execute(f"SELECT * FROM users WHERE name = '{typed}'").fetchall())
print("แบบถูก:", db.execute("SELECT * FROM users WHERE name = ?", (typed,)).fetchall())
```

แบบผิดได้ข้อมูลลับของทุกคนออกมา ส่วน `?` ถือว่าค่านั้นเป็นข้อมูลล้วน ๆ (`:memory:` คือฐานข้อมูลชั่วคราวในหน่วยความจำ เหมาะกับการทดสอบ)

## สรุปข้อมูลด้วย SQL
```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE sales (item TEXT, money INTEGER)")
db.executemany("INSERT INTO sales VALUES (?, ?)", [("ไข่", 50), ("นม", 30), ("ไข่", 20)])

print(db.execute("SELECT COUNT(*), SUM(money) FROM sales").fetchone())
for item, total in db.execute("SELECT item, SUM(money) FROM sales GROUP BY item ORDER BY SUM(money) DESC"):
    print(item, total)
```

`fetchone()` ได้แถวเดียว `fetchall()` ได้ทุกแถวเป็นรายการ `GROUP BY` จัดกลุ่มเหมือนที่ทำด้วย dict ในบทที่ 10

## ดึงข้อมูลจากเว็บ (API)
API คือที่อยู่เว็บที่ส่งข้อมูลให้โปรแกรม มักเป็น JSON โครงของโค้ดที่ใช้จริงเป็นแบบนี้

```
import json
from urllib.request import urlopen
from urllib.error import URLError

def get_json(url):
    try:
        with urlopen(url, timeout=10) as reply:
            return json.load(reply)
    except URLError as e:
        print("ต่อเน็ตไม่ได้:", e)
        return None
```

- ใส่ `timeout` เสมอ ไม่อย่างนั้นอาจค้างไม่รู้จบ
- เน็ตพังได้ตลอด ต้องเตรียมรับ
- อ่านกติกาของเว็บนั้น และอย่ายิงถี่เกินไป
- งานจริงคนนิยมใช้ไลบรารี `requests` หรือ `httpx`

สิ่งที่ได้มาคือ dict และ list ธรรมดา ใช้ความรู้เดิมได้เลย ข้อมูลจากเว็บอาจขาดบางช่อง จึงใช้ `.get()`

```python
import json
reply = '{"city": "เชียงใหม่", "days": [{"temp": 18}, {"temp": 21}, {"wind": 5}]}'
data = json.loads(reply)
temps = [d["temp"] for d in data["days"] if "temp" in d]
print(data["city"], sum(temps) / len(temps))
print(data.get("country", "ไม่ระบุ"))
```

## วางแผนก่อนเขียนโปรเจกต์
1. **เขียนว่าผู้ใช้ทำอะไรได้บ้าง** เป็นประโยคสั้น ๆ
2. **เลือกหน้าตาข้อมูล** มีตารางอะไร ช่องอะไร
3. **แยกชั้น** ส่วนเก็บข้อมูล ส่วนคิด ส่วนคุยกับผู้ใช้
4. **ทำทีละอย่างให้ใช้ได้จริง** แล้วค่อยเพิ่ม
5. **ทดสอบทุกส่วนที่คิดคำนวณ**

## ตัวอย่างโปรเจกต์: สมุดโน้ต
```python
import sqlite3

class NoteBook:
    def __init__(self, path=":memory:"):
        self.db = sqlite3.connect(path)
        self.db.execute("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, text TEXT NOT NULL)")

    def add(self, text):
        if not text.strip():
            raise ValueError("โน้ตว่างเปล่า")
        with self.db:
            return self.db.execute("INSERT INTO notes (text) VALUES (?)", (text,)).lastrowid

    def search(self, word):
        rows = self.db.execute("SELECT text FROM notes WHERE text LIKE ? ORDER BY id", (f"%{word}%",))
        return [text for (text,) in rows]

    def delete(self, note_id):
        with self.db:
            return self.db.execute("DELETE FROM notes WHERE id = ?", (note_id,)).rowcount > 0

book = NoteBook()
first = book.add("ซื้อไข่")
book.add("ซื้อนม")
print(book.search("ซื้อ"))
print(book.delete(first), book.delete(999))
print(book.search(""))
```

`lastrowid` คือเลขแถวที่เพิ่ง เพิ่ม `rowcount` คือจำนวนแถวที่ถูกกระทบ ใช้เช็กว่าลบได้จริงไหม

โจทย์ท้ายบทคือโปรเจกต์จบ แบ่งเป็น 3 ขั้นที่ต่อยอดกัน ทำเสร็จแล้วให้คัดลอกไปบันทึกเป็นไฟล์ `.py` ของคุณเอง เปลี่ยน `:memory:` เป็นชื่อไฟล์จริง แล้วใช้งานได้เลย

## ไปต่อทางไหนดี
คุณมีพื้นฐานครบสำหรับเริ่มสายใดก็ได้แล้ว 100% ของคอร์สนี้คือจบพื้นฐานอย่างแน่น ความชำนาญมาจากการทำโปรเจกต์จริง

| อยากทำ | เรียนต่อ |
|---|---|
| วิเคราะห์ข้อมูล | `pandas`, `matplotlib` |
| เว็บและ API | `fastapi` หรือ `django`, HTML |
| งานอัตโนมัติ | `openpyxl`, `playwright` |
| AI | `numpy`, `scikit-learn`, แล้วจึง `pytorch` |
| โปรแกรมหน้าต่าง | `tkinter`, `PySide6` |
| งานพร้อมกันหลายอย่าง | `asyncio`, `threading` |

เลือกสิ่งที่คุณอยากใช้เองหนึ่งอย่าง แล้วเริ่มทำให้เล็กที่สุดที่ใช้งานได้

## สรุป
- ใช้ `?` ส่งค่าให้ SQL เสมอ
- เขียนข้อมูลใน `with db:`
- แยกส่วนเก็บ คิด และแสดงผล
"""

quiz = [
    ("ทำไมต้องใช้ `?` แทนการต่อข้อความใน SQL", "กันผู้ใช้แทรกคำสั่ง SQL", ["ทำให้ภาษาไทยไม่เพี้ยน", "บังคับโดยไวยากรณ์ SQL", "ทำให้ตารางเล็กลง"], "ค่าที่ส่งผ่าน `?` ถูกมองเป็นข้อมูลล้วน"),
    ("`with db:` ของ sqlite3 ทำอะไร", "บันทึกเมื่อสำเร็จ ยกเลิกเมื่อเกิด error", ["เปิดและปิดฐานข้อมูล", "ล็อกไม่ให้คนอื่นอ่าน", "ลบข้อมูลชั่วคราว"], "ยังต้อง `db.close()` เอง"),
    ("`DELETE FROM items` ที่ไม่มี `WHERE` ทำอะไร", "ลบทุกแถวในตาราง", ["เกิด error", "ลบแถวแรก", "ลบตารางทิ้ง"], "ตารางยังอยู่ แต่ว่างเปล่า"),
    ("ส่งค่าเดียวให้ `?` ต้องเขียนอย่างไร", "`(name,)`", ["`(name)`", "`name`", "`{name}`"], "ต้องเป็นชุดข้อมูล `(name)` เฉย ๆ คือตัวแปรธรรมดา"),
    ("ทำไมต้องใส่ `timeout` ตอนเรียกเว็บ", "กันโปรแกรมค้างเมื่ออีกฝั่งไม่ตอบ", ["ทำให้เน็ตเร็วขึ้น", "กันไวรัส", "เว็บทุกแห่งบังคับ"], "เน็ตอาจเงียบไปเฉย ๆ โดยไม่แจ้ง error"),
    ("`SELECT item, SUM(money) FROM sales GROUP BY item` ให้อะไร", "ยอดรวมแยกตามสินค้า", ["ยอดรวมทั้งหมดแถวเดียว", "ทุกแถวเรียงตามสินค้า", "จำนวนสินค้า"], "`GROUP BY` ทำให้รวมแยกเป็นกลุ่ม"),
    ("เริ่มโปรเจกต์ใหม่ควรทำอะไรก่อน", "เขียนว่าผู้ใช้ทำอะไรได้บ้าง แล้วทำส่วนเล็กที่สุดให้ใช้ได้", ["เขียนทุกฟีเจอร์พร้อมกัน", "เลือกสีหน้าจอ", "ติดตั้งไลบรารีให้มากที่สุด"], "ของเล็กที่ใช้ได้จริงบอกทิศทางต่อไปได้ดีที่สุด"),
]

_base = '''import sqlite3

class Expenses:
    def __init__(self, path=":memory:"):
        self.db = sqlite3.connect(path)
        self.db.execute(
            "CREATE TABLE IF NOT EXISTS expenses ("
            "id INTEGER PRIMARY KEY, day TEXT NOT NULL, category TEXT NOT NULL, amount INTEGER NOT NULL)"
        )

    def add(self, day, category, amount):
        if amount <= 0:
            raise ValueError("จำนวนเงินต้องมากกว่า 0")
        with self.db:
            sql = "INSERT INTO expenses (day, category, amount) VALUES (?, ?, ?)"
            return self.db.execute(sql, (day, category, amount)).lastrowid

    def total(self):
        return self.db.execute("SELECT SUM(amount) FROM expenses").fetchone()[0] or 0
'''

_reports = '''
    def by_category(self):
        sql = "SELECT category, SUM(amount) FROM expenses GROUP BY category"
        return dict(self.db.execute(sql))

    def month(self, prefix):
        sql = "SELECT day, category, amount FROM expenses WHERE day LIKE ? ORDER BY day, id"
        return self.db.execute(sql, (prefix + "%",)).fetchall()

    def delete(self, expense_id):
        with self.db:
            return self.db.execute("DELETE FROM expenses WHERE id = ?", (expense_id,)).rowcount > 0
'''

tasks = [
    dict(
        title="โปรเจกต์จบ ขั้นที่ 1: เก็บข้อมูล",
        ask="""สร้างคลาส `Expenses(path=":memory:")` ที่เก็บรายจ่ายใน SQLite

- `add(day, category, amount)` เพิ่มรายการ คืน id ของแถวใหม่ `day` เป็นข้อความแบบ `2026-12-25` และ `amount` เป็นจำนวนเต็ม ถ้าไม่มากกว่า 0 ให้ `raise ValueError`
- `total()` คืนยอดรวม ถ้ายังไม่มีรายการให้คืน `0`

ข้อมูลต้องยังอยู่เมื่อเปิดไฟล์เดิมใหม่""",
        start='import sqlite3\n\nclass Expenses:\n    def __init__(self, path=":memory:"):\n        self.db = sqlite3.connect(path)\n',
        hint="ดูโครงจาก `NoteBook` ในบทเรียน ส่วน `SUM` ของตารางว่างได้ `None` จึงเขียน `... or 0`",
        solution=_base,
        check='''run()
E = val("Expenses")
e = E()
need(e.total() == 0, f"ยังไม่มีรายการ total ต้องเป็น 0 แต่ได้ {e.total()!r}")
a, b = e.add("2026-12-25", "อาหาร", 120), e.add("2026-12-26", "it's me", 80)
need(isinstance(a, int) and a != b, f"add ต้องคืน id ที่ไม่ซ้ำกัน แต่ได้ {a!r}, {b!r}")
need(e.total() == 200, f"total ควรเป็น 200 แต่ได้ {e.total()!r}")
for bad in (0, -5):
    try:
        e.add("2026-12-25", "ผิด", bad)
    except ValueError:
        pass
    else:
        need(False, f"amount เป็น {bad} ต้อง raise ValueError")
need(e.total() == 200, "รายการที่ผิดต้องไม่ถูกบันทึก")
E("money.db").add("2026-01-01", "รถ", 40)
need(E("money.db").total() == 40, "เปิดไฟล์เดิมใหม่แล้วข้อมูลหาย ต้องเขียนใน with self.db: และใช้ CREATE TABLE IF NOT EXISTS")''',
    ),
    dict(
        title="โปรเจกต์จบ ขั้นที่ 2: รายงาน",
        ask="""ต่อจากขั้นที่ 1 (โค้ดตั้งต้นมีให้แล้ว) เพิ่ม 3 method

- `by_category()` คืน dict หมวดกับยอดรวม
- `month(prefix)` รับ `"2026-12"` คืนรายการ tuple `(day, category, amount)` ของเดือนนั้น เรียงตามวัน
- `delete(expense_id)` คืน `True` ถ้าลบได้ `False` ถ้าไม่มี id นั้น""",
        start=_base + "\n    # เพิ่ม by_category, month, delete ตรงนี้\n",
        hint='`dict(self.db.execute(...))` แปลงคู่เป็น dict ได้เลย ส่วนเดือนใช้ `WHERE day LIKE ?` กับค่า `prefix + "%"`',
        solution=_base + _reports,
        check='''run()
e = val("Expenses()")
need(e.by_category() == {}, "ยังไม่มีรายการ by_category ต้องเป็น dict ว่าง")
x = e.add("2026-12-26", "อาหาร", 80)
e.add("2026-12-25", "รถ", 40)
e.add("2026-11-30", "อาหาร", 100)
need(e.by_category() == {"อาหาร": 180, "รถ": 40}, f"by_category ได้ {e.by_category()}")
want = [("2026-12-25", "รถ", 40), ("2026-12-26", "อาหาร", 80)]
need(e.month("2026-12") == want, f"month('2026-12') ควรได้ {want} แต่ได้ {e.month('2026-12')}")
need(e.month("2020-01") == [], "เดือนที่ไม่มีรายการต้องได้รายการว่าง")
need(e.delete(x) is True and e.total() == 140, "delete ต้องลบแถวและคืน True")
need(e.delete(x) is False, "ลบ id ที่ไม่มีแล้วต้องคืน False")''',
    ),
    dict(
        title="โปรเจกต์จบ ขั้นที่ 3: คุยกับผู้ใช้",
        ask="""ต่อเป็นแอปที่ใช้งานได้จริง เขียน `main()` ที่รับคำสั่งทีละบรรทัดด้วย `input()` จนกว่าจะพิมพ์ `ออก`

- `เพิ่ม 2026-12-25 อาหาร 120` พิมพ์ `บันทึกแล้ว #1` (เลขคือ id)
- `สรุป` พิมพ์แต่ละหมวดเรียงยอดมากไปน้อย เช่น `อาหาร 120` แล้วปิดท้ายด้วย `รวม 120`
- `ลบ 1` พิมพ์ `ลบแล้ว` หรือ `ไม่พบ`
- คำสั่งอื่น หรือข้อมูลผิดรูปแบบ พิมพ์ `คำสั่งไม่ถูกต้อง` แล้วทำงานต่อ ห้ามพัง

เรียก `main()` ไว้ท้ายไฟล์""",
        start=_base + _reports + '''

def main():
    book = Expenses()
    while True:
        line = input("> ")
        if line == "ออก":
            break
        # จัดการคำสั่งตรงนี้


if __name__ == "__main__":
    main()
''',
        stdin="เพิ่ม 2026-12-25 อาหาร 120\nเพิ่ม 2026-12-25 รถ 300\nเพิ่ม วันนี้ อาหาร ฟรี\nสรุป\nลบ 1\nลบ 99\nออก",
        hint="ใช้ `match line.split():` กับ `case [\"เพิ่ม\", day, category, amount]:` แล้วครอบทั้งก้อนด้วย `try` จับ `ValueError` ซึ่งครอบคลุมทั้ง `int()` ที่แปลงไม่ได้และยอดติดลบ",
        solution=_base + _reports + '''

def show_summary(book):
    totals = book.by_category()
    for category in sorted(totals, key=totals.get, reverse=True):
        print(category, totals[category])
    print("รวม", book.total())


def main():
    book = Expenses()
    while True:
        line = input("> ")
        if line == "ออก":
            break
        try:
            match line.split():
                case ["เพิ่ม", day, category, amount]:
                    print(f"บันทึกแล้ว #{book.add(day, category, int(amount))}")
                case ["สรุป"]:
                    show_summary(book)
                case ["ลบ", expense_id]:
                    print("ลบแล้ว" if book.delete(int(expense_id)) else "ไม่พบ")
                case _:
                    print("คำสั่งไม่ถูกต้อง")
        except ValueError:
            print("คำสั่งไม่ถูกต้อง")


if __name__ == "__main__":
    main()
''',
        check='''def talk(*lines):
    return run(*lines, "ออก").replace("> ", "")
same(talk("เพิ่ม 2026-12-25 อาหาร 120", "เพิ่ม 2026-12-25 รถ 300", "เพิ่ม 2026-12-26 อาหาร 30", "สรุป"),
     "บันทึกแล้ว #1\\nบันทึกแล้ว #2\\nบันทึกแล้ว #3\\nรถ 300\\nอาหาร 150\\nรวม 450")
same(talk("เพิ่ม 2026-12-25 ก 5", "ลบ 1", "ลบ 1", "สรุป"), "บันทึกแล้ว #1\\nลบแล้ว\\nไม่พบ\\nรวม 0")
bad = "คำสั่งไม่ถูกต้อง"
same(talk("เต้น", "เพิ่ม 2026-12-25 ก ฟรี", "เพิ่ม 2026-12-25 ก -5", "ลบ x", "ลบ", ""), "\\n".join([bad] * 6))''',
    ),
]
