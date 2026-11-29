import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isTest = process.env.NODE_ENV === 'test';

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || '',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true' || (isTest && !process.env.MONGO_URI),
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ||
    (isTest ? 'test_access_secret_key_for_hirehub_123456' : ''),
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    (isTest ? 'test_refresh_secret_key_for_hirehub_123456' : ''),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.jwtAccessSecret || !env.jwtRefreshSecret) {
  throw new Error(
    'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be defined in .env'
  );
}

export default env;
