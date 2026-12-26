title = "จับคู่ข้อมูล: dict และ set"

lesson = r"""
list หาของด้วย **ลำดับ** แต่ในชีวิตจริงเรามักหาด้วย **ชื่อ** เช่น หาเบอร์จากชื่อเพื่อน `dict` (dictionary) เก็บข้อมูลเป็นคู่ key กับ value เหมือนพจนานุกรมที่เปิดหาคำแล้วเจอความหมาย

## สร้างและใช้งาน
```python
player = {"name": "ก้อง", "level": 7, "hp": 120}
print(player["name"])
player["level"] = 8
player["guild"] = "มังกร"
del player["hp"]
print(player)
print(len(player))
```

- เขียน `{key: value}`
- `d[key] = ค่า` ถ้ามี key อยู่แล้วคือแก้ ถ้ายังไม่มีคือเพิ่ม
- key ห้ามซ้ำ และต้องเป็นค่าที่แก้ไม่ได้ เช่น ข้อความ ตัวเลข tuple

## เมื่อ key ไม่มีอยู่
```python error
prices = {"ไข่": 5}
print(prices["นม"])
```

ได้ `KeyError` ป้องกันได้สองวิธี

```python
prices = {"ไข่": 5}
print(prices.get("นม"))
print(prices.get("นม", 0))
if "ไข่" in prices:
    print("มีไข่ ราคา", prices["ไข่"])
```

`.get(key, ค่าสำรอง)` คืนค่าสำรองแทนการพัง (ไม่ใส่จะได้ `None`) ส่วน `in` กับ dict เช็กที่ **key** ไม่ใช่ value

## วนใน dict
```python
prices = {"ไข่": 5, "นม": 15, "ขนมปัง": 30}
for name, price in prices.items():
    print(f"{name} ราคา {price}")
print(list(prices.keys()))
print(sum(prices.values()))
```

- `for k in d` ได้ key
- `for k, v in d.items()` ได้ทั้งคู่
- ลำดับเป็นไปตามที่ใส่เข้าไป

## แบบแผน: นับจำนวน
กด **ดูทีละบรรทัด** แล้วดูว่า `count` เพิ่ม key ใหม่ตอนไหน และเพิ่มจำนวนตอนไหน

```python steps
votes = ["แมว", "หมา", "แมว", "นก", "แมว"]
count = {}
for v in votes:
    count[v] = count.get(v, 0) + 1
print(count)
```

บรรทัดสำคัญอ่านว่า "เอาจำนวนเดิม (ถ้ายังไม่มีให้เป็น 0) บวก 1" Python มีตัวช่วยสำเร็จรูปด้วย

```python
from collections import Counter
count = Counter("banana")
print(count)
print(count.most_common(1))
```

## แบบแผน: จัดกลุ่ม
```python
students = [("ก้อง", "ม.1"), ("มะลิ", "ม.2"), ("ต้น", "ม.1")]
rooms = {}
for name, room in students:
    rooms.setdefault(room, []).append(name)
print(rooms)
```

`setdefault(key, [])` คืนรายการของ key นั้น ถ้ายังไม่มีจะสร้างรายการว่างให้ก่อน

## ข้อมูลซ้อนกัน
ข้อมูลจริงมักเป็น dict และ list ซ้อนกัน เช่น ข้อมูลจากเว็บ

```python
shop = {
    "name": "ร้านป้าแดง",
    "items": [
        {"name": "ส้มตำ", "price": 50},
        {"name": "ไก่ย่าง", "price": 90},
    ],
}
print(shop["items"][0]["name"])
for item in shop["items"]:
    print(item["name"], item["price"])
```

อ่านทีละขั้น: `shop["items"]` ได้ list แล้ว `[0]` ได้ dict แล้ว `["name"]` ได้ข้อความ

## รวม dict
```python
default = {"sound": True, "lang": "th"}
user = {"lang": "en"}
print(default | user)
```

ตัวขวาชนะเมื่อ key ซ้ำ

## set: กลุ่มที่ไม่มีตัวซ้ำ
```python
a = {"แมว", "หมา", "นก"}
b = {"หมา", "ปลา"}
print(sorted(a & b))
print(sorted(a | b))
print(sorted(a - b))
print(len(set([1, 1, 2, 3, 3])))
```

| เครื่องหมาย | ความหมาย |
|---|---|
| `&` | อยู่ทั้งสองกลุ่ม |
| `-` | อยู่ในตัวซ้าย ไม่อยู่ในตัวขวา |
| `^` | อยู่กลุ่มเดียวเท่านั้น |

และเครื่องหมายขีดตั้งคือรวมทุกตัวจากทั้งสองกลุ่ม

- set ไม่มีลำดับ จึงหยิบด้วย `[0]` ไม่ได้
- เช็ก `in` เร็วมากแม้มีเป็นล้านตัว
- set ว่างต้องเขียน `set()` เพราะ `{}` คือ dict ว่าง

## เลือกใช้อะไรดี
| ต้องการ | ใช้ |
|---|---|
| เรียงลำดับ แก้ได้ | `list` |
| ชุดค่าที่ไม่เปลี่ยน | `tuple` |
| หาด้วยชื่อ | `dict` |
| ไม่เอาตัวซ้ำ หรือเช็กว่ามีไหม | `set` |

## สรุป
- `d.get(key, 0)` ปลอดภัยกว่า `d[key]` เมื่อไม่แน่ใจ
- วนคู่ด้วย `.items()`
- จำแบบแผนนับจำนวนและจัดกลุ่มให้ขึ้นใจ
"""

