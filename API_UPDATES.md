# API Updates for New Features

## การอัปเดต API และฐานข้อมูลสำหรับฟีเจอร์ใหม่

### ฟีเจอร์ที่เพิ่มเข้ามา:
1. **ไอคอนสำหรับฝ่ายเจ้าบ่าวและเจ้าสาว** - รองรับทั้งการเลือกจาก preset และอัปโหลดไฟล์
2. **ข้อมูลบัญชีธนาคาร** - สำหรับฝ่ายเจ้าบ่าวและเจ้าสาว
3. **QR Code** - สำหรับการโอนเงินผ่าน PromptPay และธนาคาร

### การเปลี่ยนแปลงในฐานข้อมูล:

#### ตาราง `events` - เพิ่มฟิลด์ใหม่:
```sql
-- ฟิลด์ใหม่สำหรับข้อมูลธนาคาร
show_bank_account BOOLEAN DEFAULT FALSE
groom_bank VARCHAR(50) NULL
groom_account_number VARCHAR(20) NULL
groom_account_name VARCHAR(100) NULL
groom_qr_code TEXT NULL
bride_bank VARCHAR(50) NULL
bride_account_number VARCHAR(20) NULL
bride_account_name VARCHAR(100) NULL
bride_qr_code TEXT NULL
```

### การเปลี่ยนแปลงใน API:

#### 1. POST `/api/events` - สร้างงานใหม่
**ฟิลด์ใหม่ที่รองรับ:**
- `showBankAccount` - แสดงข้อมูลบัญชีธนาคารหรือไม่
- `groom_bank` - ธนาคารฝ่ายเจ้าบ่าว
- `groom_account_number` - เลขบัญชีฝ่ายเจ้าบ่าว
- `groom_account_name` - ชื่อบัญชีฝ่ายเจ้าบ่าว
- `bride_bank` - ธนาคารฝ่ายเจ้าสาว
- `bride_account_number` - เลขบัญชีฝ่ายเจ้าสาว
- `bride_account_name` - ชื่อบัญชีฝ่ายเจ้าสาว

**ไฟล์ที่รองรับ:**
- `groomQRCode` - QR Code ฝ่ายเจ้าบ่าว
- `brideQRCode` - QR Code ฝ่ายเจ้าสาว
- `groom_icon_image` - ไอคอนฝ่ายเจ้าบ่าว (ไฟล์)
- `bride_icon_image` - ไอคอนฝ่ายเจ้าสาว (ไฟล์)

#### 2. PUT `/api/events/:id` - แก้ไขงาน
รองรับฟิลด์และไฟล์เดียวกับ POST

#### 3. GET `/api/events/:id` - ดึงข้อมูลงาน
ส่งกลับข้อมูลใหม่ทั้งหมดรวมถึง:
- ข้อมูลธนาคาร
- URL ของ QR Code
- URL ของไอคอน

### การอัปโหลดไฟล์:
- **ไอคอน** - อัปโหลดไปยัง folder `event_icons` ใน Cloudinary
- **QR Code** - อัปโหลดไปยัง folder `event_qrcodes` ใน Cloudinary

### การใช้งาน:

#### 1. รัน SQL script:
```bash
mysql -u username -p database_name < update_events_table.sql
```

#### 2. อัปเดต API:
ไฟล์ `routes/events.js` ได้รับการอัปเดตแล้ว

#### 3. ทดสอบ API:
```bash
# สร้างงานใหม่
curl -X POST http://localhost:3000/api/events \
  -F "title=งานแต่งงาน" \
  -F "eventDate=2024-12-25" \
  -F "showBankAccount=true" \
  -F "groom_bank=kbank" \
  -F "groom_account_number=123-4-56789-0" \
  -F "groom_account_name=นาย สมชาย ใจดี" \
  -F "bride_bank=scb" \
  -F "bride_account_number=987-6-54321-0" \
  -F "bride_account_name=นางสาว สมหญิง ใจดี"

# อัปโหลด QR Code
curl -X PUT http://localhost:3000/api/events/1 \
  -F "groomQRCode=@groom_qr.png" \
  -F "brideQRCode=@bride_qr.png"
```

### หมายเหตุ:
- ฟิลด์ใหม่ทั้งหมดเป็น optional
- ข้อมูลธนาคารจะแสดงเฉพาะเมื่อ `showBankAccount=true`
- QR Code และไอคอนจะถูกอัปโหลดไปยัง Cloudinary และเก็บ URL ไว้ในฐานข้อมูล 