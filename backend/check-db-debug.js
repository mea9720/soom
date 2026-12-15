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
  console.log('Connected to PG!');
  
  const columns = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name='users';
  `);
  console.log('--- USERS COLUMNS ---');
  console.log(columns.rows);
  
  const users = await client.query('SELECT id, name, phone, role, balance, "bidInsurance" FROM users;');
  console.log('--- USERS DATA ---');
  for (const row of users.rows) {
    console.log(row, 'types:', typeof row.balance, typeof row.bidInsurance);
  }
  
  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
