// 📁 routes/templates.js
const express = require("express");
const router = express.Router();
const db = require("../db");

// POST /api/templates
router.post("/", async (req, res) => {
  const { name, background, frame, textbox, elements } = req.body;

  if (!name || !Array.isArray(elements)) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Insert into templates
    const [templateResult] = await conn.query(
      "INSERT INTO templates (name, background, frame, textbox) VALUES (?, ?, ?, ?)",
      [name, background, frame, textbox]
    );
    const templateId = templateResult.insertId;

    // Insert elements
    for (const el of elements) {
      const { type, text, src, x, y, width, height, fontSize } = el;
      await conn.query(
        `INSERT INTO template_elements (template_id, type, text, src, x, y, width, height, fontSize)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          templateId,
          type,
          type === "text" ? text : null,
          type === "image" ? src : null,
          x,
          y,
          width,
          height,
          fontSize || null,
        ]
      );
    }

    await conn.commit();
    res.json({ success: true, templateId });
  } catch (err) {
    await conn.rollback();
    console.error("❌ Failed to save template:", err);
    res.status(500).json({ error: "Failed to save template." });
  } finally {
    conn.release();
  }
});

module.exports = router;
