const express = require("express");
const router = express.Router();
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const db = require("../db/db");
const cloudinary = require("../db/cloudinary");
const streamifier = require("streamifier");

// ใช้ multer แบบ memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage });

// POST /api/card-assets (upload)
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const { type } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ error: "No file uploaded" });

    const cloudStream = cloudinary.uploader.upload_stream(
      {
        folder: `pbphotobooth/${type}`,
        public_id: uuidv4(),
        resource_type: "image",
      },
      async (error, result) => {
        if (error) return res.status(500).json({ error: error.message });

        try {
          const sql = "INSERT INTO card_assets (type, filename, url) VALUES (?, ?, ?)";
          const dbRes = await db.query(sql, [type, file.originalname, result.secure_url]);

          res.json({
            id: dbRes.insertId,
            type,
            filename: file.originalname,
            url: result.secure_url,
          });
        } catch (err) {
          console.error("❌ Database insert error:", err);
          res.status(500).json({ error: err.message });
        }
      }
    );

    streamifier.createReadStream(file.buffer).pipe(cloudStream);
  } catch (err) {
    console.error("❌ Upload error:", err);
    res.status(500).json({ error: "Upload failed" });
  }
});

// GET /api/card-assets (list)
router.get("/", async (req, res) => {
  try {
    const results = await db.query("SELECT * FROM card_assets ORDER BY uploaded_at DESC");
    res.json(results);
  } catch (err) {
    console.error("❌ Get card assets error:", err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/card-assets/:id
router.delete("/:id", (req, res) => {
  const id = req.params.id;
  db.query("DELETE FROM card_assets WHERE id = ?", [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Deleted" });
  });
});

module.exports = router;
