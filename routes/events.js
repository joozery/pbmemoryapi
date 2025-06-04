const express = require('express');
const router = express.Router();
const multer = require('multer');
const db = require('../db/db');
const cloudinary = require('../db/cloudinary');

// ตั้งค่าการอัปโหลดภาพ
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ✅ POST /api/events - สร้างงานใหม่
router.post('/', upload.single('cover'), async (req, res) => {
  try {
    const {
      title,
      eventDate,
      showWishButton,
      wishButtonText,
      wishButtonBg,
      wishButtonTextColor,

      showSlipButton,
      slipButtonText,
      slipButtonBg,
      slipButtonTextColor,

      showViewWishesButton,
      viewWishesButtonText,
      viewWishesButtonBg,
      viewWishesButtonTextColor,

      groomLabel,
      brideLabel,
      groomIcon,
      brideIcon,
    } = req.body;

    let coverImageUrl = null;

    // ✅ อัปโหลดภาพหน้าปกขึ้น Cloudinary
    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'event_covers' },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });

      coverImageUrl = result.secure_url;
    }

    // ✅ บันทึกลง MySQL
    const sql = `
      INSERT INTO events (
        title, event_date, cover_image,

        show_wish_button, wish_button_text, wish_button_bg, wish_button_text_color,
        show_slip_button, slip_button_text, slip_button_bg, slip_button_text_color,
        show_view_wishes_button, view_wishes_button_text, view_wishes_button_bg, view_wishes_button_text_color,
        groom_label, bride_label, groom_icon, bride_icon
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      title,
      eventDate,
      coverImageUrl,

      showWishButton === 'true',
      wishButtonText,
      wishButtonBg,
      wishButtonTextColor,

      showSlipButton === 'true',
      slipButtonText,
      slipButtonBg,
      slipButtonTextColor,

      showViewWishesButton === 'true',
      viewWishesButtonText,
      viewWishesButtonBg,
      viewWishesButtonTextColor,
      groomLabel,
      brideLabel,
      groomIcon,
      brideIcon
    ];

    db.query(sql, values, (err, result) => {
      if (err) {
        console.error('❌ MySQL insert error:', err);
        return res.status(500).json({ error: 'Database error' });
      }

      res.status(201).json({ success: true, id: result.insertId });
    });
  } catch (error) {
    console.error('❌ Upload or insert error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// ✅ GET /api/events - ดึงรายการงานทั้งหมด
router.get('/', (req, res) => {
    const sql = 'SELECT * FROM events ORDER BY id DESC';
  
    db.query(sql, (err, results) => {
      if (err) {
        console.error('❌ MySQL fetch error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
  
      res.json(results);
    });
  });

  // ✅ GET /api/events/:id
router.get('/:id', (req, res) => {
    const sql = 'SELECT * FROM events WHERE id = ?';
    db.query(sql, [req.params.id], (err, results) => {
      if (err || results.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }
      res.json(results[0]);
    });
  });

  // ✅ DELETE /api/events/:id - ลบงาน
router.delete('/:id', (req, res) => {
    const sql = 'DELETE FROM events WHERE id = ?';
    db.query(sql, [req.params.id], (err, result) => {
      if (err) {
        console.error('❌ MySQL delete error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ success: true });
    });
  });

  // ✅ PUT /api/events/:id - แก้ไขงาน
router.put('/:id', upload.single('cover'), async (req, res) => {
    try {
      const {
        title,
        eventDate,
        showWishButton,
        wishButtonText,
        wishButtonBg,
        wishButtonTextColor,
  
        showSlipButton,
        slipButtonText,
        slipButtonBg,
        slipButtonTextColor,
  
        showViewWishesButton,
        viewWishesButtonText,
        viewWishesButtonBg,
        viewWishesButtonTextColor,

        groomLabel,
        brideLabel,
        groomIcon,
        brideIcon,
      } = req.body;
  
      let coverImageUrl = req.body.cover_image || null;

// ✅ ถ้ามีไฟล์ใหม่ ให้อัปโหลดขึ้น Cloudinary
if (req.file) {
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'event_covers' },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(req.file.buffer);
  });
  coverImageUrl = result.secure_url;
}

// ✅ ถ้าไม่มีทั้ง req.file และ coverImageUrl → ดึงจาก DB เดิม
if (!coverImageUrl) {
  const [rows] = await new Promise((resolve, reject) => {
    db.query("SELECT cover_image FROM events WHERE id = ?", [req.params.id], (err, result) => {
      if (err) return reject(err);
      resolve([result]);
    });
  });
  if (rows && rows.length > 0) {
    coverImageUrl = rows[0].cover_image;
  }
}
      const sql = `
        UPDATE events SET
          title = ?, event_date = ?, cover_image = ?,
          show_wish_button = ?, wish_button_text = ?, wish_button_bg = ?, wish_button_text_color = ?,
          show_slip_button = ?, slip_button_text = ?, slip_button_bg = ?, slip_button_text_color = ?,
          show_view_wishes_button = ?, view_wishes_button_text = ?, view_wishes_button_bg = ?, view_wishes_button_text_color = ?,
          groom_label = ?, bride_label = ?, groom_icon = ?, bride_icon = ?
        WHERE id = ?
      `;
  
      const values = [
        title,
        eventDate,
        coverImageUrl,
        showWishButton === 'true',
        wishButtonText,
        wishButtonBg,
        wishButtonTextColor,
        showSlipButton === 'true',
        slipButtonText,
        slipButtonBg,
        slipButtonTextColor,
        showViewWishesButton === 'true',
        viewWishesButtonText,
        viewWishesButtonBg,
        viewWishesButtonTextColor,
        groomLabel,
        brideLabel,
        groomIcon,
        brideIcon,
        req.params.id,
      ];
  
      db.query(sql, values, (err, result) => {
        if (err) {
          console.error('❌ MySQL update error:', err);
          return res.status(500).json({ error: 'Database error' });
        }
  
        res.json({ success: true });
      });
    } catch (error) {
      console.error('❌ Update event error:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // POST /api/wishes
router.post('/wishes', upload.single('image'), async (req, res) => {
    const { name, message, side, eventId } = req.body;
    let imageUrl = null;
  
    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream({ folder: 'wish_images' }, (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }).end(req.file.buffer);
      });
      imageUrl = result.secure_url;
    }
  
    const sql = `INSERT INTO wishes (event_id, name, message, side, image_url) VALUES (?, ?, ?, ?, ?)`;
    db.query(sql, [eventId, name, message, side, imageUrl], (err, result) => {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.status(201).json({ success: true });
    });
  });
  
  
  // ✅ export router หลังจากประกาศ route ทั้งหมด
  module.exports = router;

