const WebSocket = require("ws");
const store = require("../store");

function broadcast(wss, payload) {
  const message = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

function buildSyncPayload() {
  const emails = store.getEmails();
  const archivedEmails = store.getEmails({ archived: true });
  return {
    type: "emails_sync",
    emails,
    archivedEmails,
    unreadCount: emails.filter((e) => !e.read).length,
  };
}

function broadcastEmailCreated(wss, email) {
  broadcast(wss, { type: "email_created", email });
}

function broadcastEmailUpdated(wss, email) {
  broadcast(wss, { type: "email_updated", email });
}

module.exports = {
  buildSyncPayload,
  broadcastEmailCreated,
  broadcastEmailUpdated,
};
