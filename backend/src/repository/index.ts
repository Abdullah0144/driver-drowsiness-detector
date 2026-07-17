import mongoose from "mongoose";
import { SessionRepository } from "./sessionRepository";
import { JsonFileRepository } from "./jsonFileRepository";
import { MongoRepository } from "./mongoRepository";

let repository: SessionRepository = new JsonFileRepository();
let storeKind: "mongodb" | "json-file" = "json-file";

export function getRepository(): SessionRepository {
  return repository;
}

export function getStoreKind(): "mongodb" | "json-file" {
  return storeKind;
}

/**
 * Attempts to connect to MongoDB when MONGODB_URI is set. On any failure
 * (unset, unreachable, bad credentials) the app keeps using the JSON-file
 * repository so it always boots and runs offline.
 */
export async function initRepository(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log("[db] MONGODB_URI not set — using local JSON-file store");
    return;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    repository = new MongoRepository();
    storeKind = "mongodb";
    console.log("[db] Connected to MongoDB — using MongoDB store");
  } catch (err) {
    console.warn(
      "[db] Failed to connect to MongoDB, falling back to local JSON-file store:",
      err instanceof Error ? err.message : err
    );
    repository = new JsonFileRepository();
    storeKind = "json-file";
  }
}
