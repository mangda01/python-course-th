title = "ทำซ้ำด้วย for และ range"

lesson = r"""
`while` เหมาะเมื่อไม่รู้จำนวนรอบ ส่วน `for` เหมาะเมื่อมี **ของชุดหนึ่ง** แล้วอยากหยิบมาทำทีละชิ้น ในงานจริงจะใช้ `for` บ่อยกว่ามาก

## for หยิบทีละตัว
```python
for letter in "แมว":
    print(letter)

for fruit in ["ส้ม", "กล้วย", "มะม่วง"]:
    print("กิน", fruit)
```

อ่านว่า "สำหรับแต่ละ `fruit` ในรายการนี้ ให้ทำ..." ตัวแปร `fruit` เปลี่ยนค่าเองทุกรอบ ไม่ต้องเพิ่มค่าเอง และไม่มีทางวนไม่จบ

## range สร้างชุดตัวเลข
| เขียน | ได้ |
|---|---|
| `range(5)` | 0 1 2 3 4 |
| `range(2, 6)` | 2 3 4 5 |
| `range(0, 10, 3)` | 0 3 6 9 |
| `range(5, 0, -1)` | 5 4 3 2 1 |

เหมือน slice คือ **ไม่รวมตัวท้าย**

```python
for i in range(1, 6):
    print(i, end=" ")
print()
for i in range(10, 0, -2):
    print(i, end=" ")
```

ถ้าต้องการทำซ้ำเฉย ๆ โดยไม่ใช้ตัวเลข ให้ตั้งชื่อว่า `_`

```python
for _ in range(3):
    print("เคาะประตู")
```

## สูตรคูณ
```python
n = 7
for i in range(1, 13):
    print(f"{n} x {i} = {n * i}")
```

## แบบแผนที่ใช้ซ้ำทั้งชีวิต
**1. สะสมค่า**

กด **ดูทีละบรรทัด** แล้วดูว่า `p` หยิบของทีละชิ้น และ `total` โตขึ้นทุกรอบ

```python steps
prices = [120, 45, 80]
total = 0
for p in prices:
    total += p
print(total)
```

**2. นับตามเงื่อนไข**

```python
count = 0
for ch in "banana":
    if ch == "a":
        count += 1
print(count)
```

**3. หาค่ามากสุด**

```python
scores = [55, 91, 73]
best = scores[0]
for s in scores:
    if s > best:
        best = s
print(best)
```

ตั้งค่าเริ่มเป็นตัวแรก ไม่ใช่ 0 เพราะถ้าข้อมูลติดลบทั้งหมด ค่า 0 จะผิด (Python มี `sum()`, `max()`, `min()` ให้ใช้ แต่ควรเข้าใจว่าข้างในทำอะไร)

## enumerate: ได้ทั้งลำดับและค่า
```python
names = ["ก้อง", "มะลิ", "ต้น"]
for i, name in enumerate(names, start=1):
    print(f"{i}. {name}")
```

อ่านง่ายกว่าเขียน `for i in range(len(names))` แล้วหยิบ `names[i]`

## zip: เดินสองรายการพร้อมกัน
```python
names = ["ก้อง", "มะลิ"]
scores = [80, 95]
for name, score in zip(names, scores):
    print(name, score)
```

ถ้ายาวไม่เท่ากัน `zip` หยุดที่ตัวสั้นกว่า

## break, continue และ else
```python
for n in [3, 8, 5, 12]:
    if n > 10:
        print("เจอเลขเกิน 10:", n)
        break
else:
    print("ไม่มีเลขเกิน 10")
```

`else` ของลูปทำงานเมื่อวนครบโดยไม่เจอ `break` เหมาะกับงานค้นหา ลองลบ 12 ออกแล้วรันใหม่

## ลูปซ้อนลูป
ทุกหนึ่งรอบของตัวนอก ตัวในจะวนครบทั้งชุด

```python
for row in range(1, 4):
    for col in range(1, 5):
        print(row * col, end="\t")
    print()
```

`print()` ที่ว่างเปล่าคือการขึ้นบรรทัดใหม่เมื่อจบแถว สังเกตว่ามันเยื้องเท่ากับลูปตัวใน จึงทำหนึ่งครั้งต่อหนึ่งแถว

```python
for i in range(1, 5):
    print("*" * i)
```

## for หรือ while ดี
- รู้ว่ามีของกี่ชิ้น หรือกี่รอบ ใช้ `for`
- รอจนกว่าบางอย่างจะเกิด ใช้ `while`

## สรุป
- `for x in ชุดข้อมูล:` หยิบทีละตัว
- `range(เริ่ม, หยุด, ก้าว)` ไม่รวมตัวหยุด
- ต้องการลำดับใช้ `enumerate` เดินคู่กันใช้ `zip`
"""

