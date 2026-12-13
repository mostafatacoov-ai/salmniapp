import "server-only";
import mongoose from "mongoose";

// Reuse one connection across requests (and across hot reloads in development).
const cache = globalThis.__salimniMongo ?? (globalThis.__salimniMongo = { conn: null, promise: null });

export function getMongoUri() {
  return process.env.MONGODB_URI || process.env.MONGO_URI || "";
}

export async function connectDB() {
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;

  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to the environment variables (see .env.example).");
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        dbName: process.env.MONGODB_DB || "salimni",
        serverSelectionTimeoutMS: 15000,
      })
      .catch((err) => {
        cache.promise = null;
        throw err;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}
