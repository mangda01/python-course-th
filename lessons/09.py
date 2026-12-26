title = "เก็บของเป็นรายการ: list และ tuple"

lesson = r"""
ถ้ามีคะแนนนักเรียน 40 คน คงไม่อยากสร้างตัวแปร 40 ตัว `list` คือกล่องใบเดียวที่เก็บของหลายชิ้นเรียงลำดับ เพิ่ม ลบ แก้ได้ตลอด

## สร้างและหยิบ
ใช้ `[ ]` คั่นด้วย `,` ตำแหน่งและ slice ใช้กฎเดียวกับข้อความ

```python
fruits = ["ส้ม", "กล้วย", "มะม่วง", "องุ่น"]
print(fruits[0])
print(fruits[-1])
print(fruits[1:3])
print(len(fruits))
print("ส้ม" in fruits)
```

## แก้ เพิ่ม ลบ
ต่างจากข้อความตรงที่ list **แก้ตัวเดิมได้**

กด **ดูทีละบรรทัด** แล้วดูว่าของในกล่องเลื่อนตำแหน่งอย่างไร

```python steps
todo = ["ล้างจาน", "ซักผ้า"]
todo[0] = "ล้างรถ"
todo.append("ซื้อของ")
todo.insert(0, "ตื่นนอน")
print(todo)
todo.remove("ซักผ้า")
last = todo.pop()
print(last)
print(todo)
```

| คำสั่ง | ทำอะไร |
|---|---|
| `.append(x)` | เพิ่มท้าย |
| `.insert(i, x)` | แทรกที่ตำแหน่ง i |
| `.extend(รายการ)` | เอาอีกรายการมาต่อท้าย |
| `.remove(x)` | ลบตัวแรกที่เท่ากับ x ไม่เจอจะ error |
| `.pop()` `.pop(i)` | หยิบออกและคืนค่า |
| `del a[i]` | ลบตามตำแหน่ง |
| `.index(x)` | หาตำแหน่ง |
| `.count(x)` | นับจำนวน |

## เรียงลำดับ
```python
scores = [70, 95, 40, 88]
print(sorted(scores))
print(sorted(scores, reverse=True))
print(scores)
scores.sort()
print(scores)
```

- `sorted(a)` คืนรายการใหม่ ของเดิมไม่เปลี่ยน
- `a.sort()` เรียงของเดิม และคืน `None`

> กับดัก: `scores = scores.sort()` ทำให้ `scores` กลายเป็น `None`

## คำนวณทั้งรายการ
```python
scores = [70, 95, 40, 88]
print(sum(scores), max(scores), min(scores))
print(sum(scores) / len(scores))
```

ถ้ารายการว่าง `max([])` และการหารด้วย `len` จะพัง ควรเช็กก่อนด้วย `if scores:`

## สร้างรายการใหม่จากรายการเดิม
แบบแผนคือ เริ่มจากรายการว่าง แล้ว `append` เฉพาะที่ต้องการ

```python
scores = [70, 95, 40, 88]
passed = []
for s in scores:
    if s >= 50:
        passed.append(s)
print(passed)
```

> อย่าลบสมาชิกจากรายการที่กำลังวนอยู่ จะข้ามบางตัวโดยไม่รู้ตัว ให้สร้างรายการใหม่แทน

## สองชื่อ รายการเดียวกัน
เรื่องนี้ทำให้คนงงมากที่สุดเรื่องหนึ่ง

```python
a = [1, 2, 3]
b = a
b.append(4)
print(a)

c = a.copy()
c.append(99)
print(a)
print(c)
```

`b = a` ไม่ได้คัดลอก แค่ติดป้ายชื่ออีกอันบนกล่องเดิม แก้ผ่านชื่อไหนก็เห็นทั้งคู่ ถ้าต้องการสำเนาให้ใช้ `.copy()` หรือ `a[:]`

## รายการซ้อนรายการ (ตาราง)
```python
grid = [
    [1, 2, 3],
    [4, 5, 6],
]
print(grid[1][2])
for row in grid:
    print(sum(row))
```

`grid[1][2]` อ่านว่า แถวที่ 1 แล้วคอลัมน์ที่ 2 ส่วน `.copy()` คัดลอกแค่ชั้นนอก ถ้ามีรายการซ้อน ให้ใช้ `copy.deepcopy()`

## tuple: รายการที่แก้ไม่ได้
ใช้ `( )` เหมาะกับข้อมูลที่เป็นชุดเดียวกันและไม่ควรเปลี่ยน เช่น พิกัด

```python
point = (10, 20)
x, y = point
print(x, y)
one = (5,)
print(type(one))
```

tuple ที่มีสมาชิกเดียวต้องมี `,` ต่อท้าย การแตกค่าแบบ `x, y = point` เรียกว่า unpacking และใช้ `*` รับส่วนที่เหลือได้

```python
first, *rest = [1, 2, 3, 4]
print(first)
print(rest)
```

## สรุป
- list แก้ได้ tuple แก้ไม่ได้
- `sorted()` คืนของใหม่ `.sort()` แก้ของเดิม
- `b = a` ไม่ใช่การคัดลอก ใช้ `a.copy()`
"""

