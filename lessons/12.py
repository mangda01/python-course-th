title = "รับมือข้อผิดพลาดและไล่หาบั๊ก"

lesson = r"""
โปรแกรมที่ดีไม่ใช่โปรแกรมที่ไม่เคยเจอปัญหา แต่เป็นโปรแกรมที่ **รู้ว่าจะทำอย่างไรเมื่อเจอ** บทนี้มีสองส่วน คือรับมือปัญหาตอนรัน และหาต้นเหตุของบั๊ก

## ข้อผิดพลาด 3 แบบ
| แบบ | ตัวอย่าง | รู้ตัวเมื่อไร |
|---|---|---|
| เขียนผิดภาษา | ลืม `:` | ก่อนเริ่มรัน |
| พังตอนรัน | `int("abc")` | เมื่อถึงบรรทัดนั้น |
| ผิดตรรกะ | ใช้ `>` แทน `>=` | ไม่มีใครบอก ต้องตรวจผลเอง |

แบบที่สามอันตรายที่สุดเพราะโปรแกรมทำงานต่อโดยให้คำตอบผิด

## อ่าน traceback
```python error
def average(numbers):
    return sum(numbers) / len(numbers)

def report(numbers):
    print("เฉลี่ย", average(numbers))

report([])
```

อ่าน **จากล่างขึ้นบน**

1. บรรทัดล่างสุดคือชนิดและรายละเอียดของปัญหา
2. ถัดขึ้นมาคือจุดที่พัง
3. ขึ้นไปอีกคือใครเรียกมา ต้นเหตุจริงมักอยู่แถวนี้ เช่นที่นี่คือการส่งรายการว่างเข้าไป

## try และ except
```python in=abc
text = input("อายุ: ")
try:
    age = int(text)
    print("ปีหน้าอายุ", age + 1)
except ValueError:
    print("กรุณาใส่เป็นตัวเลข")
print("โปรแกรมยังทำงานต่อ")
```

Python ลองทำใน `try` ถ้าเกิดปัญหาชนิดที่ระบุ จะกระโดดไป `except` ทันที บรรทัดที่เหลือใน `try` ถูกข้าม

## หลายกรณี และดูรายละเอียด
```python
def divide(a, b):
    try:
        return float(a) / float(b)
    except ZeroDivisionError:
        print("หารด้วยศูนย์ไม่ได้")
    except (ValueError, TypeError) as e:
        print("ข้อมูลใช้ไม่ได้:", e)

print(divide(10, 4))
divide(10, 0)
divide("สิบ", 2)
```

`as e` เก็บรายละเอียดไว้ในตัวแปร `e`

## else และ finally
```python
def read_number(text):
    try:
        n = int(text)
    except ValueError:
        print("แปลงไม่ได้")
    else:
        print("ได้เลข", n)
    finally:
        print("จบการตรวจ")

read_number("5")
read_number("x")
```

- `else` ทำเมื่อไม่มีปัญหา
- `finally` ทำเสมอ ใช้เก็บกวาด เช่น ปิดการเชื่อมต่อ

## อย่าจับทุกอย่างแล้วเงียบ
```python
try:
    totl = 5
    print(total)
except Exception:
    pass
print("ดูเหมือนปกติ แต่ไม่ใช่")
```

โค้ดนี้สะกดชื่อผิด แต่ `except` กว้าง ๆ กลบไว้จนไม่มีใครรู้ กฎคือ

- จับเฉพาะชนิดที่ **คาดไว้และรู้วิธีจัดการ**
- ใส่ใน `try` เท่าที่จำเป็น
- ที่ไม่รู้วิธีจัดการ ปล่อยให้พังดีกว่า จะได้รู้ว่ามีปัญหา

## raise: แจ้งปัญหาเอง
```python
def withdraw(balance, amount):
    if amount <= 0:
        raise ValueError("จำนวนเงินต้องมากกว่า 0")
    if amount > balance:
        raise ValueError("เงินไม่พอ")
    return balance - amount

try:
    withdraw(100, 500)
except ValueError as e:
    print("ถอนไม่ได้:", e)
```

ฟังก์ชันที่ได้ข้อมูลผิดควร `raise` ไม่ใช่คืนค่าแปลก ๆ เช่น `-1` เพราะผู้เรียกอาจลืมเช็ก

สร้างชนิดของตัวเองได้ เพื่อให้แยกจับได้ (รูปแบบ `class` จะเรียนในบทที่ 16)

```python
class NotEnoughMoney(Exception):
    pass

try:
    raise NotEnoughMoney("ขาดอีก 400 บาท")
except NotEnoughMoney as e:
    print(e)
```

## ถามซ้ำจนกว่าจะได้ค่าที่ถูก
แบบแผนที่จะใช้จริงบ่อยมาก

```python in=abc|-5|20
def ask_age():
    while True:
        try:
            age = int(input("อายุ: "))
        except ValueError:
            print("ต้องเป็นตัวเลข")
            continue
        if age >= 0:
            return age
        print("ต้องไม่ติดลบ")

print("บันทึกอายุ", ask_age())
```

## วิธีไล่หาบั๊ก
1. **ทำให้เกิดซ้ำได้** หาข้อมูลที่เล็กที่สุดที่ยังทำให้พัง
2. **เดาอย่างเจาะจง** เช่น "ค่า `total` น่าจะผิดตั้งแต่ในลูป"
3. **พิสูจน์** พิมพ์ค่าดูตรงกลางทาง
4. **แก้ทีละจุด** แล้วรันใหม่

`f"{ค่า=}"` พิมพ์ทั้งชื่อและค่า สะดวกมากตอนไล่บั๊ก

```python
prices = [10, 20, 30]
total = 0
for p in prices:
    total = p
    print(f"{p=} {total=}")
```

ผลฟ้องทันทีว่า `total` ไม่ได้สะสม เพราะควรเป็น `total += p`

ใส่ `breakpoint()` ในไฟล์จริง โปรแกรมจะหยุดให้ดูค่าตัวแปรสด ๆ พิมพ์ชื่อตัวแปรเพื่อดูค่า `n` ไปบรรทัดถัดไป `c` ทำงานต่อ (ใช้ในหน้านี้ไม่ได้ เพราะต้องพิมพ์โต้ตอบ)

## สรุป
- อ่าน traceback จากล่างขึ้นบน
- จับเฉพาะ error ที่รู้วิธีจัดการ
- ใช้ `raise` เมื่อข้อมูลเข้าผิด
- ไล่บั๊กด้วย `f"{ค่า=}"`
"""

