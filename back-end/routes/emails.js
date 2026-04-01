const express = require("express");
const store = require("../store");
const {
  broadcastEmailsUpdated,
  broadcastEmailArchived,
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
  broadcastEmailsUpdated(req.app.get("wss"));
});

// PUT /api/emails/:id — update an email
router.put("/:id", (req, res) => {
  const isArchiving = req.body.archived === true;
  const emailId = Number(req.params.id);
  const email = store.updateEmail(emailId, req.body);
  if (!email) return res.status(404).json({ error: "Email not found" });
  res.json(email);

  const wss = req.app.get("wss");
  broadcastEmailsUpdated(wss);
  if (isArchiving) {
    broadcastEmailArchived(wss, emailId);
  }
});

// DELETE /api/emails/:id — hard delete
router.delete("/:id", (req, res) => {
  const deleted = store.deleteEmail(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Email not found" });
  res.status(204).end();
  broadcastEmailsUpdated(req.app.get("wss"));
});

module.exports = router;
