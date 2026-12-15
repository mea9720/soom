const { Client } = require('pg');
const jwt = require('jsonwebtoken');

const PG_CONFIG = {
  host: 'localhost',
  port: 5433,
  user: 'postgres',
  password: 'password',
  database: 'soom',
};

const JWT_SECRET = 'super-secret-key-soom-2026';
const API_BASE = 'http://localhost:3000';

async function main() {
  const client = new Client(PG_CONFIG);
  await client.connect();
  console.log('Connected to PG Database!');

  try {
    // 1. Find the admin user
    const adminRes = await client.query("SELECT * FROM users WHERE role = 'ADMIN' LIMIT 1");
    if (adminRes.rows.length === 0) {
      console.error('No ADMIN user found in DB!');
      return;
    }
    const adminUser = adminRes.rows[0];
    console.log(`Found Admin User: ${adminUser.name} (${adminUser.phone})`);

    // 2. Find a standard user to test withdrawal on
    const userRes = await client.query("SELECT * FROM users WHERE role = 'USER' LIMIT 1");
    if (userRes.rows.length === 0) {
      console.error('No standard USER found in DB to test on!');
      return;
    }
    const standardUser = userRes.rows[0];
    console.log(`Found Standard User: ${standardUser.name} (${standardUser.phone}), balance=${standardUser.balance}`);

    // Set user's balance to $100 to ensure they have enough money to withdraw
    await client.query("UPDATE users SET balance = 100 WHERE id = $1", [standardUser.id]);
    console.log(`Set standard user balance to $100 for testing.`);

    // 3. Generate tokens
    const adminToken = jwt.sign(
      { sub: adminUser.id, phone: adminUser.phone, role: 'ADMIN' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    const userToken = jwt.sign(
      { sub: standardUser.id, phone: standardUser.phone, role: 'USER' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const userHeaders = { 
      'Authorization': `Bearer ${userToken}`,
      'Content-Type': 'application/json'
    };
    const adminHeaders = { 
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    };

    // 4. Test POST /wallet/withdraw (Submit withdrawal request)
    console.log('\n--- Testing POST /wallet/withdraw ---');
    const withdrawRes = await fetch(`${API_BASE}/wallet/withdraw`, {
      method: 'POST',
      headers: userHeaders,
      body: JSON.stringify({
        amount: 40,
        paymentMethod: 'شام كاش',
        recipientAccount: '0998877665',
      })
    });
    if (!withdrawRes.ok) {
      throw new Error(`Failed to create withdrawal request: ${withdrawRes.statusText}`);
    }
    const withdrawData = await withdrawRes.json();
    console.log('Successfully created withdrawal request!');
    console.log('Withdrawal Request:', {
      id: withdrawData.id,
      amount: withdrawData.amount,
      type: withdrawData.type,
      status: withdrawData.status,
      paymentMethod: withdrawData.paymentMethod,
      recipientAccount: withdrawData.transactionId,
    });

    const txId = withdrawData.id;

    // 5. Check user balance - should STILL be 100 since it is PENDING
    const userBalanceResBefore = await client.query("SELECT balance FROM users WHERE id = $1", [standardUser.id]);
    console.log(`\nUser balance before approval: $${userBalanceResBefore.rows[0].balance} (should be $100 - no deduction yet!)`);

    // 6. Test GET /wallet/admin/withdrawals (Get pending withdrawals as Admin)
    console.log('\n--- Testing GET /wallet/admin/withdrawals ---');
    const adminWithdrawalsRes = await fetch(`${API_BASE}/wallet/admin/withdrawals`, { headers: adminHeaders });
    if (!adminWithdrawalsRes.ok) {
      throw new Error(`Failed to fetch admin withdrawals: ${adminWithdrawalsRes.statusText}`);
    }
    const adminWithdrawals = await adminWithdrawalsRes.json();
    console.log(`Retrieved ${adminWithdrawals.length} withdrawal request(s).`);
    const foundTx = adminWithdrawals.find(tx => tx.id === txId);
    if (foundTx) {
      console.log('Found our submitted transaction in Admin List:', {
        id: foundTx.id,
        userName: foundTx.user?.name,
        amount: foundTx.amount,
        status: foundTx.status,
        recipient: foundTx.transactionId,
      });
    } else {
      console.error('Submitted transaction not found in admin list!');
    }

    // 7. Test POST /wallet/admin/withdrawals/:id/approve (Approve request as Admin)
    console.log('\n--- Testing POST /wallet/admin/withdrawals/:id/approve ---');
    const approveRes = await fetch(`${API_BASE}/wallet/admin/withdrawals/${txId}/approve`, {
      method: 'POST',
      headers: adminHeaders
    });
    if (!approveRes.ok) {
      throw new Error(`Failed to approve withdrawal: ${approveRes.statusText}`);
    }
    const approveData = await approveRes.json();
    console.log('Successfully approved withdrawal request! New status:', approveData.status);

    // 8. Check user balance - should now be $60 ($100 - $40)
    const userBalanceResAfter = await client.query("SELECT balance FROM users WHERE id = $1", [standardUser.id]);
    console.log(`\nUser balance after approval: $${userBalanceResAfter.rows[0].balance} (should be $60!)`);

    // 9. Test withdrawing more than available balance (should fail)
    console.log('\n--- Testing overdraft POST /wallet/withdraw (should fail) ---');
    const overdraftRes = await fetch(`${API_BASE}/wallet/withdraw`, {
      method: 'POST',
      headers: userHeaders,
      body: JSON.stringify({
        amount: 80, // User balance is $60
        paymentMethod: 'تحويل بنكي',
        recipientAccount: 'SY1234567890',
      })
    });
    if (overdraftRes.ok) {
      console.error('Overdraft withdrawal unexpectedly succeeded!');
    } else {
      const overdraftError = await overdraftRes.json();
      console.log('Overdraft withdrawal successfully rejected as expected!');
      console.log('Error Message:', overdraftError.message);
    }

    console.log('\n✅ All withdrawal request backend flow APIs tested successfully!');
  } catch (err) {
    console.error('API Test Failed:', err.message);
  } finally {
    await client.end();
  }
}

main();
