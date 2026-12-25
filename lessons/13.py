title = "อ่านและเขียนไฟล์"

lesson = r"""
ตัวแปรหายไปเมื่อโปรแกรมจบ ถ้าอยากให้ข้อมูลอยู่ต่อ ต้องเขียนลงไฟล์ บทนี้ครอบคลุมไฟล์ข้อความ CSV และ JSON ซึ่งพอสำหรับงานส่วนใหญ่

> ตัวอย่างในหน้านี้รันในโฟลเดอร์ชั่วคราวที่ถูกลบหลังรันเสร็จ ทุกตัวอย่างจึงสร้างไฟล์ของตัวเองก่อนอ่าน

## เขียนแล้วอ่าน
```python
with open("note.txt", "w", encoding="utf-8") as f:
    f.write("บรรทัดแรก\n")
    f.write("บรรทัดสอง\n")

with open("note.txt", encoding="utf-8") as f:
    text = f.read()
print(text)
```

- `open(ชื่อ, โหมด)` เปิดไฟล์
- `with` ปิดไฟล์ให้อัตโนมัติ แม้เกิด error กลางทาง ใช้ทุกครั้ง
- `encoding="utf-8"` จำเป็นสำหรับภาษาไทย บน Windows ถ้าไม่ใส่ ตัวอักษรอาจเพี้ยนหรือพัง
- `write` ไม่ขึ้นบรรทัดใหม่ให้ ต้องใส่ `\n` เอง

| โหมด | ความหมาย |
|---|---|
| `"r"` | อ่าน (ค่าเริ่มต้น) ไม่มีไฟล์จะ error |
| `"w"` | เขียนใหม่ **ล้างของเดิมทิ้งทันที** |
| `"a"` | เขียนต่อท้าย |
| `"x"` | สร้างใหม่ ถ้ามีอยู่แล้วจะ error |

> ระวัง `"w"` ที่สุด แค่เปิดไฟล์ ข้อมูลเดิมก็หายแล้ว แม้ยังไม่ได้เขียนอะไร

## อ่านทีละบรรทัด
```python
with open("scores.txt", "w", encoding="utf-8") as f:
    f.write("ก้อง 80\nมะลิ 95\nต้น 60\n")

total = 0
with open("scores.txt", encoding="utf-8") as f:
    for line in f:
        name, score = line.split()
        total += int(score)
        print(name, score)
print("รวม", total)
```

วนบนไฟล์ได้ตรง ๆ ใช้หน่วยความจำน้อยแม้ไฟล์ใหญ่มาก แต่ละบรรทัดมี `\n` ติดท้าย ถ้าไม่ได้ใช้ `split()` ให้ตัดด้วย `.strip()`

## เขียนต่อท้าย
```python
for message in ["เปิดโปรแกรม", "ปิดโปรแกรม"]:
    with open("log.txt", "a", encoding="utf-8") as f:
        f.write(message + "\n")

with open("log.txt", encoding="utf-8") as f:
    print(f.read())
```

## ไฟล์ไม่มีอยู่
```python
try:
    with open("missing.txt", encoding="utf-8") as f:
        print(f.read())
except FileNotFoundError:
    print("ยังไม่มีไฟล์ เริ่มใหม่ด้วยข้อมูลว่าง")
```

## pathlib: จัดการที่อยู่ไฟล์
```python
from pathlib import Path

folder = Path("data")
folder.mkdir(exist_ok=True)
file = folder / "hello.txt"
file.write_text("สวัสดี", encoding="utf-8")

print(file.name, file.suffix, file.stem)
print(file.exists())
print(file.read_text(encoding="utf-8"))
for p in folder.glob("*.txt"):
    print("เจอ", p.name)
```

`/` ใช้ต่อที่อยู่ และ `glob` ค้นไฟล์ตามรูปแบบ ถ้าต้องเขียนที่อยู่ Windows เต็ม ให้ใส่ `r` ข้างหน้า เช่น `Path(r"C:\Users\me")` ไม่อย่างนั้น `\U` จะถูกตีความเป็นรหัสพิเศษ

## CSV: ตารางแบบข้อความ
Excel เปิดได้ ใช้โมดูล `csv` เพราะจัดการกรณีที่ข้อมูลมีจุลภาคอยู่ข้างในให้

```python
import csv

rows = [
    {"name": "ส้มตำ", "price": 50},
    {"name": "ข้าว, ไข่ดาว", "price": 40},
]
with open("menu.csv", "w", encoding="utf-8-sig", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=["name", "price"])
    writer.writeheader()
    writer.writerows(rows)

with open("menu.csv", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        print(row["name"], int(row["price"]) + 5)
```

- ค่าที่อ่านจาก CSV เป็น **ข้อความเสมอ** ต้องแปลงเอง
- `newline=""` กันบรรทัดว่างแทรกบน Windows
- `utf-8-sig` ทำให้ Excel แสดงภาษาไทยถูก

## JSON: เก็บ dict และ list ทั้งก้อน
```python
import json

save = {"name": "ก้อง", "level": 7, "items": ["ดาบ", "ยา"]}
with open("save.json", "w", encoding="utf-8") as f:
    json.dump(save, f, ensure_ascii=False, indent=2)

with open("save.json", encoding="utf-8") as f:
    loaded = json.load(f)
print(loaded["items"][0])
print(loaded == save)
```

- `dump` กับ `load` ทำงานกับไฟล์ ส่วน `dumps` กับ `loads` ทำงานกับข้อความ
- `ensure_ascii=False` ให้ภาษาไทยอ่านออกในไฟล์
- JSON เก็บได้แค่ dict, list, ข้อความ, ตัวเลข, จริงเท็จ และ None ส่วน tuple จะกลับมาเป็น list และ key ที่เป็นตัวเลขจะกลายเป็นข้อความ

## สรุป
- ใช้ `with open(..., encoding="utf-8")` ทุกครั้ง
- `"w"` ล้างของเดิม `"a"` ต่อท้าย
- ตารางใช้ CSV ข้อมูลซ้อนกันใช้ JSON
"""

