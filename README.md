# PBPhoto API

REST API สำหรับระบบจัดการงานถ่ายภาพและการ์ด

## ปัญหาที่แก้ไขแล้ว 🔧

### 1. Database Connection Issues
- **ปัญหา**: ใช้ `db.execute()` แทน `connection.query()` ในบางไฟล์
- **แก้ไข**: เพิ่ม `connection.execute = connection.query.bind(connection)` ใน `db/db.js`

### 2. Environment Variables
- **ปัญหา**: JWT_SECRET และ environment variables อื่นๆ อาจไม่ได้ตั้งค่า
- **แก้ไข**: เพิ่มการตรวจสอบ environment variables ใน startup และสร้างสคริปต์ `check-env.js`

### 3. Error Handling
- **ปัญหา**: การจัดการ error ที่ไม่สมบูรณ์
- **แก้ไข**: เพิ่ม error handling middleware และ graceful shutdown

### 4. Express 5 Path-to-RegExp Issues
- **ปัญหา**: Express 5.1.0 มีปัญหาความเข้ากันได้กับ path-to-regexp โดยเฉพาะ route patterns ที่ซับซ้อน
- **แก้ไข**: Downgrade Express เป็น version 4.19.2 และปรับลำดับ routes ให้ specific routes มาก่อน generic routes

## การติดตั้งและใช้งาน 🚀

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. ตั้งค่า Environment Variables
สร้างไฟล์ `.env` ในโฟลเดอร์ root:

```env
# Database Configuration
DB_HOST=your_mysql_host
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=your_database_name

# JWT Secret for authentication  
JWT_SECRET=your_super_secret_jwt_key_here

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Port (optional)
PORT=5000
```

### 3. ตรวจสอบ Environment Variables
```bash
npm run check-env
```

### 4. รันแอปพลิเคชัน
```bash
# Production
npm start

# Development with logging
npm run dev

# Debug mode
npm run debug
```

## API Endpoints 📋

### Admin Routes (`/api/admin`)
- `POST /register` - สมัครแอดมิน
- `POST /login` - เข้าสู่ระบบแอดมิน
- `GET /me` - ดูข้อมูลแอดมิน

### Events Routes (`/api/events`)
- `GET /` - ดึงรายการงานทั้งหมด
- `POST /` - สร้างงานใหม่
- `GET /:id` - ดูรายละเอียดงาน
- `PUT /:id` - แก้ไขงาน
- `DELETE /:id` - ลบงาน

### Templates Routes (`/api/templates`)
- `GET /` - ดึงเทมเพลตทั้งหมด
- `POST /` - สร้างเทมเพลตใหม่
- `GET /:id` - ดูรายละเอียดเทมเพลต
- `PUT /:id` - แก้ไขเทมเพลต

### Card Assets Routes (`/api/card-assets`)
- `POST /upload` - อัปโหลด asset

### Wishes Routes (`/api/wishes`)
- `POST /` - สร้างความปรารถนา
- `POST /image` - อัปโหลดภาพความปรารถนา
- `GET /` - ดึงรายการความปรารถนา

### Slips Routes (`/api/slips`)
- `POST /upload` - อัปโหลดสลิป

## Database Schema 💾

### Tables Required:
- `admins` - ข้อมูลแอดมิน
- `events` - ข้อมูลงาน
- `templates` - เทมเพลตการ์ด
- `template_elements` - องค์ประกอบของเทมเพลต
- `event_templates` - ความสัมพันธ์ระหว่างงานและเทมเพลต
- `card_assets` - ไฟล์ asset
- `wishes2` - ความปรารถนา
- `slips` - สลิปการโอนเงิน

## Troubleshooting 🔍

### 1. Server Error 500 ใน /api/admin/login
```bash
# ตรวจสอบ environment variables
npm run check-env

# ตรวจสอบ logs
npm run dev
```

### 2. Database Connection Error
- ตรวจสอบ DB_HOST, DB_USER, DB_PASSWORD, DB_NAME ใน `.env`
- ตรวจสอบว่า MySQL server ทำงานอยู่
- ตรวจสอบการเชื่อมต่อ network

### 3. JWT Token Error
- ตรวจสอบ JWT_SECRET ใน `.env`
- JWT_SECRET ต้องเป็น string ที่ยาวและซับซ้อน

### 4. Cloudinary Upload Error
- ตรวจสอบ CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
- ตรวจสอบ quota ของ Cloudinary account

## Development Notes 📝

### การเปลี่ยนแปลงล่าสุด:
1. ✅ แก้ไข database connection compatibility (`db.execute` method)
2. ✅ เพิ่ม environment variables validation
3. ✅ ปรับปรุง error handling และ logging
4. ✅ เพิ่ม graceful shutdown
5. ✅ เพิ่มสคริปต์ debug และ environment check
6. ✅ แก้ไข Express version จาก 5.1.0 เป็น 4.19.2 (แก้ปัญหา path-to-regexp)
7. ✅ ปรับลำดับ routes เพื่อป้องกัน route conflicts

### สำหรับ Production (Heroku):
- ตั้งค่า environment variables ใน Heroku Dashboard
- ใช้ `Procfile: web: node server.js`
- ตรวจสอบ logs ด้วย `heroku logs --tail` 