quiz = [
    ("`range(1, 5)` ให้เลขใดบ้าง", "1 2 3 4", ["1 2 3 4 5", "0 1 2 3 4", "2 3 4 5"], "ไม่รวมตัวท้าย"),
    ("`for i in range(4):` วนกี่รอบ", "4", ["3", "5", "0"], "ได้ 0, 1, 2, 3 รวม 4 รอบ"),
    ("`range(10, 0, -3)` ให้เลขใด", "10 7 4 1", ["10 7 4 1 0", "0 3 6 9", "10 7 4"], "ลดทีละ 3 จนกว่าจะถึงหรือเลย 0"),
    ("โค้ดนี้พิมพ์กี่บรรทัด\n```\nfor a in range(3):\n    for b in range(2):\n        print(a, b)\n```", "6", ["5", "3", "2"], "ตัวนอก 3 รอบ รอบละ 2 จึงเป็น 6"),
    ("อยากได้ทั้งลำดับและค่าในลิสต์ ใช้อะไรเหมาะสุด", "`enumerate(items)`", ["`zip(items)`", "`range(items)`", "`len(items)`"], "`enumerate` ให้คู่ (ลำดับ, ค่า)"),
    ("`zip([1, 2, 3], [\"a\", \"b\"])` วนกี่รอบ", "2", ["3", "5", "6"], "หยุดตามตัวที่สั้นกว่า"),
    ("`else` ที่ติดกับ `for` ทำงานเมื่อไร", "วนครบโดยไม่เจอ `break`", ["เมื่อเจอ `break`", "ทุกรอบที่เงื่อนไขเท็จ", "เฉพาะเมื่อรายการว่าง"], "ใช้บอกว่าหาจนครบแล้วไม่เจอ"),
]

tasks = [
    dict(
        title="FizzBuzz",
        ask="""โจทย์คลาสสิกที่ใช้สัมภาษณ์งานจริง รับ `n` แล้ววนเลข 1 ถึง `n` พิมพ์บรรทัดละหนึ่งอย่าง

- หารทั้ง 3 และ 5 ลงตัว พิมพ์ `FizzBuzz`
- หาร 3 ลงตัว พิมพ์ `Fizz`
- หาร 5 ลงตัว พิมพ์ `Buzz`
- นอกนั้น พิมพ์ตัวเลข""",
        start="n = int(input())\n",
        stdin="15",
        hint="ต้องเช็กกรณีหารทั้งคู่ลงตัวก่อน (`i % 15 == 0`)",
        solution='n = int(input())\nfor i in range(1, n + 1):\n    if i % 15 == 0:\n        print("FizzBuzz")\n    elif i % 3 == 0:\n        print("Fizz")\n    elif i % 5 == 0:\n        print("Buzz")\n    else:\n        print(i)',
        check='def fb(i):\n    return "FizzBuzz" if i % 15 == 0 else "Fizz" if i % 3 == 0 else "Buzz" if i % 5 == 0 else str(i)\nfor n in (5, 15, 31):\n    same(run(n), "\\n".join(fb(i) for i in range(1, n + 1)))',
    ),
    dict(
        title="นับสระ",
        ask="รับข้อความภาษาอังกฤษ แล้วพิมพ์จำนวนสระ (a e i o u) นับทั้งตัวเล็กและตัวใหญ่ เช่น `Apple Pie` ได้ `4`",
        start="text = input()\ncount = 0\n",
        stdin="Apple Pie",
        hint='วนทีละตัวใน `text.lower()` แล้วเช็กว่า `ch in "aeiou"`',
        solution='text = input()\ncount = 0\nfor ch in text.lower():\n    if ch in "aeiou":\n        count += 1\nprint(count)',
        check='for t, want in [("Apple Pie", 4), ("xyz", 0), ("AEIOU", 5), ("banana", 3)]:\n    out = run(t).strip()\n    need(out == str(want), f"{t!r} ควรได้ {want} แต่ได้ {out!r}")',
    ),
    dict(
        title="จำนวนเฉพาะ",
        ask="รับ `n` แล้วพิมพ์จำนวนเฉพาะทั้งหมดตั้งแต่ 2 ถึง `n` บรรทัดละตัว จำนวนเฉพาะคือเลขที่ไม่มีอะไรหารลงตัวนอกจาก 1 กับตัวมันเอง",
        start="n = int(input())\n",
        stdin="20",
        hint="ลูปนอกวนเลข `num` ลูปในวน `d` จาก 2 ถึง `num - 1` ถ้าหารลงตัวให้ `break` แล้วใช้ `else` ของลูปในพิมพ์เลข",
        solution="n = int(input())\nfor num in range(2, n + 1):\n    for d in range(2, num):\n        if num % d == 0:\n            break\n    else:\n        print(num)",
        check='for n in (2, 20, 50):\n    want = [str(p) for p in range(2, n + 1) if all(p % d for d in range(2, p))]\n    same(run(n), "\\n".join(want))',
    ),
]
