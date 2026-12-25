title = "เขียนสั้นแบบ Python: comprehension, lambda และการเรียง"

lesson = r"""
คุณเขียนลูปสร้างรายการใหม่มาหลายครั้งแล้ว บทนี้คือวิธีเขียนเรื่องเดิมให้สั้นและอ่านง่ายขึ้น ซึ่งจะเจอในโค้ดของคนอื่นตลอด

## list comprehension
สองแบบนี้ให้ผลเหมือนกัน

```python
prices = [100, 250, 80]

result = []
for p in prices:
    result.append(p * 2)
print(result)

print([p * 2 for p in prices])
```

รูปแบบคือ `[สิ่งที่อยากได้ for ตัวแปร in ชุดข้อมูล]` อ่านว่า "เอา p คูณ 2 สำหรับ p แต่ละตัวใน prices"

## ใส่เงื่อนไข
```python
scores = [72, 45, 90, 38]
print([s for s in scores if s >= 50])
print(["ผ่าน" if s >= 50 else "ตก" for s in scores])
```

ตำแหน่งต่างกัน ความหมายต่างกัน

- `if` ไว้ **ท้าย** คือคัดออก จำนวนอาจน้อยลง
- `if ... else` ไว้ **หน้า** คือเลือกค่า จำนวนเท่าเดิม

## dict และ set comprehension
```python
words = ["แมว", "ช้าง", "ม้า"]
print({w: len(w) for w in words})
prices = {"ไข่": 5, "นม": 15, "เนื้อ": 200}
print({name: p for name, p in prices.items() if p < 100})
print(sorted({x % 3 for x in range(10)}))
```

> ถ้าเขียนแล้วยาวเกินหนึ่งบรรทัดหรือซ้อนหลายชั้น ให้กลับไปใช้ลูปธรรมดา เป้าหมายคืออ่านง่าย ไม่ใช่สั้นที่สุด

## generator expression
ถ้าแค่จะส่งต่อให้ `sum`, `max`, `any`, `all` ไม่ต้องสร้างรายการ ใช้วงเล็บธรรมดา

```python
scores = [72, 45, 90, 38]
print(sum(s for s in scores if s >= 50))
print(any(s == 100 for s in scores))
print(all(s > 30 for s in scores))
```

- `any` จริงเมื่อมีอย่างน้อยหนึ่งตัวจริง
- `all` จริงเมื่อจริงทุกตัว (รายการว่างได้ `True`)

## ฟังก์ชันก็เป็นค่าอย่างหนึ่ง
เก็บใส่ตัวแปรหรือส่งให้ฟังก์ชันอื่นได้ โดย **ไม่ใส่วงเล็บ**

```python
def shout(text):
    return text.upper() + "!"

def twice(func, value):
    return func(func(value))

print(twice(shout, "hi"))
```

## sorted กับ key
`key` คือฟังก์ชันที่บอกว่าให้ใช้อะไรเทียบ

```python
words = ["banana", "fig", "Cherry"]
print(sorted(words))
print(sorted(words, key=len))
print(sorted(words, key=str.lower))
```

## lambda: ฟังก์ชันจิ๋วไม่มีชื่อ
```python
students = [
    {"name": "ก้อง", "score": 80},
    {"name": "มะลิ", "score": 95},
    {"name": "ต้น", "score": 80},
]
by_score = sorted(students, key=lambda s: s["score"], reverse=True)
for s in by_score:
    print(s["name"], s["score"])
```

`lambda s: s["score"]` เท่ากับฟังก์ชันที่รับ `s` แล้ว `return s["score"]` เขียนได้แค่นิพจน์เดียว ถ้าซับซ้อนกว่านั้นให้ใช้ `def`

คะแนนเท่ากันจะคงลำดับเดิมไว้ ถ้าอยากเรียงหลายเงื่อนไข ให้คืน tuple

```python
people = [("ต้น", 80), ("มะลิ", 95), ("ก้อง", 80)]
print(sorted(people, key=lambda p: (-p[1], p[0])))
```

ติดลบที่คะแนนเพื่อเรียงมากไปน้อย แล้วใช้ชื่อเรียงน้อยไปมากเมื่อคะแนนเท่ากัน

`max` กับ `min` ใช้ `key` ได้เหมือนกัน

```python
prices = {"ไข่": 5, "เนื้อ": 200, "นม": 15}
print(max(prices, key=prices.get))
```

## map และ filter
```python
nums = ["1", "2", "3"]
print(list(map(int, nums)))
print(list(filter(lambda n: n > 1, [1, 2, 3])))
```

คน Python ส่วนใหญ่ชอบ comprehension มากกว่า ยกเว้น `map(int, ...)` ที่สั้นอยู่แล้ว

## กับดัก: [[0] * 3] * 2
```python
bad = [[0] * 3] * 2
bad[0][0] = 9
print(bad)

good = [[0] * 3 for _ in range(2)]
good[0][0] = 9
print(good)
```

แบบแรกได้แถวเดียวกันสองครั้ง แก้แถวหนึ่งอีกแถวก็เปลี่ยน

## สรุป
- `[ผล for x in ชุด if เงื่อนไข]`
- `sorted(ชุด, key=ฟังก์ชัน, reverse=True)`
- ตารางใช้ comprehension สร้างแต่ละแถว
"""