quiz = [
    ('`int("abc")` เกิด error ชนิดใด', "`ValueError`", ["`TypeError`", "`NameError`", "`SyntaxError`"], "ชนิดถูก (ข้อความ) แต่ค่าแปลงไม่ได้"),
    ("ควรอ่าน traceback จากไหนก่อน", "บรรทัดล่างสุด", ["บรรทัดบนสุด", "ตรงกลาง", "ไม่ต้องอ่าน"], "ล่างสุดบอกชนิดและสาเหตุ แล้วค่อยไล่ขึ้น"),
    ("โค้ดนี้พิมพ์อะไร\n```\ntry:\n    print(\"A\")\n    x = 1 / 0\n    print(\"B\")\nexcept ZeroDivisionError:\n    print(\"C\")\n```", "A C", ["A B C", "C", "A B"], "พังที่บรรทัดหาร จึงข้าม B ไป C"),
    ("`finally` ทำงานเมื่อไร", "เสมอ ไม่ว่าจะเกิดปัญหาหรือไม่", ["เฉพาะเมื่อเกิด error", "เฉพาะเมื่อไม่เกิด error", "เมื่อไม่มี `except`"], "ใช้เก็บกวาดงานที่ต้องทำแน่ ๆ"),
    ("ทำไม `except Exception: pass` จึงไม่ดี", "กลบบั๊กที่ไม่ได้คาดไว้จนหาไม่เจอ", ["ทำให้โปรแกรมช้า", "ผิดรูปแบบภาษา", "จับ error ไม่ได้เลย"], "โปรแกรมจะดูปกติทั้งที่ผิด"),
    ("ฟังก์ชันได้รับอายุติดลบ ควรทำอย่างไรดีที่สุด", '`raise ValueError("อายุติดลบไม่ได้")`', ["คืน `-1`", "คืน `None` เงียบ ๆ", "เปลี่ยนเป็น 0 โดยไม่บอก"], "ผู้เรียกจะรู้ทันทีว่าข้อมูลผิด"),
    ('`x = 5` แล้ว `print(f"{x=}")` ได้อะไร', "`x=5`", ["`5`", "`{x=}`", "`x`"], "`=` ท้ายชื่อทำให้พิมพ์ทั้งชื่อและค่า"),
]

