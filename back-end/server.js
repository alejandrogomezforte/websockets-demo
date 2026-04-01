const http = require("http");
const express = require("express");
const cors = require("cors");
const { WebSocketServer } = require("ws");
const { authMiddleware, getUserByToken } = require("./auth");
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

// WebSocket connections — validate token on upgrade
wss.on("connection", (ws, req) => {
  const url = new URL(req.url, "http://localhost");
  const token = url.searchParams.get("token");
  const user = getUserByToken(token);
  if (!user) {
    ws.close(4001, "Unauthorized");
    return;
  }
  ws.user = user;
  handleConnection(ws);
});

// Routes
const emailsRouter = require("./routes/emails");

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/emails", authMiddleware, emailsRouter);

server.listen(PORT, () => {
  console.log(`Back-end server running on http://localhost:${PORT}`);
  console.log(`WebSocket server running on ws://localhost:${PORT}`);
});
