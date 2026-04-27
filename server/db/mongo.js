const mongoose = require("mongoose");

let connected = false;

function getMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Missing env var: MONGODB_URI");
  }
  return uri;
}

async function connectMongo() {
  if (connected) return mongoose.connection;

  const uri = getMongoUri();
  const dbName = process.env.MONGODB_DBNAME || undefined;

  await mongoose.connect(uri, {
    dbName
  });

  connected = true;
  return mongoose.connection;
}

function mongoStatus() {
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const state = mongoose.connection?.readyState ?? 0;
  return {
    ok: state === 1,
    readyState: state
  };
}

async function disconnectMongo() {
  connected = false;
  if (mongoose.connection?.readyState === 0) return;
  await mongoose.disconnect();
}

module.exports = {
  connectMongo,
  disconnectMongo,
  mongoStatus
};

