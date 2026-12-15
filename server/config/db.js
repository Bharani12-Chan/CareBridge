import "dotenv/config";
import mongoose from "mongoose";

import { models, Session, WriteLock } from "../models/models.js";

export async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from .env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const hello = await mongoose.connection.db
    .admin()
    .command({ hello: 1 });

  if (!hello.setName && hello.msg !== "isdbgrid") {
    throw new Error(
      "CareBridge requires a MongoDB replica set or supported sharded deployment."
    );
  }

  for (const model of [...Object.values(models), Session, WriteLock]) {
    await model.init();
  }

  await WriteLock.updateOne(
    { _id: "carebridge" },
    { $setOnInsert: { version: 0 } },
    { upsert: true }
  );

  console.log("MongoDB connected:", mongoose.connection.name);
}

/*
 * Serialise business writes using a shared database lock
 * inside the transaction.
 *
 * MongoDB retries eligible transient transaction conflicts.
 * This prevents simultaneous booking requests from
 * bypassing availability checks.
 */
export async function writeTransaction(callback) {
  return mongoose.connection.transaction(
    async session => {
      await WriteLock.updateOne(
        { _id: "carebridge" },
        { $inc: { version: 1 } },
        { session }
      );

      return callback(session);
    },
    {
      readPreference: "primary",
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
    }
  );
}

export async function readTransaction(callback) {
  return mongoose.connection.transaction(
    callback,
    {
      readPreference: "primary",
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
    }
  );
}

export async function disconnectDB() {
  await mongoose.disconnect();
}