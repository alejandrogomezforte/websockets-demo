const store = require("../store");
const { broadcastToRoom } = require("./rooms");
const { getUserIdByEmail } = require("../auth");

let seq = 0;

function getCurrentSeq() {
  return seq;
}

function buildSyncPayload(userEmail) {
  const opts = userEmail ? { userEmail } : {};
  const emails = store.getEmails(opts);
  const archivedEmails = store.getEmails({ ...opts, archived: true });
  return {
    type: "emails_sync",
    seq,
    emails,
    archivedEmails,
    unreadCount: emails.filter((e) => !e.read).length,
  };
}

function broadcastEmailCreated(email) {
  const payload = { type: "email_created", email, seq: ++seq };
  // Notify shared inbox
  broadcastToRoom("inbox:all", payload);
  // Notify the recipient's personal room
  const recipientId = getUserIdByEmail(email.to);
  if (recipientId) {
    broadcastToRoom(`inbox:${recipientId}`, payload);
  }
  // Notify the sender's personal room
  const senderId = getUserIdByEmail(email.from);
  if (senderId) {
    broadcastToRoom(`inbox:${senderId}`, payload);
  }
}

function broadcastEmailUpdated(email) {
  const payload = { type: "email_updated", email, seq: ++seq };
  // Notify shared inbox (archive/unarchive affects everyone)
  broadcastToRoom("inbox:all", payload);
  // Notify the recipient's personal room
  const recipientId = getUserIdByEmail(email.to);
  if (recipientId) {
    broadcastToRoom(`inbox:${recipientId}`, payload);
  }
  // Notify the sender's personal room
  const senderId = getUserIdByEmail(email.from);
  if (senderId) {
    broadcastToRoom(`inbox:${senderId}`, payload);
  }
}

module.exports = {
  getCurrentSeq,
  buildSyncPayload,
  broadcastEmailCreated,
  broadcastEmailUpdated,
};
