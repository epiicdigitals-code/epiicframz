import { MongoClient } from 'mongodb';

let client;
let database;

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to your .env file.');
  }

  client = new MongoClient(uri);
  await client.connect();
  database = client.db(process.env.MONGODB_DB || 'epicframe_calendar');
  return database;
}

export function getDatabase() {
  if (!database) {
    throw new Error('Database connection has not been initialized.');
  }

  return database;
}

export async function closeDatabase() {
  if (client) {
    await client.close();
  }
}
