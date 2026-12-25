title = "เขียนโค้ดให้คนอื่นไว้ใจ: type hint และการทดสอบ"

lesson = r"""
โค้ดที่ทำงานได้วันนี้ยังไม่พอ ต้องแก้ได้โดยไม่กลัวพังด้วย บทนี้คือนิสัยที่ทำให้โค้ดอยู่ได้นาน

## type hint: บอกชนิดไว้ให้คนและเครื่องมืออ่าน
```python
def total_price(prices: list[float], vat: float = 0.07) -> float:
    return sum(prices) * (1 + vat)

def find(names: list[str], target: str) -> int | None:
    for i, name in enumerate(names):
        if name == target:
            return i
    return None

print(total_price([100, 50], vat=0))
print(find(["ก้อง", "มะลิ"], "ต้น"))
```

- `ชื่อ: ชนิด` คือชนิดของค่าที่รับ
- `-> ชนิด` คือชนิดที่คืน
- `int | None` คือได้สองแบบ

> Python **ไม่บังคับ** ชนิดตอนรัน ส่งผิดก็ยังรันต่อ แต่ VS Code หรือโปรแกรม `mypy` จะเตือนก่อนรัน

```python
def double(n: int) -> int:
    return n * 2

print(double("ฮ่า"))
```

## ทดสอบด้วย assert
`assert เงื่อนไข, "ข้อความ"` จะพังถ้าเงื่อนไขเป็นเท็จ ถ้าจริงจะเงียบ

```python
def grade(score):
    if score >= 80:
        return "A"
    if score >= 50:
        return "ผ่าน"
    return "ตก"

def test_grade():
    assert grade(100) == "A"
    assert grade(80) == "A"
    assert grade(79) == "ผ่าน"
    assert grade(50) == "ผ่าน"
    assert grade(49) == "ตก"

test_grade()
print("ผ่านทุกข้อ")
```

ลองเปลี่ยน `>= 80` เป็น `> 80` แล้วรัน การทดสอบจะจับได้ทันที นี่คือประโยชน์จริง: แก้โค้ดแล้วรู้ใน 1 วินาทีว่าของเดิมพังไหม

## ควรทดสอบอะไร
- **กรณีปกติ** หนึ่งหรือสองข้อ
- **ขอบ** ค่าก่อน ตรง และหลังจุดเปลี่ยน เช่น 79, 80 บั๊กชอบอยู่ตรงนี้
- **ของว่าง** รายการว่าง ข้อความว่าง ศูนย์
- **ข้อมูลผิด** ต้อง error อย่างที่ตั้งใจ
- **บั๊กที่เคยเจอ** เขียนทดสอบก่อนแก้ จะได้ไม่กลับมาอีก

## pytest: เครื่องมือที่คนใช้กันจริง
ติดตั้งด้วย `python -m pip install pytest` สร้างไฟล์ชื่อขึ้นต้นด้วย `test_` แล้วพิมพ์ `python -m pytest`

```
# test_shop.py
import pytest
from shop import withdraw

def test_withdraw():
    assert withdraw(100, 30) == 70

def test_not_enough():
    with pytest.raises(ValueError):
        withdraw(100, 500)
```

pytest หาฟังก์ชันที่ชื่อขึ้นต้นด้วย `test_` แล้วรันให้หมด บอกค่าที่ได้จริงเทียบกับที่คาดเมื่อพัง ถ้าไม่อยากติดตั้งอะไร Python มี `unittest` มาให้

## เขียนให้ทดสอบง่าย
แบบนี้ทดสอบยาก เพราะรับ คิด และแสดงปนกัน

```
def run():
    n = int(input())
    print(n * 1.07)
```

แยกส่วนคิดออกมา

```python
def add_vat(price: float) -> float:
    return round(price * 1.07, 2)

assert add_vat(100) == 107.0
assert add_vat(0) == 0
print("ผ่าน")
```

ฟังก์ชันที่ผลขึ้นกับค่าเข้าอย่างเดียวและไม่แก้อะไรข้างนอก เรียกว่า pure function ทดสอบง่ายที่สุด

## สไตล์ที่คน Python ใช้ร่วมกัน (PEP 8)
| สิ่ง | รูปแบบ |
|---|---|
| ตัวแปร ฟังก์ชัน | `total_price` |
| คลาส | `ShoppingCart` |
| ค่าคงที่ | `MAX_LEVEL` |
| เยื้อง | 4 ช่อง |

โปรแกรมจัดรูปแบบอัตโนมัติที่นิยมคือ `ruff` สั่ง `ruff format` แล้วไม่ต้องเถียงกันเรื่องเว้นวรรค

## ปรับโค้ดให้อ่านง่าย (refactor)
ก่อน

```python
def f(l):
    r = 0
    for x in l:
        if x[1] > 0:
            if x[2] == True:
                r = r + x[1] * 0.9
            else:
                r = r + x[1]
    return r

print(f([("ไข่", 100, True), ("นม", 50, False)]))
```

หลัง

```python
MEMBER_RATE = 0.9

def item_price(price, is_member):
    return price * MEMBER_RATE if is_member else price

def cart_total(items):
    return sum(item_price(price, member) for _, price, member in items if price > 0)

print(cart_total([("ไข่", 100, True), ("นม", 50, False)]))
```

สิ่งที่เปลี่ยน: ชื่อบอกความหมาย เลขลอย `0.9` มีชื่อ และแต่ละฟังก์ชันทำเรื่องเดียว ผลลัพธ์ **ต้องเหมือนเดิม** จึงควรมีการทดสอบก่อนเริ่มแก้

## คอมเมนต์ที่ดีบอก "ทำไม"
```
count += 1  # เพิ่ม count ทีละ 1        <- ไม่มีประโยชน์
time.sleep(1)  # เว็บนี้จำกัด 60 ครั้งต่อนาที  <- มีประโยชน์
```

## Git: ปุ่มย้อนเวลา
เมื่อเริ่มทำงานจริง ควรเก็บประวัติโค้ดด้วย Git

```
git init
git add .
git commit -m "เริ่มโปรเจกต์"
```

อย่าใส่รหัสผ่านหรือ API key ลงในโค้ดหรือ Git ให้อ่านจากตัวแปรระบบด้วย `os.environ["ชื่อ"]` แทน

## สรุป
- type hint ช่วยอ่านและเตือน แต่ไม่บังคับ
- ทดสอบที่ขอบ ของว่าง และข้อมูลผิด
- แยกส่วนคำนวณออกจากการรับและแสดงผล
"""