quiz = [
    ("`[x * x for x in range(4)]` ได้อะไร", "`[0, 1, 4, 9]`", ["`[1, 4, 9, 16]`", "`[0, 1, 4, 9, 16]`", "`[0, 2, 4, 6]`"], "x เป็น 0 ถึง 3"),
    ("`[n for n in [1, 2, 3, 4] if n % 2 == 0]` ได้อะไร", "`[2, 4]`", ["`[1, 3]`", "`[False, True, False, True]`", "`[0, 1]`"], "`if` ท้ายคือคัดเฉพาะตัวที่ผ่าน"),
    ("`sorted([\"ccc\", \"a\", \"bb\"], key=len)` ได้อะไร", "`['a', 'bb', 'ccc']`", ["`[1, 2, 3]`", "`['ccc', 'bb', 'a']`", "`['a', 'ccc', 'bb']`"], "`key` ใช้เทียบเท่านั้น ผลยังเป็นค่าเดิม"),
    ("`lambda x: x + 1` เท่ากับอะไร", "ฟังก์ชันที่รับ x แล้วคืน x + 1", ["ตัวแปรชื่อ lambda", "การบวก 1 ให้ x ทันที", "ลูปที่บวกทีละ 1"], "เป็นฟังก์ชันไม่มีชื่อ ยังไม่ทำงานจนกว่าจะถูกเรียก"),
    ("`all([])` ได้อะไร", "`True`", ["`False`", "`None`", "เกิด error"], "ไม่มีตัวใดเป็นเท็จ จึงถือว่าจริง"),
    ("ข้อใดส่งฟังก์ชัน `clean` ให้ `map` ได้ถูก", "`map(clean, items)`", ["`map(clean(), items)`", "`map(clean(items))`", '`map("clean", items)`'], "ใส่วงเล็บคือเรียกใช้ทันที เราต้องการส่งตัวฟังก์ชัน"),
    ("สร้างตาราง 2 แถวที่แก้แยกกันได้ ใช้ข้อใด", "`[[0] * 3 for _ in range(2)]`", ["`[[0] * 3] * 2`", "`[0] * 3 * 2`", "`[0, 0, 0] + [0, 0, 0]`"], "comprehension สร้างแถวใหม่ทุกรอบ"),
]

tasks = [
    dict(
        title="ย่อให้เหลือ comprehension",
        ask="""จาก `names` ใช้ comprehension สร้าง

- `clean` ตัดช่องว่างและเป็นตัวเล็ก ข้ามตัวที่ว่างเปล่าหลังตัด ผลคือ `['kong', 'mali', 'ton']`
- `lengths` เป็น dict ชื่อใน `clean` กับความยาว""",
        start='names = [" Kong", "MALI ", "  ", "ton"]\n',
        hint="`[n.strip().lower() for n in names if n.strip()]`",
        solution='names = [" Kong", "MALI ", "  ", "ton"]\nclean = [n.strip().lower() for n in names if n.strip()]\nlengths = {n: len(n) for n in clean}\nprint(clean, lengths)',
        check='run()\neq("clean", ["kong", "mali", "ton"])\neq("lengths", {"kong": 4, "mali": 4, "ton": 3})\nneed(code.count("for") >= 2 and "append" not in code, "ข้อนี้ให้ใช้ comprehension ทั้งสองตัว")',
    ),
    dict(
        title="กระดานผู้นำ",
        ask="เขียน `ranking(players)` รับรายการ dict ที่มี `name` และ `score` คืน **รายการชื่อ** เรียงคะแนนมากไปน้อย ถ้าคะแนนเท่ากันเรียงตามชื่อ a ไป z",
        start="def ranking(players):\n    pass\n",
        hint='`key=lambda p: (-p["score"], p["name"])` แล้วใช้ comprehension หยิบเฉพาะชื่อ',
        solution='def ranking(players):\n    ordered = sorted(players, key=lambda p: (-p["score"], p["name"]))\n    return [p["name"] for p in ordered]\n\nprint(ranking([{"name": "b", "score": 5}, {"name": "a", "score": 5}, {"name": "c", "score": 9}]))',
        check='run()\neq("ranking([{\'name\': \'b\', \'score\': 5}, {\'name\': \'a\', \'score\': 5}, {\'name\': \'c\', \'score\': 9}])", ["c", "a", "b"])\neq("ranking([])", [])',
    ),
    dict(
        title="พลิกตาราง",
        ask="เขียน `transpose(grid)` ที่สลับแถวกับคอลัมน์ เช่น `[[1, 2, 3], [4, 5, 6]]` ได้ `[[1, 4], [2, 5], [3, 6]]` ตารางมีอย่างน้อยหนึ่งแถว และตารางเดิมต้องไม่เปลี่ยน",
        start="def transpose(grid):\n    pass\n",
        hint="ชั้นนอกวนเลขคอลัมน์ `range(len(grid[0]))` ชั้นในหยิบ `row[c]` จากทุกแถว หรือใช้ `zip(*grid)`",
        solution="def transpose(grid):\n    return [[row[c] for row in grid] for c in range(len(grid[0]))]\n\nprint(transpose([[1, 2, 3], [4, 5, 6]]))",
        check='run()\neq("transpose([[1, 2, 3], [4, 5, 6]])", [[1, 4], [2, 5], [3, 6]])\neq("transpose([[7]])", [[7]])\ng = [[1, 2]]\nr = val("transpose")(g)\nneed(r == [[1], [2]] and g == [[1, 2]], f"transpose([[1, 2]]) ควรได้ [[1], [2]] โดยไม่แก้ของเดิม แต่ได้ {r}")',
    ),
]
