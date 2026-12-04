
import { MongoClient } from "mongodb";

let client;
let database;

export async function connectDB() {
  if (database) return database;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing.");
  }

  client = new MongoClient(process.env.MONGODB_URI);

  await client.connect();

  database = client.db(process.env.DB_NAME || "togetherwe");

  await database.collection("events").createIndex({
    eventDate: 1,
  });

  await database.collection("events").createIndex({
    creatorEmail: 1,
  });

  await database.collection("joinedEvents").createIndex(
    {
      eventId: 1,
      userEmail: 1,
    },
    {
      unique: true,
    }
  );

  console.log(`MongoDB connected: ${database.databaseName}`);

  return database;
}

export function getDB() {
  if (!database) {
    throw new Error("Database is not connected.");
  }

  return database;
}
