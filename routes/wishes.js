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
    const result = await db.query(
      sql,
      [name, message, side, null, profileImageUrl, isAgreement ? 1 : 0, eventId]
    );

    res.status(201).json({ success: true, wishId: result.insertId });
  } catch (error) {
    console.error("❌ Error processing wish:", error);
    res.status(500).json({ error: "Failed to process wish" });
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
    const result = await db.query(
      sql,
      [name, message, side, imageUrl, null, 1, eventId]
    );

    res.status(201).json({ success: true, wishId: result.insertId, imageUrl });
  } catch (error) {
    console.error("❌ Upload snapshot to Cloudinary failed:", error);
    res.status(500).json({ error: "Image upload failed" });
  }
});

// ✅ GET /api/wishes?eventId=xxx - ดึงคำอวยพรของงาน (รองรับทั้ง slideshow และ dashboard)
router.get("/", async (req, res) => {
  try {
    const { eventId, showAll } = req.query;
    if (!eventId) return res.status(400).json({ error: "Missing eventId" });
    
    if (showAll === 'true') {
      // สำหรับ Dashboard - ดูทั้งหมด
      const results = await db.query(
        "SELECT id, image, profile_image, name, message, side, agreement, created_at FROM wishes2 WHERE event_id = ? ORDER BY created_at DESC",
        [eventId]
      );
      
      // แปลง field names ให้ตรงกับ frontend
      const wishes = results.map(wish => ({
        id: wish.id,
        image_url: wish.image,
        profile_image: wish.profile_image,
        name: wish.name,
        message: wish.message,
        side: wish.side,
        show_in_slideshow: wish.agreement === 1,
        created_at: wish.created_at
      }));
      
      res.json(wishes);
    } else {
      // สำหรับ Slideshow - เฉพาะรูป image (snapshot)
      const results = await db.query(
        "SELECT image FROM wishes2 WHERE event_id = ? AND image IS NOT NULL ORDER BY id DESC",
        [eventId]
      );
      res.json(results.map(r => r.image));
    }
  } catch (err) {
    console.error("❌ Get wishes error:", err);
    res.status(500).json({ error: "Database error" });
  }
}); 

// ✅ GET /api/wishes/:eventId
router.get("/:eventId", async (req, res) => {
  try {
    const { eventId } = req.params;
    const results = await db.query(
      "SELECT * FROM wishes2 WHERE event_id = ? ORDER BY created_at DESC",
      [eventId]
    );
    res.json(results);
  } catch (err) {
    console.error("❌ Get wishes error:", err);
    res.status(500).json({ error: "Failed to get wishes" });
  }
});

// ✅ GET /api/wishes/approved/:eventId
router.get("/approved/:eventId", async (req, res) => {
  try {
    const { eventId } = req.params;
    const results = await db.query(
      "SELECT * FROM wishes2 WHERE event_id = ? AND agreement = 1 ORDER BY created_at DESC",
      [eventId]
    );
    res.json(results);
  } catch (err) {
    console.error("❌ Get approved wishes error:", err);
    res.status(500).json({ error: "Failed to get approved wishes" });
  }
});

// ✅ DELETE /api/wishes/:id
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM wishes2 WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Delete wish error:", err);
    res.status(500).json({ error: "Failed to delete wish" });
  }
});

module.exports = router;
