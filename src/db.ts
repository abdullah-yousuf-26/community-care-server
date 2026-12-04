import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI?.trim();
const databaseName = process.env.MONGODB_DB_NAME?.trim();

if (!uri) {
  throw new Error("Set MONGODB_URI in the server's .env file.");
}

if (!databaseName) {
  throw new Error("Set MONGODB_DB_NAME in the server's .env file.");
}

export const mongoClient = new MongoClient(uri, {
  serverSelectionTimeoutMS: 5000,
});

export const db = mongoClient.db(databaseName);
