import mongoose from "mongoose";

const cached = globalThis.__arenaslotMongoose || {
  conn: null,
  promise: null,
};
globalThis.__arenaslotMongoose = cached;

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error("MONGO_URI is not configured in environment variables");
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri).then((conn) => {
      console.log(
        `MongoDB connected: ${conn.connection.host} | Database: ${conn.connection.name}`
      );
      return conn;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
};

export default connectDB;
