title = "สร้างคำสั่งของตัวเองด้วยฟังก์ชัน"

lesson = r"""
ฟังก์ชันคือ **กลุ่มคำสั่งที่ตั้งชื่อไว้** เขียนครั้งเดียว เรียกใช้กี่ครั้งก็ได้ `print` กับ `len` ก็คือฟังก์ชันที่คนอื่นเขียนไว้ให้ บทนี้เราจะเขียนเอง

## สร้างและเรียกใช้
```python
def greet():
    print("สวัสดี")
    print("ยินดีต้อนรับ")

greet()
greet()
```

`def` คือการ **สร้าง** ยังไม่ทำงาน ต้อง **เรียก** ด้วย `greet()` โค้ดข้างในจึงจะทำ

## ส่งข้อมูลเข้าไป
```python
def greet(name, time):
    print(f"สวัสดีตอน{time} {name}")

greet("มะลิ", "เช้า")
greet(time="เย็น", name="ก้อง")
```

`name` กับ `time` คือพารามิเตอร์ (ช่องรับค่า) จะส่งตามลำดับหรือระบุชื่อก็ได้

## return: ส่งผลกลับออกมา
กด **ดูทีละบรรทัด** แล้วดูว่าโค้ดกระโดดเข้าไปในฟังก์ชัน แล้วพาค่ากลับออกมา

```python steps
def area(width, height):
    return width * height

room = area(4, 5)
print(room)
print(area(2, 3) + area(1, 1))
```

`return` ส่งค่ากลับและ **จบฟังก์ชันทันที** ผู้เรียกเอาค่าไปใช้ต่อได้

## return ต่างจาก print อย่างไร
```python
def add_print(a, b):
    print(a + b)

def add_return(a, b):
    return a + b

x = add_print(2, 3)
y = add_return(2, 3)
print("x คือ", x)
print("y คือ", y)
```

`print` แค่แสดงให้คนเห็น ส่วน `return` ส่งค่าให้โค้ดใช้ต่อ ฟังก์ชันที่ไม่มี `return` จะคืน `None`

> หลักที่ดี: ให้ฟังก์ชันคำนวณแล้ว `return` ส่วนการ `print` ทำข้างนอก ฟังก์ชันจะใช้ซ้ำได้หลายที่และทดสอบง่าย

## return หลายจุด และหลายค่า
```python
def grade(score):
    if score >= 80:
        return "A"
    if score >= 50:
        return "ผ่าน"
    return "ไม่ผ่าน"

def min_max(numbers):
    return min(numbers), max(numbers)

print(grade(85), grade(60), grade(10))
low, high = min_max([4, 9, 1])
print(low, high)
```

## ค่าเริ่มต้น
```python
def price(amount, vat=0.07):
    return amount * (1 + vat)

print(round(price(100), 2))
print(round(price(100, vat=0), 2))
```

พารามิเตอร์ที่มีค่าเริ่มต้นต้องอยู่หลังตัวที่ไม่มี

**กับดักดัง:** อย่าใช้ list หรือ dict เป็นค่าเริ่มต้น เพราะถูกสร้างครั้งเดียวแล้วใช้ร่วมกันทุกครั้งที่เรียก

```python
def bad(item, box=[]):
    box.append(item)
    return box

print(bad(1))
print(bad(2))

def good(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box

print(good(1))
print(good(2))
```

## รับกี่ค่าก็ได้
```python
def total(*numbers):
    return sum(numbers)

def show(**info):
    for key, value in info.items():
        print(key, "=", value)

print(total(1, 2, 3, 4))
show(name="ก้อง", level=7)
```

`*numbers` รวบเป็น tuple ส่วน `**info` รวบเป็น dict

## ขอบเขตของตัวแปร (scope)
```python error
def work():
    secret = 42
    return secret

print(work())
print(secret)
```

ตัวแปรที่สร้างในฟังก์ชันอยู่แค่ในนั้น ฟังก์ชันอ่านตัวแปรข้างนอกได้ แต่ควรรับผ่านพารามิเตอร์และส่งผลด้วย `return` จะตามหาที่มาของค่าได้ง่าย

## เขียนคำอธิบาย (docstring)
```python
def bmi(weight, height):
    '''คำนวณ BMI จากน้ำหนัก (กก.) และส่วนสูง (เมตร)'''
    return weight / height ** 2

help(bmi)
```

## ฟังก์ชันเรียกตัวเอง (recursion)
ใช้เมื่อปัญหาใหญ่ประกอบด้วยปัญหาเดิมที่เล็กลง ต้องมีจุดหยุดเสมอ

```python
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(5))
```

`5 * 4 * 3 * 2 * 1` ได้ 120 ถ้าไม่มี `if` จะเรียกตัวเองไม่หยุดจนเกิด `RecursionError`

## แตกงานใหญ่เป็นฟังก์ชันเล็ก
```python
def clean(text):
    return text.strip().lower()

def is_valid(email):
    return "@" in email and "." in email

for raw in ["  Mali@Mail.com ", "ผิดรูปแบบ"]:
    email = clean(raw)
    print(email, is_valid(email))
```

แต่ละฟังก์ชันทำเรื่องเดียว ชื่อบอกว่าทำอะไร

## สรุป
- `def` สร้าง ใส่วงเล็บเพื่อเรียก
- `return` ส่งค่ากลับ ไม่เหมือน `print`
- ห้ามใช้ `[]` หรือ `{}` เป็นค่าเริ่มต้น
"""

