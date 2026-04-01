const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const emailsRouter = require("./routes/emails");

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/emails", emailsRouter);

app.listen(PORT, () => {
  console.log(`Back-end server running on http://localhost:${PORT}`);
});
