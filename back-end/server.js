const http = require("http");
const express = require("express");
const cors = require("cors");
const { WebSocketServer } = require("ws");
const { handleConnection } = require("./ws/handler");

const app = express();
const PORT = 3000;

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// Create HTTP server and attach WebSocket
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Make wss accessible from routes
app.set("wss", wss);

// WebSocket connections
wss.on("connection", handleConnection);

// Routes
const emailsRouter = require("./routes/emails");

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/emails", emailsRouter);

server.listen(PORT, () => {
  console.log(`Back-end server running on http://localhost:${PORT}`);
  console.log(`WebSocket server running on ws://localhost:${PORT}`);
});
