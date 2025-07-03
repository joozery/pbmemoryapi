const express = require("express");
const router = express.Router();
const db = require("../db/db"); // เชื่อมต่อฐานข้อมูลแบบ mysql2 ปกติ (ไม่ใช่ promise)

// POST /api/templates
router.post("/", async (req, res) => {
  try {
    const {
      name,
      background,
      frame,
      textbox,
      elements,
      framePosition,
      frameSize,
      textboxProps,
    } = req.body;

    const insertQuery = `
        INSERT INTO templates 
        (name, background, frame, textbox,
         frame_x, frame_y, frame_width, frame_height,
         textbox_x, textbox_y, textbox_width, textbox_height, textbox_rotate)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

    const insertValues = [
      name,
      background,
      frame,
      textbox,
      framePosition?.x || 0,
      framePosition?.y || 0,
      frameSize?.width || 0,
      frameSize?.height || 0,
      textboxProps?.x || 0,
      textboxProps?.y || 0,
      textboxProps?.width || 0,
      textboxProps?.height || 0,
      textboxProps?.rotate || 0,
    ];

    const result = await db.execute(insertQuery, insertValues);
    const templateId = result.insertId;

    if (!elements || elements.length === 0) {
      return res.status(201).json({ success: true, templateId });
    }

    // Insert elements using Promise.all
    const insertTasks = elements.map((el) => {
      return db.execute(
        `INSERT INTO template_elements 
           (template_id, type, text, src, x, y, width, height, fontSize)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          templateId,
          el.type,
          el.text || null,
          el.src || null,
          el.x,
          el.y,
          el.width,
          el.height,
          el.fontSize || null,
        ]
      );
    });

    await Promise.all(insertTasks);
    res.status(201).json({ success: true, templateId });
  } catch (err) {
    console.error("❌ Insert template error:", err);
    res.status(500).json({ error: "Template insert failed" });
  }
});

// GET /api/templates
// router.get("/", (req, res) => {
//   db.execute("SELECT * FROM templates ORDER BY created_at DESC", (err, results) => {
//     if (err) {
//       console.error("❌ Get templates error:", err);
//       return res.status(500).json({ error: "Internal server error" });
//     }

//     res.json(results);
//   });
// });
// GET /api/templates
router.get("/", async (req, res) => {
  try {
    const templates = await db.execute("SELECT * FROM templates ORDER BY created_at DESC");

    if (!templates.length) {
      return res.json([]);
    }

    // ดึง elements ของทุก template
    const elementResults = await db.query("SELECT * FROM template_elements");

    // map element ใส่แต่ละ template
    const templatesWithElements = templates.map((tpl) => {
      const elements = elementResults.filter(
        (el) => el.template_id === tpl.id
      );
      return {
        ...tpl,
        elements,
      };
    });

    res.json(templatesWithElements);
  } catch (err) {
    console.error("❌ Get templates error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/templates/event/:id - ดึง templates + elements ที่เลือกไว้สำหรับ event นั้น
router.get("/event/:id", async (req, res) => {
  try {
    const eventId = req.params.id;

    // 1️⃣ โหลด template ที่ใช้ใน event
    const sqlTpl = `
      SELECT 
        et.template_id,
        t.name,
        t.id,
        t.background,
        t.frame,
        t.textbox,
        t.frame_x,
        t.frame_y,
        t.frame_width,
        t.frame_height,
        t.textbox_x,
        t.textbox_y,
        t.textbox_width,
        t.textbox_height,
        t.textbox_rotate
      FROM event_templates et
      JOIN templates t ON et.template_id = t.id
      WHERE et.event_id = ?
    `;

    const templates = await db.query(sqlTpl, [eventId]);

    if (!templates.length) {
      return res.json([]);
    }

    // 2️⃣ โหลด template elements ทั้งหมดที่เกี่ยวข้อง
    const templateIds = templates.map(t => t.id);
    const sqlEl = `
      SELECT * FROM template_elements
      WHERE template_id IN (?)
    `;

    const elements = await db.query(sqlEl, [templateIds]);

    // 3️⃣ map elements ใส่ในแต่ละ template
    const templatesWithElements = templates.map(tpl => {
      const tplElements = elements.filter(el => el.template_id === tpl.id);
      return {
        ...tpl,
        elements: tplElements
      };
    });

    res.json(templatesWithElements);
  } catch (err) {
    console.error("❌ Load templates by event failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/templates/:id - ดึง template พร้อม elements
router.get("/:id", async (req, res) => {
  try {
    const templateId = req.params.id;

    const templateResults = await db.execute(
      "SELECT * FROM templates WHERE id = ?",
      [templateId]
    );

    if (templateResults.length === 0) {
      return res.status(404).json({ error: "Template not found" });
    }

    const template = templateResults[0];

    const elementResults = await db.execute(
      "SELECT * FROM template_elements WHERE template_id = ?",
      [templateId]
    );

    res.json({ ...template, elements: elementResults });
  } catch (err) {
    console.error("❌ Get template error:", err);
    res.status(500).json({ error: "Template fetch failed" });
  }
});

// PUT /api/templates/:id - แก้ไข template + ลบและเพิ่ม elements ใหม่
router.put("/:id", async (req, res) => {
  try {
    const templateId = req.params.id;
    const {
      name,
      background,
      frame,
      textbox,
      elements,
      framePosition,
      frameSize,
      textboxProps,
    } = req.body;

    // อัปเดต template
    await db.execute(
      `UPDATE templates 
         SET name = ?, background = ?, frame = ?, textbox = ?, 
             frame_x = ?, frame_y = ?, frame_width = ?, frame_height = ?, 
             textbox_x = ?, textbox_y = ?, textbox_width = ?, textbox_height = ?, textbox_rotate = ?
         WHERE id = ?`,
      [
        name,
        background,
        frame,
        textbox,
        framePosition?.x || 0,
        framePosition?.y || 0,
        frameSize?.width || 0,
        frameSize?.height || 0,
        textboxProps?.x || 0,
        textboxProps?.y || 0,
        textboxProps?.width || 0,
        textboxProps?.height || 0,
        textboxProps?.rotate || 0,
        templateId,
      ]
    );

    // ลบ elements เก่า
    await db.execute(
      "DELETE FROM template_elements WHERE template_id = ?",
      [templateId]
    );

    // เพิ่ม elements ใหม่
    const insertTasks = elements.map((el) => {
      return db.execute(
        `INSERT INTO template_elements (template_id, type, text, src, x, y, width, height, fontSize)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          templateId,
          el.type,
          el.text || null,
          el.src || null,
          el.x,
          el.y,
          el.width,
          el.height,
          el.fontSize || null,
        ]
      );
    });

    await Promise.all(insertTasks);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Update template error:", err);
    res.status(500).json({ error: "Update failed" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = req.params.id;

    const result = await db.execute("DELETE FROM templates WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "ไม่พบเทมเพลต" });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("❌ ลบ template ล้มเหลว:", err);
    res.status(500).json({ error: "Delete failed" });
  }
});

module.exports = router;
