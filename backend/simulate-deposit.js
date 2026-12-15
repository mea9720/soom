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
  
  // 1. Find user 'مجد اسعد'
  const userRes = await client.query("SELECT id, name, balance FROM users WHERE phone='05398537783';");
  if (userRes.rows.length === 0) {
    console.log('User مجد اسعد not found!');
    await client.end();
    return;
  }
  const user = userRes.rows[0];
  console.log('Found user:', user);
  
  // 2. Create pending transaction
  const txId = 'TX-SIM-' + Date.now();
  const txUuid = 'd89b6a12-8877-44bb-99cc-' + Math.floor(Math.random() * 100000000000).toString(16).padStart(12, '0');
  
  await client.query(`
    INSERT INTO transactions (id, "userId", amount, type, status, "paymentMethod", "transactionId", "createdAt")
    VALUES ($1, $2, $3, 'DEPOSIT', 'PENDING', 'مسح QR', $4, NOW());
  `, [txUuid, user.id, 50, txId]);
  console.log('Inserted pending transaction:', txId);
  
  // 3. Approve it (Simulating approveDeposit)
  // Get transaction
  const txRes = await client.query('SELECT * FROM transactions WHERE id=$1;', [txUuid]);
  const transaction = txRes.rows[0];
  console.log('Loaded transaction for approval:', transaction);
  
  // Update status to APPROVED
  await client.query("UPDATE transactions SET status='APPROVED' WHERE id=$1;", [txUuid]);
  console.log('Updated transaction status to APPROVED.');
  
  // Update user balance safely (fetching fresh and adding)
  const freshUserRes = await client.query('SELECT balance FROM users WHERE id=$1;', [user.id]);
  const freshUser = freshUserRes.rows[0];
  const newBalance = Number(freshUser.balance) + Number(transaction.amount);
  
  await client.query('UPDATE users SET balance=$1 WHERE id=$2;', [newBalance, user.id]);
  console.log(`Updated user balance to: $${newBalance}`);
  
  // Print final results
  const finalUserRes = await client.query("SELECT id, name, balance FROM users WHERE phone='05398537783';");
  console.log('Final User state:', finalUserRes.rows[0]);
  
  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
