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
  
  const checkRes = await client.query(`
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_name='users' AND column_name='avatar';
  `);
  
  if (checkRes.rows.length === 0) {
    console.log('avatar column is missing! Adding it...');
    await client.query(`ALTER TABLE users ADD COLUMN avatar VARCHAR;`);
    console.log('avatar column added successfully!');
  } else {
    console.log('avatar column already exists.');
  }
  
  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
