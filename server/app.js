const express = require("express");
const cors = require("cors");
const path = require("path");
const bcrypt = require("bcryptjs");

const { loadDataset, translateText } = require("./lib/translator");
const { mongoStatus } = require("./db/mongo");
const User = require("./models/User");
const { signUserToken, requireAuth } = require("./auth/jwt");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const publicDir = path.join(__dirname, "..", "public");
app.use(express.static(publicDir));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, mongo: mongoStatus() });
});

app.post("/api/auth/signup", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: "Missing email or password" });
  }
  if (typeof password !== "string" || password.length < 6) {
    return res
      .status(400)
      .json({ ok: false, error: "Password must be at least 6 characters" });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      email: String(email).trim().toLowerCase(),
      passwordHash
    });

    const token = signUserToken({ userId: user._id.toString(), email: user.email });
    return res.json({
      ok: true,
      token,
      user: { id: user._id.toString(), email: user.email }
    });
  } catch (e) {
    const msg = e?.code === 11000 ? "Email already exists" : e?.message || String(e);
    return res.status(400).json({ ok: false, error: msg });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: "Missing email or password" });
  }

  try {
    const user = await User.findOne({
      email: String(email).trim().toLowerCase()
    }).lean();

    if (!user) return res.status(401).json({ ok: false, error: "Invalid credentials" });

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) return res.status(401).json({ ok: false, error: "Invalid credentials" });

    const token = signUserToken({ userId: String(user._id), email: user.email });
    return res.json({ ok: true, token, user: { id: String(user._id), email: user.email } });
  } catch (e) {
    return res.status(500).json({ ok: false, error: "Login failed" });
  }
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  return res.json({ ok: true, user: req.user });
});

app.get("/api/config", (_req, res) => {
  const dataset = loadDataset();
  res.json({
    ok: true,
    regions: dataset.regions,
    languagePairs: dataset.languagePairs,
    tagSuggestions: ["idiom", "slang", "informal", "neutral", "regional", "theatre"]
  });
});

app.post("/api/translate", async (req, res) => {
  const { text, from, to, region, tags, mode } = req.body ?? {};

  if (!from || !to) {
    return res.status(400).json({
      ok: false,
      error: "Missing required fields: from, to"
    });
  }

  try {
    const result = await translateText({
      text,
      from,
      to,
      region: region || "global",
      tags: Array.isArray(tags) ? tags : [],
      mode: mode || "auto"
    });
    return res.json(result);
  } catch (e) {
    return res.status(500).json({
      ok: false,
      error: "Translation failed",
      detail: e?.message || String(e)
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

module.exports = { app };