tasks = [
    dict(
        title="แปลงอย่างปลอดภัย",
        ask="เขียน `to_int(text, default=0)` ที่คืนจำนวนเต็ม ถ้าแปลงไม่ได้ให้คืน `default` ต้องรับ `None` ได้โดยไม่พัง",
        start="def to_int(text, default=0):\n    return int(text)\n",
        hint="`int(None)` เกิด `TypeError` ส่วน `int('abc')` เกิด `ValueError` จับทั้งคู่ด้วยวงเล็บ",
        solution='def to_int(text, default=0):\n    try:\n        return int(text)\n    except (ValueError, TypeError):\n        return default\n\nprint(to_int("12"), to_int("abc"))',
        check='run()\neq("to_int(\'12\')", 12)\neq("to_int(\'abc\')", 0)\neq("to_int(\'\', -1)", -1)\neq("to_int(None, 9)", 9)',
    ),
    dict(
        title="โอนเงินอย่างรัดกุม",
        ask="""เขียน `transfer(accounts, sender, receiver, amount)` โดย `accounts` เป็น dict ชื่อกับยอดเงิน

- `amount` ไม่มากกว่า 0 ให้ `raise ValueError`
- ไม่มีชื่อผู้ส่งหรือผู้รับ ให้ `raise KeyError`
- เงินไม่พอ ให้ `raise ValueError`
- ผ่านทุกข้อแล้วจึงย้ายเงินใน `accounts`

ถ้าเกิดปัญหา ยอดเงินทุกคนต้องไม่เปลี่ยน""",
        start="def transfer(accounts, sender, receiver, amount):\n    accounts[sender] -= amount\n    accounts[receiver] += amount\n",
        hint="ตรวจทุกอย่างให้เสร็จก่อน แล้วค่อยแก้ยอดเงินในสองบรรทัดสุดท้าย",
        solution='def transfer(accounts, sender, receiver, amount):\n    if amount <= 0:\n        raise ValueError("จำนวนเงินต้องมากกว่า 0")\n    for name in (sender, receiver):\n        if name not in accounts:\n            raise KeyError(name)\n    if accounts[sender] < amount:\n        raise ValueError("เงินไม่พอ")\n    accounts[sender] -= amount\n    accounts[receiver] += amount',
        check='''run()
transfer = val("transfer")
acc = {"a": 100, "b": 50}
transfer(acc, "a", "b", 30)
need(acc == {"a": 70, "b": 80}, f"โอน 30 จาก a ไป b ควรได้ a=70 b=80 แต่ได้ {acc}")
for args, kind in [(("a", "b", 0), ValueError), (("a", "b", -5), ValueError), (("a", "x", 10), KeyError), (("x", "a", 10), KeyError), (("a", "b", 999), ValueError)]:
    acc = {"a": 100, "b": 50}
    try:
        transfer(acc, *args)
    except kind:
        pass
    else:
        need(False, f"transfer{args} ควร raise {kind.__name__}")
    need(acc == {"a": 100, "b": 50}, f"หลัง error ของ {args} ยอดเงินต้องไม่เปลี่ยน แต่เป็น {acc}")''',
    ),
    dict(
        title="ล่าบั๊ก",
        ask="ฟังก์ชันนี้ควรคืนค่าเฉลี่ยของเลขบวกในรายการ ถ้าไม่มีเลขบวกให้คืน `0` แต่มีบั๊กตรรกะซ่อนอยู่ 3 จุด ใช้ `print(f\"{total=}\")` ช่วยหา แล้วแก้",
        start="def average_positive(numbers):\n    total = 0\n    count = 1\n    for n in numbers:\n        if n >= 0:\n            total += n\n            count += 1\n    return total / count\n",
        hint="ดูค่าเริ่มของ `count`, ศูนย์นับเป็นเลขบวกไหม และจะเกิดอะไรถ้า `count` เป็น 0",
        solution="def average_positive(numbers):\n    total = 0\n    count = 0\n    for n in numbers:\n        if n > 0:\n            total += n\n            count += 1\n    if count == 0:\n        return 0\n    return total / count",
        check='run()\neq("average_positive([10, 20])", 15.0)\neq("average_positive([10, 0, 20, -5])", 15.0)\neq("average_positive([])", 0)\neq("average_positive([-1, 0])", 0)',
    ),
]
