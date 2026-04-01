const WebSocket = require("ws");

const rooms = new Map(); // Map<string, Set<WebSocket>>

function join(ws, room) {
  if (!rooms.has(room)) rooms.set(room, new Set());
  rooms.get(room).add(ws);
}

function leave(ws, room) {
  rooms.get(room)?.delete(ws);
  if (rooms.get(room)?.size === 0) rooms.delete(room);
}

function leaveAll(ws) {
  for (const [, clients] of rooms) {
    clients.delete(ws);
  }
  // Clean up empty rooms
  for (const [room, clients] of rooms) {
    if (clients.size === 0) rooms.delete(room);
  }
}

function broadcastToRoom(room, payload) {
  const message = JSON.stringify(payload);
  rooms.get(room)?.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

module.exports = { join, leave, leaveAll, broadcastToRoom };
