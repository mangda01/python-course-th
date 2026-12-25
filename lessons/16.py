title = "สร้างชนิดข้อมูลเองด้วย class"

lesson = r"""
ที่ผ่านมาข้อมูลกับคำสั่งอยู่แยกกัน `class` รวมสองอย่างไว้ด้วยกัน: **ข้อมูล** ของสิ่งหนึ่ง และ **สิ่งที่มันทำได้** วิธีคิดนี้เรียกว่า OOP (การเขียนโปรแกรมเชิงวัตถุ)

## คลาสคือแบบพิมพ์ ออบเจกต์คือของที่พิมพ์ออกมา
```python
class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

    def bark(self):
        print(f"{self.name}: โฮ่ง!")

a = Dog("ด่าง", 3)
b = Dog("ขาว", 5)
a.bark()
b.bark()
print(a.age + b.age)
```

- `class Dog:` คือแบบพิมพ์ ชื่อคลาสขึ้นต้นด้วยตัวใหญ่
- `Dog("ด่าง", 3)` สร้างของจริงหนึ่งชิ้น เรียกว่าออบเจกต์
- `__init__` ทำงานอัตโนมัติตอนสร้าง ใช้ตั้งค่าเริ่มต้น
- `self.name` คือข้อมูลที่ติดกับออบเจกต์นั้น เรียกว่า attribute
- `bark` คือฟังก์ชันในคลาส เรียกว่า method

## self คืออะไร
`self` คือ "ตัวฉันเอง" เมื่อเขียน `a.bark()` Python ส่ง `a` เข้าไปเป็น `self` ให้ จึงรู้ว่าต้องใช้ชื่อของตัวไหน สองบรรทัดนี้เหมือนกัน

```python
class Dog:
    def __init__(self, name):
        self.name = name
    def bark(self):
        print(self.name, "เห่า")

a = Dog("ด่าง")
a.bark()
Dog.bark(a)
```

> ลืมใส่ `self` เป็นตัวแรกของ method คือข้อผิดพลาดอันดับหนึ่ง จะได้ข้อความว่า "takes 0 positional arguments but 1 was given"

## method ที่เปลี่ยนข้อมูล
```python
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("ต้องมากกว่า 0")
        self.balance += amount

    def withdraw(self, amount):
        if amount > self.balance:
            raise ValueError("เงินไม่พอ")
        self.balance -= amount

acc = Account("มะลิ", 100)
acc.deposit(50)
acc.withdraw(30)
print(acc.balance)
```

ข้อดีชัดเจน: กฎว่า "ห้ามถอนเกิน" อยู่ที่เดียวกับข้อมูล ใครใช้ก็ได้กฎนี้ไปด้วย

## __str__ และ __repr__: แสดงผลให้อ่านรู้เรื่อง
```python
class Item:
    def __init__(self, name, price):
        self.name = name
        self.price = price

    def __str__(self):
        return f"{self.name} ({self.price} บาท)"

    def __repr__(self):
        return f"Item({self.name!r}, {self.price})"

egg = Item("ไข่", 5)
print(egg)
print([egg])
```

`print` ใช้ `__str__` สำหรับคนทั่วไป ส่วนใน list ใช้ `__repr__` สำหรับคนเขียนโปรแกรม ถ้าจะเขียนอันเดียวให้เขียน `__repr__`

## attribute ของคลาส
```python
class Player:
    max_level = 99

    def __init__(self, name):
        self.name = name
        self.items = []

p1 = Player("ก้อง")
p2 = Player("ต้น")
p1.items.append("ดาบ")
print(p1.items, p2.items)
print(p1.max_level, Player.max_level)
```

`max_level` ใช้ร่วมกันทุกตัว ส่วน `items` เป็นของใครของมันเพราะสร้างใน `__init__`

> กับดัก: ถ้าเขียน `items = []` ไว้ระดับคลาส ผู้เล่นทุกคนจะใช้กระเป๋าใบเดียวกัน

## ชื่อขึ้นต้นด้วย _ และ @property
```python
class Circle:
    def __init__(self, radius):
        self._radius = radius

    @property
    def area(self):
        return 3.14159 * self._radius ** 2

c = Circle(10)
print(c.area)
```

- `_radius` เป็นสัญญากันว่า "ใช้ภายใน อย่าแตะจากข้างนอก" Python ไม่ได้ห้ามจริง
- `@property` ทำให้เรียก method เหมือน attribute ไม่ต้องใส่วงเล็บ เหมาะกับค่าที่คำนวณจากค่าอื่น

## ออบเจกต์อยู่ในออบเจกต์
```python
class Item:
    def __init__(self, name, price):
        self.name = name
        self.price = price

class Cart:
    def __init__(self):
        self.items = []

    def add(self, item):
        self.items.append(item)

    def total(self):
        return sum(i.price for i in self.items)

cart = Cart()
cart.add(Item("ไข่", 5))
cart.add(Item("นม", 15))
print(cart.total())
```

## ใช้คลาสเมื่อไร
- มีข้อมูลหลายอย่างที่ไปด้วยกัน **และ** มีการกระทำกับมัน ใช้คลาส
- มีแต่การคำนวณ ใช้ฟังก์ชันพอ
- มีแค่ข้อมูลธรรมดา ใช้ dict หรือ `dataclass` ในบทถัดไป

## สรุป
- `__init__` ตั้งค่าเริ่ม `self` คือตัวออบเจกต์เอง
- รายการของแต่ละตัวต้องสร้างใน `__init__`
- `__repr__` ช่วยให้ไล่บั๊กง่าย
"""