quiz = [
    ("โหมดใดล้างข้อมูลเดิมในไฟล์", '`"w"`', ['`"a"`', '`"r"`', '`"x"`'], "`w` ล้างทันทีที่เปิด ส่วน `x` จะ error ถ้ามีไฟล์อยู่แล้ว"),
    ("ข้อดีหลักของ `with open(...)` คืออะไร", "ปิดไฟล์ให้เสมอ แม้เกิด error", ["อ่านเร็วขึ้น", "แปลงเป็นตัวเลขให้", "สร้างสำเนาสำรอง"], "ไม่ต้องเรียก `f.close()` เอง"),
    ("ทำไมต้องใส่ `encoding=\"utf-8\"`", "ให้ภาษาไทยไม่เพี้ยนไม่ว่ารันบนเครื่องไหน", ["ทำให้ไฟล์เล็กลง", "เข้ารหัสลับไฟล์", "บังคับโดย Python เสมอ"], "ค่าเริ่มต้นขึ้นกับระบบ และบน Windows มักไม่ใช่ UTF-8"),
    ("อ่าน `price` จาก CSV ได้ชนิดใด", "`str`", ["`int`", "`float`", "แล้วแต่ค่า"], "CSV เป็นข้อความล้วน ต้องแปลงเอง"),
    ("แปลง dict เป็นข้อความ JSON ใช้อะไร", "`json.dumps(d)`", ["`json.loads(d)`", "`json.load(d)`", "`json.read(d)`"], "s ท้ายชื่อคือ string ส่วน dump คือส่งออก"),
    ("เขียน tuple `(1, 2)` ลง JSON แล้วอ่านกลับ ได้อะไร", "`[1, 2]`", ["`(1, 2)`", '`"(1, 2)"`', "เกิด error"], "JSON ไม่มี tuple จึงกลายเป็น list"),
    ("เพิ่มบรรทัดลงไฟล์ log โดยไม่ลบของเดิม ใช้โหมดใด", '`"a"`', ['`"w"`', '`"r"`', '`"l"`'], "a คือ append ต่อท้าย"),
]

