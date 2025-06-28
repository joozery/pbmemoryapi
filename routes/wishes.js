const express = require("express");
const router = express.Router();
const db = require("../db/db");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;

// 🔧 ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ✅ ตั้งค่า multer
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ✅ POST /api/wishes
router.post("/", upload.single("profile_image"), async (req, res) => {
  const { name, message, side, agreement, eventId } = req.body;

  if (!name || !message || !side || !eventId) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  let profileImageUrl = null;

  try {
    // ✅ อัปโหลดรูปโปรไฟล์ไปยัง Cloudinary ถ้ามี
    if (req.file) {
      const base64Image = `data:${
        req.file.mimetype
      };base64,${req.file.buffer.toString("base64")}`;
      const result = await cloudinary.uploader.upload(base64Image, {
        folder: `wishes/${eventId}`,
        public_id: `profile_${Date.now()}`,
      });
      profileImageUrl = result.secure_url;
    }

    const isAgreement = (() => {
      if (typeof agreement === "boolean") return agreement;
      if (typeof agreement === "string") {
        const val = agreement.toLowerCase().trim();
        return val === "true" || val === "1";
      }
      if (typeof agreement === "number") {
        return agreement === 1;
      }
      return false;
    })();

    // ✅ บันทึกลง MySQL (profile_image)
    const sql = `
      INSERT INTO wishes2 (name, message, side, image, profile_image, agreement, event_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    db.execute(
      sql,
      [name, message, side, null, profileImageUrl, isAgreement ? 1 : 0, eventId],
      (err, result) => {
        if (err) {
          console.error("❌ Insert wish error:", err);
          return res.status(500).json({ error: "Database error" });
        }

        res.status(201).json({ success: true, wishId: result.insertId });
      }
    );
  } catch (error) {
    console.error("❌ Upload profile image to Cloudinary failed:", error);
    res.status(500).json({ error: "Image upload failed" });
  }
});

// ✅ POST /api/wishes/image (สำหรับ snapshot jpeg)
router.post("/image", upload.single("image"), async (req, res) => {
  const { name, message, side, eventId } = req.body;
  if (!name || !message || !side || !eventId) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  let imageUrl = null;
  try {
    if (req.file) {
      // อัปโหลด jpeg ขึ้น Cloudinary
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `wishes/${eventId}`,
            format: "jpg",
            resource_type: "image",
            public_id: `wish_${Date.now()}`,
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      imageUrl = result.secure_url;
    }
    // บันทึกลง MySQL (image)
    const sql = `
      INSERT INTO wishes2 (name, message, side, image, profile_image, agreement, event_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    db.execute(
      sql,
      [name, message, side, imageUrl, null, 1, eventId],
      (err, result) => {
        if (err) {
          console.error("❌ Insert wish image error:", err);
          return res.status(500).json({ error: "Database error" });
        }
        res.status(201).json({ success: true, wishId: result.insertId, imageUrl });
      }
    );
  } catch (error) {
    console.error("❌ Upload snapshot to Cloudinary failed:", error);
    res.status(500).json({ error: "Image upload failed" });
  }
});

// ✅ GET /api/wishes?eventId=xxx - ดึงเฉพาะอวยพรที่มี image (snapshot) ของงานนั้น
router.get("/", (req, res) => {
  const { eventId } = req.query;
  if (!eventId) return res.status(400).json({ error: "Missing eventId" });
  db.query(
    "SELECT id, name, message, side, image FROM wishes2 WHERE event_id = ? AND image IS NOT NULL ORDER BY id DESC",
    [eventId],
    (err, results) => {
      if (err) return res.status(500).json({ error: "Database error" });
      res.json(results);
    }
  );
});

module.exports = router;