quiz = [
    ("ส่งข้อความให้ `def f(n: int)` ตอนรันจะเกิดอะไร", "Python ไม่เช็ก รันต่อไป", ["เกิด `TypeError` ทันที", "แปลงเป็นตัวเลขให้", "โปรแกรมไม่เริ่ม"], "type hint เป็นข้อมูลให้คนและเครื่องมือตรวจ"),
    ("`-> str | None` หมายถึงอะไร", "คืนข้อความหรือ `None`", ["คืนทั้งสองอย่างพร้อมกัน", "ไม่คืนค่า", "คืนข้อความว่าง"], "ผู้เรียกควรเช็ก `None` ก่อนใช้"),
    ("เงื่อนไขคือ `score >= 50` ควรทดสอบค่าใดที่สุด", "49 และ 50", ["100 และ 0", "75 และ 80", "10 และ 20"], "บั๊กเรื่อง `>` กับ `>=` จะเห็นเฉพาะที่ขอบ"),
    ("`assert 1 + 1 == 2` ทำอะไร", "ไม่มีอะไรเกิดขึ้น ทำงานต่อ", ["พิมพ์ `True`", "คืน `True`", "หยุดโปรแกรม"], "เงียบเมื่อจริง พังด้วย `AssertionError` เมื่อเท็จ"),
    ("pytest หาฟังก์ชันทดสอบจากอะไร", "ชื่อขึ้นต้นด้วย `test_`", ["มีคำว่า `assert` ข้างใน", "อยู่ท้ายไฟล์", "มี `@test`"], "ทั้งชื่อไฟล์และชื่อฟังก์ชัน"),
    ("คอมเมนต์ใดมีประโยชน์ที่สุด", "`# ธนาคารปัดเศษแบบนี้ จึงใช้ round`", ["`# บวก 1 ให้ x`", "`# วนลูป`", "`# ฟังก์ชัน`"], "บอกเหตุผลที่โค้ดเองบอกไม่ได้"),
    ("refactor คืออะไร", "ปรับโครงโค้ดโดยผลลัพธ์เหมือนเดิม", ["เพิ่มความสามารถใหม่", "แปลเป็นภาษาอื่น", "ลบการทดสอบออก"], "ถ้าผลเปลี่ยน แสดงว่าไม่ใช่ refactor"),
]

