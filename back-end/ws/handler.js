const { buildSyncPayload } = require("./broadcast");

let clientCounter = 0;

function handleConnection(ws) {
  const clientId = `client-${++clientCounter}`;
  console.log(`[WS] ${clientId} connected`);

  // 1. Send connection acknowledgment
  ws.send(JSON.stringify({ type: "connection_ack", clientId }));

  // 2. Send full sync with current seq (only on connection)
  ws.send(JSON.stringify(buildSyncPayload()));

  // 3. Handle incoming messages
  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.type === "get_emails") {
        // Re-sync: send full state with current seq
        ws.send(JSON.stringify(buildSyncPayload()));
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

  // 4. Handle close
  ws.on("close", () => {
    console.log(`[WS] ${clientId} disconnected`);
  });

  ws.on("error", (err) => {
    console.error(`[WS] ${clientId} error:`, err.message);
  });
}

module.exports = { handleConnection };