quiz = [
    ("`__init__` ทำงานเมื่อไร", "ตอนสร้างออบเจกต์", ["ตอนเขียน `class`", "ตอนเรียก method ครั้งแรก", "ตอนโปรแกรมจบ"], "`Dog(...)` จะเรียก `__init__` ให้เอง"),
    ("`self` หมายถึงอะไร", "ออบเจกต์ตัวที่กำลังถูกเรียก", ["ตัวคลาส", "ไฟล์ปัจจุบัน", "ตัวแปรรวมของทั้งโปรแกรม"], "`a.bark()` ส่ง `a` เป็น `self`"),
    ("ถ้า `class Cat` ไม่ต้องรับค่าอะไร สร้างออบเจกต์อย่างไร", "`c = Cat()`", ["`c = Cat`", "`c = new Cat()`", "`c = class Cat()`"], "ไม่ใส่วงเล็บจะได้ตัวคลาส ไม่ใช่ออบเจกต์"),
    ("โค้ดนี้พิมพ์อะไร\n```\nclass A:\n    box = []\nx = A()\ny = A()\nx.box.append(1)\nprint(y.box)\n```", "`[1]`", ["`[]`", "`None`", "เกิด error"], "`box` เป็นของคลาส ใช้ร่วมกันทุกตัว"),
    ("`print(obj)` เรียกใช้ method ใดก่อน", "`__str__`", ["`__print__`", "`__init__`", "`__repr__`"], "ถ้าไม่มี `__str__` จึงใช้ `__repr__`"),
    ("`@property` ทำให้อะไรเปลี่ยน", "เรียก method ได้โดยไม่ใส่วงเล็บ", ["ห้ามแก้คลาส", "ทำให้ method เร็วขึ้น", "ซ่อน method จากข้างนอก"], "ใช้กับค่าที่คำนวณจากข้อมูลอื่น"),
    ("ชื่อ `_balance` สื่อว่าอะไร", "ใช้ภายใน ไม่ควรแตะจากข้างนอก", ["Python ห้ามอ่านจากข้างนอก", "เป็นค่าคงที่", "เป็นตัวแปรของคลาสเท่านั้น"], "เป็นธรรมเนียม ไม่ได้บังคับจริง"),
]

