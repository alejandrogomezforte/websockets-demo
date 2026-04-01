const fs = require("fs");
const path = require("path");

const dataPath = path.join(__dirname, "..", "data", "emails.json");
let emails = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
let nextId = Math.max(...emails.map((e) => e.id)) + 1;

function getEmails({ archived = false } = {}) {
  return emails.filter((e) => e.archived === archived);
}

function getEmailById(id) {
  return emails.find((e) => e.id === id) || null;
}

function addEmail(data) {
  const email = {
    id: nextId++,
    from: data.from,
    to: data.to,
    subject: data.subject,
    body: data.body,
    read: false,
    archived: false,
    timestamp: new Date().toISOString(),
  };
  emails.push(email);
  return email;
}

const MUTABLE_FIELDS = ["from", "to", "subject", "body", "read", "archived"];

function updateEmail(id, data) {
  const email = emails.find((e) => e.id === id);
  if (!email) return null;
  for (const key of MUTABLE_FIELDS) {
    if (key in data) {
      email[key] = data[key];
    }
  }
  return email;
}

function deleteEmail(id) {
  const index = emails.findIndex((e) => e.id === id);
  if (index === -1) return false;
  emails.splice(index, 1);
  return true;
}

function getNextId() {
  return nextId;
}

module.exports = { getEmails, getEmailById, addEmail, updateEmail, deleteEmail, getNextId };
