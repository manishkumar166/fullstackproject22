const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Missing env var: JWT_SECRET");
  }
  return secret;
}

function signUserToken({ userId, email }) {
  const secret = getJwtSecret();
  return jwt.sign({ sub: userId, email }, secret, { expiresIn: "7d" });
}

function verifyToken(token) {
  const secret = getJwtSecret();
  return jwt.verify(token, secret);
}

function getBearerToken(req) {
  const h = req.headers.authorization || "";
  const [scheme, token] = h.split(" ");
  if (scheme?.toLowerCase() !== "bearer") return null;
  return token || null;
}

function requireAuth(req, res, next) {
  try {
    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ ok: false, error: "Missing token" });
    const payload = verifyToken(token);
    req.user = { id: payload.sub, email: payload.email };
    return next();
  } catch (e) {
    return res.status(401).json({ ok: false, error: "Invalid token" });
  }
}

module.exports = {
  signUserToken,
  requireAuth
};

