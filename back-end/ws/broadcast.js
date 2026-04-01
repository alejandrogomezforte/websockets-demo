const WebSocket = require("ws");
const store = require("../store");

function buildEmailsPayload() {
  const emails = store.getEmails();
  const archivedEmails = store.getEmails({ archived: true });
  return {
    type: "emails_updated",
    emails,
    archivedEmails,
    unreadCount: emails.filter((e) => !e.read).length,
  };
}

function broadcastEmailsUpdated(wss) {
  const message = JSON.stringify(buildEmailsPayload());
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

function broadcastEmailArchived(wss, emailId) {
  const message = JSON.stringify({
    type: "email_archived",
    emailId,
  });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

module.exports = { buildEmailsPayload, broadcastEmailsUpdated, broadcastEmailArchived };
