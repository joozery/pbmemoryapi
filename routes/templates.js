const express = require("express");
const router = express.Router();
const db = require("../db/db"); // เชื่อมต่อฐานข้อมูลแบบ mysql2 ปกติ (ไม่ใช่ promise)

// POST /api/templates
router.post("/", (req, res) => {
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

  db.execute(insertQuery, insertValues, (err, result) => {
    if (err) {
      console.error("❌ Insert template error:", err);
      return res.status(500).json({ error: "DB error" });
    }

    const templateId = result.insertId;

    if (!elements || elements.length === 0) {
      return res.status(201).json({ success: true, templateId });
    }

    const insertTasks = elements.map((el) => {
      return new Promise((resolve, reject) => {
        db.execute(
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
          ],
          (err) => {
            if (err) return reject(err);
            resolve();
          }
        );
      });
    });

    Promise.all(insertTasks)
      .then(() => {
        res.status(201).json({ success: true, templateId });
      })
      .catch((err) => {
        console.error("❌ Insert element error:", err);
        res.status(500).json({ error: "Element insert failed" });
      });
  });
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
router.get("/", (req, res) => {
  db.execute(
    "SELECT * FROM templates ORDER BY created_at DESC",
    async (err, templates) => {
      if (err) {
        console.error("❌ Get templates error:", err);
        return res.status(500).json({ error: "Internal server error" });
      }

      if (!templates.length) {
        return res.json([]);
      }

      try {
        // ดึง elements ของทุก template
        const [elementResults] = await new Promise((resolve, reject) => {
          db.query("SELECT * FROM template_elements", (err, results) => {
            if (err) return reject(err);
            resolve([results]);
          });
        });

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
      } catch (e) {
        console.error("❌ Get template elements error:", e);
        res.status(500).json({ error: "Element fetch error" });
      }
    }
  );
});

// GET /api/templates/:id - ดึง template พร้อม elements
router.get("/:id", (req, res) => {
  const templateId = req.params.id;

  db.execute(
    "SELECT * FROM templates WHERE id = ?",
    [templateId],
    (err, templateResults) => {
      if (err || templateResults.length === 0) {
        console.error("❌ Get template error:", err);
        return res.status(404).json({ error: "Template not found" });
      }

      const template = templateResults[0];

      db.execute(
        "SELECT * FROM template_elements WHERE template_id = ?",
        [templateId],
        (err, elementResults) => {
          if (err) {
            console.error("❌ Get template elements error:", err);
            return res.status(500).json({ error: "Element fetch failed" });
          }

          res.json({ ...template, elements: elementResults });
        }
      );
    }
  );
});

// PUT /api/templates/:id - แก้ไข template + ลบและเพิ่ม elements ใหม่
router.put("/:id", (req, res) => {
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

  db.execute(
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
    ],
    (err) => {
      if (err) {
        console.error("❌ Update template error:", err);
        return res.status(500).json({ error: "Update failed" });
      }

      db.execute(
        "DELETE FROM template_elements WHERE template_id = ?",
        [templateId],
        (err) => {
          if (err) {
            console.error("❌ Delete old elements error:", err);
            return res.status(500).json({ error: "Delete elements failed" });
          }

          const insertTasks = elements.map((el) => {
            return new Promise((resolve, reject) => {
              db.execute(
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
                ],
                (err) => {
                  if (err) return reject(err);
                  resolve();
                }
              );
            });
          });

          Promise.all(insertTasks)
            .then(() => res.json({ success: true }))
            .catch((err) => {
              console.error("❌ Insert updated elements error:", err);
              res.status(500).json({ error: "Insert elements failed" });
            });
        }
      );
    }
  );
});

router.delete("/:id", (req, res) => {
  const id = req.params.id;

  db.execute("DELETE FROM templates WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error("❌ ลบ template ล้มเหลว:", err);
      return res.status(500).json({ error: "Delete failed" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "ไม่พบเทมเพลต" });
    }

    return res.json({ success: true });
  });
});

// GET /api/templates/event/:id - ดึง templates ที่เลือกไว้สำหรับ event นั้น
// router.get("/event/:id", (req, res) => {
//   const eventId = req.params.id;
//   const sql = `
//       SELECT et.template_id, t.name, t.id , t.background , t.frame , t.textbox , t.frame_x , t.frame_y , t.frame_width , t.frame_height , t.textbox_x , t.textbox_y , t.textbox_width , t.textbox_height , t.textbox_rotate
//       FROM event_templates et
//       JOIN templates t ON et.template_id = t.id
//       WHERE et.event_id = ?
//     `;
//   db.query(sql, [eventId], (err, results) => {
//     if (err) {
//       console.error("❌ Load templates by event failed:", err);
//       return res.status(500).json({ error: "Server error" });
//     }
//     res.json(results);
//   });
// });


// GET /api/templates/event/:id - ดึง templates + elements ที่เลือกไว้สำหรับ event นั้น
router.get("/event/:id", (req, res) => {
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

  db.query(sqlTpl, [eventId], (err, templates) => {
    if (err) {
      console.error("❌ Load templates by event failed:", err);
      return res.status(500).json({ error: "Server error" });
    }

    if (!templates.length) {
      return res.json([]);
    }

    // 2️⃣ โหลด template elements ทั้งหมดที่เกี่ยวข้อง
    const templateIds = templates.map(t => t.id);
    const sqlEl = `
      SELECT * FROM template_elements
      WHERE template_id IN (?)
    `;

    db.query(sqlEl, [templateIds], (err, elements) => {
      if (err) {
        console.error("❌ Load template elements failed:", err);
        return res.status(500).json({ error: "Server error" });
      }

      // 3️⃣ map elements ใส่ในแต่ละ template
      const templatesWithElements = templates.map(tpl => {
        const tplElements = elements.filter(el => el.template_id === tpl.id);
        return {
          ...tpl,
          elements: tplElements
        };
      });

      res.json(templatesWithElements);
    });
  });
});


module.exports = router;
