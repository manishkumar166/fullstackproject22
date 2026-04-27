const { app } = require("./app");
const { connectMongo, disconnectMongo } = require("./db/mongo");

// Load environment variables from .env (local dev).
// In production, prefer setting env vars in the host.
require("dotenv").config();

const port = process.env.PORT ? Number(process.env.PORT) : 3000;
// Cloud hosts typically require binding to 0.0.0.0 (all interfaces).
// You can override with HOST if needed.
const host = process.env.HOST || "0.0.0.0";

async function start() {
  try {
    await connectMongo();
    // eslint-disable-next-line no-console
    console.log("MongoDB connected");
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn("MongoDB not connected:", e?.message || String(e));
    // App can still run without DB for now.
  }

  const server = app.listen(port, host, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on http://localhost:${port}`);
    console.log(`IPv4 loopback: http://127.0.0.1:${port}`);
    console.log(`Bind: http://${host}:${port} (use your PC's LAN IP on other devices)`);
  });

  server.on("error", async (err) => {
    // eslint-disable-next-line no-console
    console.error("Server listen error:", err?.message || String(err));
    try {
      await disconnectMongo();
    } catch (_e) {}
    process.exit(1);
  });

  const shutdown = async () => {
    server.close(() => {});
    try {
      await disconnectMongo();
    } catch (_e) {}
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start();

