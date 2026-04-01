const USERS = {
  "token-alice": { id: "alice", email: "alice@example.com", name: "Alice" },
  "token-bob": { id: "bob", email: "bob@example.com", name: "Bob" },
  "token-dave": { id: "dave", email: "dave@example.com", name: "Dave" },
};

function getUserByToken(token) {
  return USERS[token] || null;
}

function getUserIdByEmail(email) {
  const user = Object.values(USERS).find((u) => u.email === email);
  return user ? user.id : null;
}

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const user = getUserByToken(token);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  req.user = user;
  next();
}

module.exports = { USERS, getUserByToken, getUserIdByEmail, authMiddleware };