quiz = [
    ("`d = {\"a\": 1}` แล้ว `d.get(\"b\", 5)` ได้อะไร", "`5`", ["`None`", "`1`", "เกิด `KeyError`"], "ไม่มี key `b` จึงคืนค่าสำรอง"),
    ("`d = {\"x\": 1}` แล้ว `1 in d` ได้อะไร", "`False`", ["`True`", "`1`", "เกิด error"], "`in` เช็กที่ key ถ้าจะเช็ก value ใช้ `1 in d.values()`"),
    ("หลังรันโค้ดนี้ `d` คืออะไร\n```\nd = {\"a\": 1}\nd[\"a\"] = 2\nd[\"b\"] = 3\n```", '`{"a": 2, "b": 3}`', ['`{"a": 1, "a": 2, "b": 3}`', '`{"a": 1, "b": 3}`', "เกิด error"], "key เดิมถูกแก้ค่า key ใหม่ถูกเพิ่ม"),
    ("ข้อใดวนได้ทั้ง key และ value", "`for k, v in d.items():`", ["`for k, v in d:`", "`for k, v in d.keys():`", "`for k, v in d.values():`"], "`.items()` ให้คู่ (key, value)"),
    ("`len({1, 2, 2, 3, 3, 3})` ได้เท่าไร", "`3`", ["`6`", "`2`", "`1`"], "set ตัดตัวซ้ำ เหลือ 1, 2, 3"),
    ("สร้าง set ว่างอย่างไร", "`set()`", ["`{}`", "`[]`", "`()`"], "`{}` คือ dict ว่าง"),
    ("`{1, 2, 3} - {2, 5}` ได้อะไร", "`{1, 3}`", ["`{1, 3, 5}`", "`{2}`", "`{1, 2, 3, 5}`"], "เอาตัวซ้ายที่ไม่อยู่ในตัวขวา"),
]

tasks = [
    dict(
        title="นับคำ",
        ask="รับข้อความหนึ่งบรรทัด สร้าง dict ชื่อ `count` ที่นับว่าแต่ละคำ (คั่นด้วยเว้นวรรค) พบกี่ครั้ง ไม่สนตัวเล็กตัวใหญ่ เช่น `The cat the dog` ได้ `{'the': 2, 'cat': 1, 'dog': 1}`",
        start="text = input()\ncount = {}\n",
        stdin="The cat the dog",
        hint="วน `text.lower().split()` แล้ว `count[w] = count.get(w, 0) + 1`",
        solution="text = input()\ncount = {}\nfor w in text.lower().split():\n    count[w] = count.get(w, 0) + 1\nprint(count)",
        check='run("The cat the dog")\neq("count", {"the": 2, "cat": 1, "dog": 1})\nrun("a A a b")\neq("count", {"a": 3, "b": 1})',
    ),
    dict(
        title="คิดเงินตะกร้า",
        ask="มี `prices` และ `cart` (ชื่อของกับจำนวน) คำนวณ `total` และเก็บชื่อของที่ไม่มีราคาไว้ในรายการ `missing` โดยไม่ให้โปรแกรมพัง",
        start='prices = {"ไข่": 5, "นม": 15, "ขนมปัง": 30}\ncart = {"ไข่": 10, "ปลา": 1, "ขนมปัง": 2}\ntotal = 0\nmissing = []\n',
        hint="วน `cart.items()` แล้วเช็ก `if name in prices`",
        solution='prices = {"ไข่": 5, "นม": 15, "ขนมปัง": 30}\ncart = {"ไข่": 10, "ปลา": 1, "ขนมปัง": 2}\ntotal = 0\nmissing = []\nfor name, amount in cart.items():\n    if name in prices:\n        total += prices[name] * amount\n    else:\n        missing.append(name)\nprint(total, missing)',
        check='run()\neq("total", 110)\neq("missing", ["ปลา"])\nneed("110" not in code, "ให้คำนวณจาก dict อย่าพิมพ์คำตอบเอง")',
    ),
    dict(
        title="จัดกลุ่มตามห้อง",
        ask="จาก `students` สร้าง dict `average` ที่บอกคะแนนเฉลี่ยของแต่ละห้อง ผลคือ `{'A': 75.0, 'B': 90.0}`",
        start='students = [\n    {"name": "ก้อง", "room": "A", "score": 70},\n    {"name": "มะลิ", "room": "B", "score": 90},\n    {"name": "ต้น", "room": "A", "score": 80},\n]\n',
        hint="จัดกลุ่มคะแนนลง `groups` ด้วย `setdefault` ก่อน แล้ววนอีกรอบเพื่อหาค่าเฉลี่ย",
        solution='students = [\n    {"name": "ก้อง", "room": "A", "score": 70},\n    {"name": "มะลิ", "room": "B", "score": 90},\n    {"name": "ต้น", "room": "A", "score": 80},\n]\ngroups = {}\nfor s in students:\n    groups.setdefault(s["room"], []).append(s["score"])\naverage = {}\nfor room, scores in groups.items():\n    average[room] = sum(scores) / len(scores)\nprint(average)',
        check='run()\neq("average", {"A": 75.0, "B": 90.0})\nneed("for" in code, "ให้คำนวณจาก students ด้วยลูป")',
    ),
]