quiz = [
    ("โค้ดนี้พิมพ์อะไร\n```\ndef f():\n    print(\"A\")\nprint(\"B\")\n```", "`B`", ["`A` แล้ว `B`", "`A`", "`B` แล้ว `A`"], "สร้างฟังก์ชันแต่ไม่ได้เรียก จึงไม่พิมพ์ A"),
    ("ฟังก์ชันที่ไม่มี `return` คืนค่าอะไร", "`None`", ["`0`", '`""`', "เกิด error"], "Python คืน `None` ให้อัตโนมัติ"),
    ("โค้ดนี้พิมพ์อะไร\n```\ndef f(x):\n    return x + 1\n    print(\"hi\")\nprint(f(4))\n```", "`5`", ["`hi` แล้ว `5`", "`5` แล้ว `hi`", "`None`"], "`return` จบฟังก์ชันทันที บรรทัดหลังไม่ทำงาน"),
    ("`def f(a, b=2): return a * b` แล้ว `f(5)` ได้เท่าไร", "`10`", ["`5`", "เกิด error", "`25`"], "`b` ใช้ค่าเริ่มต้น 2"),
    ("ทำไมไม่ควรเขียน `def f(items=[])`", "รายการเดียวกันถูกใช้ร่วมกันทุกครั้งที่เรียก", ["ผิดรูปแบบภาษา", "ทำให้ช้ามาก", "`[]` ใช้เป็นพารามิเตอร์ไม่ได้"], "ค่าเริ่มต้นถูกสร้างครั้งเดียวตอน `def` ให้ใช้ `None` แทน"),
    ("`def f(*args)` ใน `f(1, 2, 3)` ค่า `args` คืออะไร", "`(1, 2, 3)`", ["`[1, 2, 3]`", "`1`", "`{1, 2, 3}`"], "`*args` รวบเป็น tuple"),
    ("ตัวแปรที่สร้างในฟังก์ชัน ใช้ข้างนอกได้ไหม", "ไม่ได้ ต้องส่งออกด้วย `return`", ["ได้เสมอ", "ได้ถ้าเรียกฟังก์ชันแล้ว", "ได้เฉพาะตัวเลข"], "มันอยู่ในขอบเขตของฟังก์ชันเท่านั้น"),
]

tasks = [
    dict(
        title="ฟังก์ชันคิดส่วนลด",
        ask="เขียน `discount(price, percent=10)` ที่ **คืน** ราคาหลังลด เช่น `discount(200)` ได้ `180` และ `discount(200, 25)` ได้ `150`",
        start="def discount(price, percent=10):\n    pass\n",
        hint="ลบ `pass` แล้ว `return price * (100 - percent) / 100`",
        solution="def discount(price, percent=10):\n    return price * (100 - percent) / 100\n\nprint(discount(200))",
        check='run()\nneed(val("discount(200)") is not None, "ฟังก์ชันคืน None ต้องใช้ return ไม่ใช่ print")\neq("discount(200)", 180.0)\neq("discount(200, 25)", 150.0)\neq("discount(99, percent=0)", 99.0)',
    ),
    dict(
        title="ตรวจรหัสผ่าน",
        ask="""เขียน `check_password(text)` ที่คืนรายการปัญหา ถ้าไม่มีปัญหาคืนรายการว่าง ตรวจตามลำดับนี้

- สั้นกว่า 8 ตัว ใส่ `"สั้นไป"`
- ไม่มีตัวเลขเลย ใส่ `"ไม่มีตัวเลข"`
- มีช่องว่าง ใส่ `"มีช่องว่าง"`""",
        start="def check_password(text):\n    problems = []\n    return problems\n",
        hint="หาตัวเลขโดยวนทีละตัวแล้วเช็ก `ch.isdigit()` หรือใช้ `any(ch.isdigit() for ch in text)`",
        solution='def check_password(text):\n    problems = []\n    if len(text) < 8:\n        problems.append("สั้นไป")\n    has_digit = False\n    for ch in text:\n        if ch.isdigit():\n            has_digit = True\n    if not has_digit:\n        problems.append("ไม่มีตัวเลข")\n    if " " in text:\n        problems.append("มีช่องว่าง")\n    return problems\n\nprint(check_password("my pass"))',
        check='run()\neq("check_password(\'abcd1234\')", [])\neq("check_password(\'abc1\')", ["สั้นไป"])\neq("check_password(\'my pass\')", ["สั้นไป", "ไม่มีตัวเลข", "มีช่องว่าง"])\neq("check_password(\'long password 1\')", ["มีช่องว่าง"])',
    ),
    dict(
        title="ฟีโบนัชชี",
        ask="เขียน `fib(n)` ที่คืนรายการ `n` ตัวแรกของลำดับฟีโบนัชชี ซึ่งเริ่มด้วย 0, 1 และตัวถัดไปคือผลบวกของสองตัวก่อนหน้า เช่น `fib(7)` ได้ `[0, 1, 1, 2, 3, 5, 8]` และ `fib(0)` ได้ `[]`",
        start="def fib(n):\n    pass\n",
        hint="เริ่ม `a, b = 0, 1` วน `n` รอบ แต่ละรอบ `append(a)` แล้ว `a, b = b, a + b`",
        solution="def fib(n):\n    result = []\n    a, b = 0, 1\n    for _ in range(n):\n        result.append(a)\n        a, b = b, a + b\n    return result\n\nprint(fib(7))",
        check='run()\neq("fib(7)", [0, 1, 1, 2, 3, 5, 8])\neq("fib(0)", [])\neq("fib(1)", [0])\neq("fib(2)", [0, 1])\neq("fib(30)[-1]", 514229)',
    ),
]