tasks = [
    dict(
        title="นับบรรทัดและคำ",
        ask="เขียน `count_file(path)` ที่คืน `(จำนวนบรรทัดที่ไม่ว่าง, จำนวนคำทั้งหมด)` ของไฟล์ข้อความ UTF-8 คำคั่นด้วยช่องว่าง",
        start="def count_file(path):\n    pass\n",
        hint="วนทีละบรรทัด `words = line.split()` ถ้า `words` ไม่ว่างจึงนับบรรทัด และบวก `len(words)`",
        solution='def count_file(path):\n    lines = 0\n    total = 0\n    with open(path, encoding="utf-8") as f:\n        for line in f:\n            words = line.split()\n            if words:\n                lines += 1\n                total += len(words)\n    return lines, total',
        check='''run()
from pathlib import Path
Path("a.txt").write_text("แมว กิน ปลา\\n\\nหมา นอน\\n   \\nจบ", encoding="utf-8")
Path("b.txt").write_text("", encoding="utf-8")
eq("count_file('a.txt')", (3, 6))
eq("count_file('b.txt')", (0, 0))''',
    ),
    dict(
        title="เซฟเกม",
        ask="""เขียนสองฟังก์ชัน

- `save(path, data)` เขียน dict ลงไฟล์ JSON โดยภาษาไทยต้องอ่านออกในไฟล์
- `load(path)` อ่านกลับมา ถ้าไม่มีไฟล์ให้คืน `{"level": 1}`""",
        start="import json\n\ndef save(path, data):\n    pass\n\ndef load(path):\n    pass\n",
        hint="`json.dump(data, f, ensure_ascii=False)` และจับ `FileNotFoundError` ใน `load`",
        solution='import json\n\ndef save(path, data):\n    with open(path, "w", encoding="utf-8") as f:\n        json.dump(data, f, ensure_ascii=False, indent=2)\n\ndef load(path):\n    try:\n        with open(path, encoding="utf-8") as f:\n            return json.load(f)\n    except FileNotFoundError:\n        return {"level": 1}',
        check='''run()
from pathlib import Path
eq("load('none.json')", {"level": 1})
val("save('s.json', {'name': 'ก้อง', 'level': 5})")
need(Path("s.json").exists(), "save ต้องสร้างไฟล์")
need("ก้อง" in Path("s.json").read_text(encoding="utf-8"), "ภาษาไทยในไฟล์ต้องอ่านออก ใช้ ensure_ascii=False และ encoding='utf-8'")
eq("load('s.json')", {"name": "ก้อง", "level": 5})''',
    ),
    dict(
        title="สรุปยอดขายจาก CSV",
        ask="ไฟล์ CSV มีหัวตาราง `item,amount,price` เขียน `sales(path)` ที่คืน dict ชื่อสินค้ากับยอดเงินรวม (`amount` × `price` เป็นจำนวนเต็ม) สินค้าเดียวกันอาจมีหลายแถว",
        start="import csv\n\ndef sales(path):\n    pass\n",
        hint="ใช้ `csv.DictReader` แปลงด้วย `int()` แล้วสะสมแบบ `result.get(item, 0) + ...`",
        solution='import csv\n\ndef sales(path):\n    result = {}\n    with open(path, encoding="utf-8", newline="") as f:\n        for row in csv.DictReader(f):\n            money = int(row["amount"]) * int(row["price"])\n            result[row["item"]] = result.get(row["item"], 0) + money\n    return result',
        check='''run()
from pathlib import Path
Path("s.csv").write_text('item,amount,price\\nไข่,10,5\\nนม,2,15\\nไข่,4,5\\n"ข้าว, ไข่ดาว",1,40\\n', encoding="utf-8")
eq("sales('s.csv')", {"ไข่": 70, "นม": 30, "ข้าว, ไข่ดาว": 40})''',
    ),
]
