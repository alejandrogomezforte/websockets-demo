const { buildSyncPayload } = require("./broadcast");
const { join, leaveAll } = require("./rooms");

let clientCounter = 0;

function handleConnection(ws) {
  const clientId = `client-${++clientCounter}`;
  const userName = ws.user?.name ?? "unknown";
  console.log(`[WS] ${clientId} (${userName}) connected`);

  // Auto-join rooms based on authenticated user
  join(ws, "inbox:all");
  if (ws.user) {
    join(ws, `inbox:${ws.user.id}`);
  }

  const userEmail = ws.user?.email;

  // 1. Send connection acknowledgment
  ws.send(JSON.stringify({ type: "connection_ack", clientId }));

  // 2. Send full sync with current seq (only on connection)
  ws.send(JSON.stringify(buildSyncPayload(userEmail)));

  // 3. Handle incoming messages
  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.type === "get_emails") {
        ws.send(JSON.stringify(buildSyncPayload(userEmail)));
      } else {
        ws.send(
          JSON.stringify({
            type: "error",
            message: `Unknown message type: ${msg.type}`,
          })
        );
      }
    } catch {
      ws.send(
        JSON.stringify({ type: "error", message: "Invalid JSON message" })
      );
    }
  });

  // 4. Handle close — clean up room memberships
  ws.on("close", () => {
    leaveAll(ws);
    console.log(`[WS] ${clientId} (${userName}) disconnected`);
  });

  ws.on("error", (err) => {
    console.error(`[WS] ${clientId} (${userName}) error:`, err.message);
  });
}

module.exports = { handleConnection };