tasks = [
    dict(
        title="เขียนการทดสอบที่จับบั๊กได้",
        ask="""ฟังก์ชัน `ticket(age)` ควรคืน `0` ถ้าต่ำกว่า 3 ปี, `50` ถ้า 3 ถึง 12 ปี, `120` ถ้ามากกว่า 12 ปี

เขียน `test_ticket(ticket)` ที่รับฟังก์ชันมาทดสอบด้วย `assert` ตัวตรวจจะส่งทั้งตัวที่ถูก (ต้องผ่าน) และตัวที่มีบั๊กหลายแบบ (ต้องจับได้ทุกตัว)""",
        start="def test_ticket(ticket):\n    assert ticket(1) == 0\n",
        hint="ทดสอบที่ขอบ: 2, 3, 12, 13",
        solution="def test_ticket(ticket):\n    assert ticket(2) == 0\n    assert ticket(3) == 50\n    assert ticket(12) == 50\n    assert ticket(13) == 120",
        check='''run()
test = val("test_ticket")
def make(a, b, prices=(0, 50, 120)):
    return lambda age: prices[0] if age < a else prices[1] if age <= b else prices[2]
try:
    test(make(3, 12))
except AssertionError:
    need(False, "การทดสอบของคุณไม่ผ่านกับฟังก์ชันที่ถูกต้อง เช็กค่าที่คาดไว้อีกครั้ง")
bugs = [(make(4, 12), "คิดว่าอายุ 3 ยังฟรี"), (make(2, 12), "คิดเงินคนอายุ 2"), (make(3, 11), "คิดราคาเต็มกับอายุ 12"), (make(3, 13), "คิดราคาเด็กกับอายุ 13")]
for func, bug in bugs:
    try:
        test(func)
    except AssertionError:
        continue
    need(False, f"การทดสอบยังจับบั๊กนี้ไม่ได้: {bug}")''',
    ),
    dict(
        title="แยกส่วนคำนวณ พร้อม type hint",
        ask="""โค้ดนี้รับ คิด และแสดงปนกัน แยกส่วนคิดเป็น `shipping(weight: float, express: bool = False) -> int` พร้อม type hint ครบ

- ไม่เกิน 1 กก. คิด 40 ไม่เกิน 5 กก. คิด 80 มากกว่านั้น 150
- ส่งด่วนบวก 50
- น้ำหนักไม่มากกว่า 0 ให้ `raise ValueError`

ไม่ต้องมี `input` ในคำตอบ""",
        start='w = float(input("น้ำหนัก: "))\nif w <= 1:\n    print(40)\nelif w <= 5:\n    print(80)\nelse:\n    print(150)\n',
        hint="เช็กข้อมูลผิดก่อน แล้วเก็บราคาในตัวแปร ค่อยบวก 50 ตอนท้ายถ้า `express`",
        solution='def shipping(weight: float, express: bool = False) -> int:\n    if weight <= 0:\n        raise ValueError("น้ำหนักต้องมากกว่า 0")\n    if weight <= 1:\n        price = 40\n    elif weight <= 5:\n        price = 80\n    else:\n        price = 150\n    return price + 50 if express else price',
        check='''need("input(" not in code, "แยกส่วนคำนวณออกมา ไม่ต้องมี input ในคำตอบ")
run()
for args, want in [("0.5", 40), ("1", 40), ("1.1", 80), ("5", 80), ("5.1", 150), ("1, True", 90), ("9, express=True", 200)]:
    eq(f"shipping({args})", want)
for bad in (0, -1):
    try:
        val(f"shipping({bad})")
    except ValueError:
        pass
    else:
        need(False, f"shipping({bad}) ต้อง raise ValueError")
hints = val("shipping").__annotations__
need(hints == {"weight": float, "express": bool, "return": int}, f"type hint ยังไม่ครบหรือไม่ตรง ตอนนี้คือ {hints}")''',
    ),
    dict(
        title="refactor โดยผลเหมือนเดิม",
        ask="""ปรับ `f` ให้อ่านง่ายโดยเปลี่ยนชื่อเป็น `count_active(users)` ผลต้องเหมือนเดิมทุกกรณี และโค้ดต้องไม่มี `== True`, ไม่มี `range(len(` และไม่มีตัวแปรชื่อตัวอักษรเดียว

`users` คือรายการ dict ที่มี `active` (จริงหรือเท็จ) และ `age`""",
        start='def f(l):\n    c = 0\n    for i in range(len(l)):\n        if l[i]["active"] == True:\n            if l[i]["age"] >= 18:\n                c = c + 1\n    return c\n',
        hint='`sum(1 for user in users if user["active"] and user["age"] >= 18)` หรือลูปธรรมดาที่ตั้งชื่อดี ๆ',
        solution='ADULT_AGE = 18\n\ndef count_active(users):\n    return sum(1 for user in users if user["active"] and user["age"] >= ADULT_AGE)',
        check='''import ast
run()
for users, want in [([], 0), ([{"active": True, "age": 18}, {"active": True, "age": 17}, {"active": False, "age": 40}, {"active": True, "age": 60}], 2)]:
    eq(f"count_active({users})", want)
need("== True" not in code, "ไม่ต้องเทียบ == True")
need("range(len(" not in code, "วนบนรายการตรง ๆ ได้เลย")
names = {n.id for n in ast.walk(ast.parse(code)) if isinstance(n, ast.Name)} | {n.arg for n in ast.walk(ast.parse(code)) if isinstance(n, ast.arg)}
short = [n for n in names if len(n) == 1]
need(not short, f"ยังมีชื่อตัวอักษรเดียว: {short}")''',
    ),
]
