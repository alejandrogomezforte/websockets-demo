const WebSocket = require("ws");
const store = require("../store");

function broadcastEmailsUpdated(wss) {
  const emails = store.getEmails();
  const message = JSON.stringify({
    type: "emails_updated",
    emails,
    unreadCount: emails.filter((e) => !e.read).length,
  });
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

module.exports = { broadcastEmailsUpdated, broadcastEmailArchived };