quiz = [
    ("`a = [10, 20, 30]` แล้ว `a[1]` คืออะไร", "`20`", ["`10`", "`30`", "`[10]`"], "ตำแหน่งเริ่มที่ 0"),
    ("โค้ดนี้พิมพ์อะไร\n```\na = [1, 2]\nb = a\nb.append(3)\nprint(a)\n```", "`[1, 2, 3]`", ["`[1, 2]`", "`[3]`", "เกิด error"], "`a` กับ `b` คือรายการเดียวกัน"),
    ("หลัง `x = [3, 1, 2].sort()` ค่า `x` คืออะไร", "`None`", ["`[1, 2, 3]`", "`[3, 1, 2]`", "เกิด error"], "`.sort()` เรียงของเดิมและคืน `None` ถ้าอยากได้ผลให้ใช้ `sorted()`"),
    ("ข้อใดเพิ่ม `5` ท้ายรายการ `a`", "`a.append(5)`", ["`a.add(5)`", "`a[len(a)] = 5`", "`a.insert(5)`"], "`a[len(a)]` เกิน จึงเป็น IndexError ส่วน `.add` เป็นของ set"),
    ("tuple ต่างจาก list อย่างไร", "แก้ไขสมาชิกไม่ได้", ["เก็บได้แค่ตัวเลข", "ไม่มีลำดับ", "วนด้วย `for` ไม่ได้"], "tuple มีลำดับ วนได้ แต่เปลี่ยนสมาชิกไม่ได้"),
    ("`a = [5, 6, 7, 8]` แล้ว `a[1:3]` คืออะไร", "`[6, 7]`", ["`[5, 6, 7]`", "`[6, 7, 8]`", "`[6]`"], "ตำแหน่ง 1 และ 2 ไม่รวม 3"),
    ("หลัง `first, *rest = [9, 8, 7]` ค่า `rest` คืออะไร", "`[8, 7]`", ["`8`", "`[9, 8, 7]`", "`(8, 7)`"], "`*rest` รับที่เหลือทั้งหมดเป็น list"),
]

tasks = [
    dict(
        title="สรุปคะแนน",
        ask="""จาก `scores` ที่ให้ สร้าง 3 ตัวแปร

- `average` ค่าเฉลี่ย
- `top3` รายการ 3 คะแนนสูงสุด เรียงมากไปน้อย
- `failed` รายการคะแนนที่ต่ำกว่า 50 ตามลำดับเดิม

`scores` เองต้องไม่เปลี่ยน""",
        start="scores = [72, 45, 90, 38, 66, 81]\n",
        hint="`top3 = sorted(scores, reverse=True)[:3]` ส่วน `failed` ใช้รายการว่างกับ `append`",
        solution="scores = [72, 45, 90, 38, 66, 81]\naverage = sum(scores) / len(scores)\ntop3 = sorted(scores, reverse=True)[:3]\nfailed = []\nfor s in scores:\n    if s < 50:\n        failed.append(s)\nprint(average, top3, failed)",
        check='run()\neq("scores", [72, 45, 90, 38, 66, 81])\neq("average", 392 / 6)\neq("top3", [90, 81, 72])\neq("failed", [45, 38])',
    ),
    dict(
        title="ตัดตัวซ้ำโดยรักษาลำดับ",
        ask="จาก `items` สร้าง `unique` ที่ตัดตัวซ้ำออก แต่ยังเรียงตามที่พบครั้งแรก ผลคือ `['b', 'a', 'c']`",
        start='items = ["b", "a", "b", "c", "a"]\nunique = []\n',
        hint="วนทีละตัว ถ้า `item not in unique` ค่อย `append`",
        solution='items = ["b", "a", "b", "c", "a"]\nunique = []\nfor item in items:\n    if item not in unique:\n        unique.append(item)\nprint(unique)',
        check='run()\neq("unique", ["b", "a", "c"])\neq("items", ["b", "a", "b", "c", "a"])\nneed("for" in code or "fromkeys" in code, "ให้คำนวณจาก items อย่าพิมพ์คำตอบเอง")',
    ),
    dict(
        title="รายการซื้อของ",
        ask="""รับคำสั่งทีละบรรทัดจนกว่าจะได้ `จบ`

- `เพิ่ม ไข่` เพิ่มของลงรายการ
- `ลบ ไข่` ลบออก ถ้าไม่มีให้พิมพ์ `ไม่มี ไข่`

เมื่อจบ พิมพ์รายการที่เหลือเรียงตามลำดับที่เพิ่ม แบบมีเลขข้อ เช่น `1. นม`""",
        start="cart = []\n",
        stdin="เพิ่ม นม\nเพิ่ม ไข่\nลบ ไข่\nลบ ปลา\nจบ",
        hint='แยกคำสั่งด้วย `action, item = line.split()` หลังเช็ก `จบ` แล้ว ตอนพิมพ์ใช้ `enumerate(cart, start=1)`',
        solution='cart = []\nwhile True:\n    line = input()\n    if line == "จบ":\n        break\n    action, item = line.split()\n    if action == "เพิ่ม":\n        cart.append(item)\n    elif item in cart:\n        cart.remove(item)\n    else:\n        print(f"ไม่มี {item}")\nfor i, item in enumerate(cart, start=1):\n    print(f"{i}. {item}")',
        check='same(run("เพิ่ม นม", "เพิ่ม ไข่", "ลบ ไข่", "ลบ ปลา", "จบ"), "ไม่มี ปลา\\n1. นม")\nsame(run("เพิ่ม ก", "เพิ่ม ข", "เพิ่ม ค", "ลบ ก", "จบ"), "1. ข\\n2. ค")',
    ),
]
