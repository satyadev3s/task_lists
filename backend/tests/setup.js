import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import mongoose from 'mongoose';

let mongodProcess;

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_for_jest_suite_32chars';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_jest_suite_32chars';
process.env.CLIENT_URL = 'http://localhost:5173';

const TEST_DB_DIR = path.resolve(
  process.cwd(),
  `.tmp-mongo-${process.pid}`
);
const TEST_PORT = 27019;
const MONGOD_BIN =
  process.env.MONGOD_BIN ||
  'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe';

function waitForPortOpen(proc, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Timed out waiting for mongod to start'));
    }, timeoutMs);

    const onData = (chunk) => {
      const text = chunk.toString();
      if (text.includes('Waiting for connections')) {
        clearTimeout(timer);
        proc.stdout.off('data', onData);
        resolve();
      }
    };

    proc.stdout.on('data', onData);
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`mongod exited early with code ${code}`));
    });
  });
}

beforeAll(async () => {
  if (process.env.MONGO_TEST_URI) {
    await mongoose.connect(process.env.MONGO_TEST_URI);
    return;
  }

  fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_DB_DIR, { recursive: true });
  mongodProcess = spawn(
    MONGOD_BIN,
    [
      '--dbpath',
      TEST_DB_DIR,
      '--port',
      String(TEST_PORT),
      '--bind_ip',
      '127.0.0.1',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  await waitForPortOpen(mongodProcess);
  await mongoose.connect(`mongodb://127.0.0.1:${TEST_PORT}/taskflow_test`);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongodProcess) {
    await new Promise((resolve) => {
      mongodProcess.once('exit', resolve);
      mongodProcess.kill();
      setTimeout(resolve, 2000);
    });
  }
  try {
    fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
  } catch {
    // Ignore transient Windows file lock on cleanup
  }
});
