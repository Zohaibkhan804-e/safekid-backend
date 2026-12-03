import 'dotenv/config';

const testUrl = process.env.TEST_DATABASE_URL;

if (!testUrl) {
  throw new Error('TEST_DATABASE_URL is missing in .env');
}
if (!/_test(\?.*)?$/.test(testUrl)) {
  throw new Error('TEST_DATABASE_URL must point to a database whose name ends with _test');
}

process.env.DATABASE_URL = testUrl;
process.env.JWT_SECRET = 'test-secret-for-jest-only';
process.env.NODE_ENV = 'test';