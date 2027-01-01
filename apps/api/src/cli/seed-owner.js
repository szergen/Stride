import '../env.js';
import { createDb, initDb } from '../db/client.js';
import { seedOwner } from '../auth/service.js';

const databaseUrl = process.env.DATABASE_URL || 'file:./data/stride.db';
const databaseAuthToken = process.env.DATABASE_AUTH_TOKEN || undefined;
const email = process.env.OWNER_EMAIL;
const password = process.env.OWNER_PASSWORD;

if (!email || !password) {
  console.error('Missing OWNER_EMAIL or OWNER_PASSWORD environment variables.');
  process.exit(1);
}

const { client, db } = createDb(databaseUrl, databaseAuthToken);
try {
  await initDb(client);
  const owner = await seedOwner(db, { email, password });
  console.log(`Owner ready: ${owner.email} (${owner.id}, tier=${owner.tier})`);
} finally {
  client.close();
}
