const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5433,
  user: 'postgres',
  password: 'password',
  database: 'soom',
});

async function main() {
  await client.connect();
  console.log('--- USERS ---');
  const users = await client.query('SELECT id, name, phone, role, balance, "bidInsurance" FROM users;');
  console.table(users.rows);

  console.log('--- TRANSACTIONS ---');
  const transactions = await client.query('SELECT id, "userId", amount, type, status, "transactionId", "createdAt" FROM transactions ORDER BY "createdAt" DESC LIMIT 10;');
  console.table(transactions.rows);

  console.log('--- SYSTEM SETTINGS ---');
  const settings = await client.query('SELECT * FROM system_settings;');
  console.table(settings.rows);

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