tasks = [
    dict(
        title="สี่เหลี่ยม",
        ask="สร้างคลาส `Rectangle` รับ `width` และ `height` มี method `area()` และ `perimeter()` (เส้นรอบรูป) และ `is_square()` คืน `True` หรือ `False`",
        start="class Rectangle:\n    pass\n",
        hint="เก็บค่าด้วย `self.width = width` ใน `__init__` แล้วใช้ `self.width` ใน method",
        solution="class Rectangle:\n    def __init__(self, width, height):\n        self.width = width\n        self.height = height\n\n    def area(self):\n        return self.width * self.height\n\n    def perimeter(self):\n        return 2 * (self.width + self.height)\n\n    def is_square(self):\n        return self.width == self.height",
        check='run()\neq("Rectangle(3, 4).area()", 12)\neq("Rectangle(3, 4).perimeter()", 14)\neq("Rectangle(3, 4).is_square()", False)\neq("Rectangle(5, 5).is_square()", True)\neq("Rectangle(3, 4).width", 3)',
    ),
    dict(
        title="ผู้เล่นในเกม",
        ask="""สร้างคลาส `Player(name, hp=100)`

- `damage(n)` ลดเลือด แต่ไม่ต่ำกว่า 0
- `heal(n)` เพิ่มเลือด แต่ไม่เกินเลือดเริ่มต้นของตัวนั้น และถ้าตายแล้ว (เลือด 0) เติมไม่ได้
- `alive` เป็น property คืน `True` ถ้าเลือดมากกว่า 0
- `print(player)` ได้รูปแบบ `ก้อง 80/100`""",
        start="class Player:\n    def __init__(self, name, hp=100):\n        self.name = name\n        self.hp = hp\n",
        hint="เก็บ `self.max_hp = hp` แล้วใช้ `max(0, self.hp - n)` กับ `min(self.max_hp, self.hp + n)`",
        solution='class Player:\n    def __init__(self, name, hp=100):\n        self.name = name\n        self.hp = hp\n        self.max_hp = hp\n\n    @property\n    def alive(self):\n        return self.hp > 0\n\n    def damage(self, n):\n        self.hp = max(0, self.hp - n)\n\n    def heal(self, n):\n        if self.alive:\n            self.hp = min(self.max_hp, self.hp + n)\n\n    def __str__(self):\n        return f"{self.name} {self.hp}/{self.max_hp}"',
        check='''run()
p = val("Player('ก้อง')")
p.damage(30); p.heal(10)
need(str(p) == "ก้อง 80/100", f"โดน 30 แล้วเติม 10 ควรพิมพ์ 'ก้อง 80/100' แต่ได้ {str(p)!r}")
p.heal(500)
need(p.hp == 100, f"เติมเกินแล้วเลือดควรเป็น 100 แต่ได้ {p.hp}")
need(p.alive is True, "เลือดเต็ม alive ต้องเป็น True และเป็น property (ไม่ต้องใส่วงเล็บ)")
p.damage(999)
need(p.hp == 0 and p.alive is False, f"โดนหนักแล้วเลือดควรเป็น 0 และ alive เป็น False แต่ได้ {p.hp}, {p.alive}")
p.heal(50)
need(p.hp == 0, "ตายแล้วต้องเติมเลือดไม่ได้")
q = val("Player('ต้น', 50)")
q.damage(10); q.heal(100)
need(q.hp == 50, f"เลือดเริ่ม 50 เติมแล้วต้องไม่เกิน 50 แต่ได้ {q.hp}")''',
    ),
    dict(
        title="รายการงาน",
        ask="""สร้างคลาส `TodoList`

- `add(text)` เพิ่มงาน
- `done(text)` ทำเครื่องหมายว่าเสร็จ ถ้าไม่มีงานนี้ให้ `raise ValueError`
- `pending()` คืนรายการงานที่ยังไม่เสร็จ ตามลำดับที่เพิ่ม
- `len(todo)` ได้จำนวนงานทั้งหมด (ใช้ `__len__`)

แต่ละรายการต้องแยกข้อมูลกัน""",
        start="class TodoList:\n    pass\n",
        hint="เก็บเป็น dict `self.tasks = {}` ชื่องานกับ `True` หรือ `False` แล้ว `__len__` คืน `len(self.tasks)`",
        solution="class TodoList:\n    def __init__(self):\n        self.tasks = {}\n\n    def add(self, text):\n        self.tasks[text] = False\n\n    def done(self, text):\n        if text not in self.tasks:\n            raise ValueError(f\"ไม่มีงาน {text}\")\n        self.tasks[text] = True\n\n    def pending(self):\n        return [t for t, finished in self.tasks.items() if not finished]\n\n    def __len__(self):\n        return len(self.tasks)",
        check='''run()
T = val("TodoList")
a, b = T(), T()
for t in ("ล้างจาน", "ซักผ้า", "กวาดบ้าน"):
    a.add(t)
need(len(b) == 0, "TodoList สองตัวใช้ข้อมูลร่วมกัน ต้องสร้างที่เก็บใน __init__")
a.done("ซักผ้า")
need(a.pending() == ["ล้างจาน", "กวาดบ้าน"], f"pending ควรเหลือ ล้างจาน กับ กวาดบ้าน แต่ได้ {a.pending()}")
need(len(a) == 3, f"len ควรเป็น 3 แต่ได้ {len(a)}")
try:
    a.done("ไม่มีจริง")
except ValueError:
    pass
else:
    need(False, "done กับงานที่ไม่มี ต้อง raise ValueError")''',
    ),
]
