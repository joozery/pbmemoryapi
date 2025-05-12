const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const connection = require('../db/db');
require('dotenv').config();

// [POST] /api/admin/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'กรุณากรอกอีเมลและรหัสผ่าน' });
  }

  const sql = 'SELECT * FROM admins WHERE email = ?';
  connection.query(sql, [email], async (err, results) => {
    if (err) {
      console.error('❌ Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    if (results.length === 0) {
      return res.status(401).json({ error: 'ไม่พบผู้ใช้งาน' });
    }

    const admin = results[0];

    if (!admin.password) {
      return res.status(401).json({ error: 'บัญชีนี้ไม่มีรหัสผ่าน' });
    }

    try {
      const isHashed = admin.password.startsWith('$2b$');

      if (isHashed) {
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
          return res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' });
        }
      } else {
        // เปรียบเทียบ plain-text
        if (password !== admin.password) {
          return res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' });
        }
      }
    } catch (err) {
      console.error('❌ Password check error:', err);
      return res.status(500).json({ error: 'เกิดข้อผิดพลาดในการตรวจสอบรหัสผ่าน' });
    }

    if (!process.env.JWT_SECRET) {
      console.error('❌ JWT_SECRET ไม่ได้ตั้งค่าใน .env');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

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
  });
});

module.exports = router;
