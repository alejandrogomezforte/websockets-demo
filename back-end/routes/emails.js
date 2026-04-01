const express = require("express");
const store = require("../store");
const {
  broadcastEmailCreated,
  broadcastEmailUpdated,
} = require("../ws/broadcast");

const router = express.Router();

// GET /api/emails — list emails (non-archived by default)
router.get("/", (req, res) => {
  const archived = req.query.archived === "true";
  const emails = store.getEmails({ archived });
  res.json(emails);
});

// GET /api/emails/:id — get single email
router.get("/:id", (req, res) => {
  const email = store.getEmailById(Number(req.params.id));
  if (!email) return res.status(404).json({ error: "Email not found" });
  res.json(email);
});

// POST /api/emails — send a new email
router.post("/", (req, res) => {
  const { from, to, subject, body } = req.body;
  if (!from || !to || !subject || !body) {
    return res
      .status(400)
      .json({ error: "Fields from, to, subject, and body are required" });
  }
  const email = store.addEmail({ from, to, subject, body });
  res.status(201).json(email);
  broadcastEmailCreated(req.app.get("wss"), email);
});

// PUT /api/emails/:id — update an email
router.put("/:id", (req, res) => {
  const email = store.updateEmail(Number(req.params.id), req.body);
  if (!email) return res.status(404).json({ error: "Email not found" });
  res.json(email);
  broadcastEmailUpdated(req.app.get("wss"), email);
});

module.exports = router;
