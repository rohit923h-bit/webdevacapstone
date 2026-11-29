import app from '../app.js';
import env from '../config/env.js';
import { connectDB } from '../config/db.js';

let isConnected = false;

export default async function handler(req, res) {
  if (!isConnected) {
    await connectDB(env.mongoUri || process.env.MONGO_URI);
    isConnected = true;
  }
  return app(req, res);
}
