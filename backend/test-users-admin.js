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

    // 2. Find a standard user to toggle verify/role on
    const userRes = await client.query("SELECT * FROM users WHERE role = 'USER' LIMIT 1");
    if (userRes.rows.length === 0) {
      console.error('No standard USER found in DB to test on!');
      return;
    }
    const standardUser = userRes.rows[0];
    console.log(`Found Standard User: ${standardUser.name} (${standardUser.phone}), verified=${standardUser.isVerified}, role=${standardUser.role}, balance=${standardUser.balance}`);

    // 3. Generate admin JWT
    const token = jwt.sign(
      {
        sub: adminUser.id,
        phone: adminUser.phone,
        role: 'ADMIN',
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    console.log('Generated Admin JWT Token.');

    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 4. Test GET /users/admin/all
    console.log('\n--- Testing GET /users/admin/all ---');
    const allUsersRes = await fetch(`${API_BASE}/users/admin/all`, { headers });
    if (!allUsersRes.ok) {
      throw new Error(`Failed to get users: ${allUsersRes.statusText}`);
    }
    const allUsers = await allUsersRes.json();
    console.log(`Successfully retrieved all users! Count: ${allUsers.length}`);
    console.log('First user in list:', {
      id: allUsers[0].id,
      name: allUsers[0].name,
      phone: allUsers[0].phone,
      role: allUsers[0].role,
      isVerified: allUsers[0].isVerified,
      balance: allUsers[0].balance,
    });

    // 5. Test PATCH /users/admin/:id/toggle-verify
    console.log('\n--- Testing PATCH /users/admin/:id/toggle-verify ---');
    const toggleVerifyRes = await fetch(`${API_BASE}/users/admin/${standardUser.id}/toggle-verify`, {
      method: 'PATCH',
      headers
    });
    if (!toggleVerifyRes.ok) {
      throw new Error(`Failed to toggle verify: ${toggleVerifyRes.statusText}`);
    }
    const toggleVerifyData = await toggleVerifyRes.json();
    console.log(`Toggled Verification Success! New state: verified=${toggleVerifyData.isVerified}`);

    // Toggle back to restore original state
    const toggleVerifyBackRes = await fetch(`${API_BASE}/users/admin/${standardUser.id}/toggle-verify`, {
      method: 'PATCH',
      headers
    });
    const toggleVerifyBackData = await toggleVerifyBackRes.json();
    console.log(`Restored Verification State! New state: verified=${toggleVerifyBackData.isVerified}`);

    // 6. Test PATCH /users/admin/:id/toggle-role
    console.log('\n--- Testing PATCH /users/admin/:id/toggle-role ---');
    const toggleRoleRes = await fetch(`${API_BASE}/users/admin/${standardUser.id}/toggle-role`, {
      method: 'PATCH',
      headers
    });
    if (!toggleRoleRes.ok) {
      throw new Error(`Failed to toggle role: ${toggleRoleRes.statusText}`);
    }
    const toggleRoleData = await toggleRoleRes.json();
    console.log(`Toggled Role Success! New state: role=${toggleRoleData.role}`);

    // Toggle back to restore original state
    const toggleRoleBackRes = await fetch(`${API_BASE}/users/admin/${standardUser.id}/toggle-role`, {
      method: 'PATCH',
      headers
    });
    const toggleRoleBackData = await toggleRoleBackRes.json();
    console.log(`Restored Role State! New state: role=${toggleRoleBackData.role}`);

    console.log('\n✅ All new backend admin users endpoints tested successfully!');
  } catch (err) {
    console.error('API Test Failed:', err.message);
  } finally {
    await client.end();
  }
}

main();
