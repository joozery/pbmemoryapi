const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const connection = require('../db/db');
require('dotenv').config();

// Check if required environment variables are set
if (!process.env.JWT_SECRET) {
  console.error('❌ CRITICAL: JWT_SECRET is not set in environment variables');
  process.exit(1);
}

// ✅ REGISTER ADMIN
router.post('/register', async (req, res) => {
  const email = req.body.email?.trim();
  const password = req.body.password?.trim();
  const { name } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: 'กรุณากรอกข้อมูลให้ครบ' });
  }

  const checkSql = 'SELECT * FROM admins WHERE email = ?';
  connection.query(checkSql, [email], async (err, results) => {
    if (err) return res.status(500).json({ error: 'Database error' });

    if (results.length > 0) {
      return res.status(409).json({ error: 'อีเมลนี้ถูกใช้แล้ว' });
    }

    try {
      const hashed = await bcrypt.hash(password, 10);
      const insertSql = 'INSERT INTO admins (email, password, name, role) VALUES (?, ?, ?, ?)';
      connection.query(insertSql, [email, hashed, name, 'admin'], (err2) => {
        if (err2) return res.status(500).json({ error: 'ไม่สามารถสร้างบัญชีได้' });

        console.log(`✅ สมัครแอดมินใหม่: ${email}`);
        res.status(201).json({ message: 'สร้างบัญชีแอดมินสำเร็จ' });
      });
    } catch (e) {
      return res.status(500).json({ error: 'เกิดข้อผิดพลาดขณะเข้ารหัสรหัสผ่าน' });
    }
  });
});

// ✅ LOGIN ADMIN
router.post('/login', (req, res) => {
  const email = req.body.email?.trim();
  const password = req.body.password?.trim();

  if (!email || !password) {
    return res.status(400).json({ error: 'กรุณากรอกอีเมลและรหัสผ่าน' });
  }

  const sql = 'SELECT * FROM admins WHERE email = ?';
  connection.query(sql, [email], async (err, results) => {
    if (err) {
      console.error('❌ Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    console.log('📥 Email ที่รับมา:', email);
    console.log('🧾 ผลลัพธ์ DB:', results);

    if (results.length === 0) {
      return res.status(401).json({ error: 'ไม่พบผู้ใช้งาน' });
    }

    const admin = results[0];

    if (!admin.password || typeof admin.password !== 'string') {
      return res.status(401).json({ error: 'บัญชีนี้ไม่มีรหัสผ่านที่ถูกต้อง' });
    }

    try {
      const isHashed = admin.password.startsWith('$2b$');

      if (isHashed) {
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
          console.warn(`🔒 bcrypt.compare ล้มเหลว: password ไม่ตรงสำหรับ ${email}`);
          return res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' });
        }
      } else {
        if (password !== admin.password) {
          console.warn(`🔐 plain password ไม่ตรง: ${password} ≠ ${admin.password}`);
          return res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' });
        }
      }
    } catch (err) {
      console.error('❌ Password check error:', err);
      return res.status(500).json({ error: 'เกิดข้อผิดพลาดในการตรวจสอบรหัสผ่าน' });
    }

    // Double check JWT_SECRET before creating token
    if (!process.env.JWT_SECRET) {
      console.error('❌ JWT_SECRET ไม่ได้ตั้งค่าใน .env');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    try {
      const token = jwt.sign(
        { id: admin.id, email: admin.email, role: admin.role },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      );

      console.log(`✅ Admin ${admin.email} login สำเร็จ | สร้าง token แล้ว`);

      res.json({
        message: 'เข้าสู่ระบบสำเร็จ',
        token,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        },
      });
    } catch (jwtError) {
      console.error('❌ JWT Token creation error:', jwtError);
      return res.status(500).json({ error: 'Token creation failed' });
    }
  });
});

// ✅ MIDDLEWARE: ตรวจ token
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token ไม่ถูกต้อง' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token หมดอายุหรือไม่ถูกต้อง' });
  }
};

// ✅ [GET] /api/admin/me
router.get('/me', authMiddleware, (req, res) => {
  res.json({
    message: 'ข้อมูลผู้ใช้',
    admin: req.admin,
  });
});

module.exports = router;
