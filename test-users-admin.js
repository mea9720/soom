const { Client } = require('pg');
const jwt = require('jsonwebtoken');
const axios = require('axios');

const PG_CONFIG = {
  host: 'localhost',
  port: 5433,
  user: 'postgres',
  password: '123',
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

    const headers = { Authorization: `Bearer ${token}` };

    // 4. Test GET /users/admin/all
    console.log('\n--- Testing GET /users/admin/all ---');
    const allUsersRes = await axios.get(`${API_BASE}/users/admin/all`, { headers });
    console.log(`Successfully retrieved all users! Count: ${allUsersRes.data.length}`);
    console.log('First user in list:', {
      id: allUsersRes.data[0].id,
      name: allUsersRes.data[0].name,
      phone: allUsersRes.data[0].phone,
      role: allUsersRes.data[0].role,
      isVerified: allUsersRes.data[0].isVerified,
      balance: allUsersRes.data[0].balance,
    });

    // 5. Test PATCH /users/admin/:id/toggle-verify
    console.log('\n--- Testing PATCH /users/admin/:id/toggle-verify ---');
    const toggleVerifyRes = await axios.patch(`${API_BASE}/users/admin/${standardUser.id}/toggle-verify`, {}, { headers });
    console.log(`Toggled Verification Success! New state: verified=${toggleVerifyRes.data.isVerified}`);

    // Toggle back to restore original state
    const toggleVerifyBackRes = await axios.patch(`${API_BASE}/users/admin/${standardUser.id}/toggle-verify`, {}, { headers });
    console.log(`Restored Verification State! New state: verified=${toggleVerifyBackRes.data.isVerified}`);

    // 6. Test PATCH /users/admin/:id/toggle-role
    console.log('\n--- Testing PATCH /users/admin/:id/toggle-role ---');
    const toggleRoleRes = await axios.patch(`${API_BASE}/users/admin/${standardUser.id}/toggle-role`, {}, { headers });
    console.log(`Toggled Role Success! New state: role=${toggleRoleRes.data.role}`);

    // Toggle back to restore original state
    const toggleRoleBackRes = await axios.patch(`${API_BASE}/users/admin/${standardUser.id}/toggle-role`, {}, { headers });
    console.log(`Restored Role State! New state: role=${toggleRoleBackRes.data.role}`);

    console.log('\n✅ All new backend admin users endpoints tested successfully!');
  } catch (err) {
    console.error('API Test Failed:', err.response ? err.response.data : err.message);
  } finally {
    await client.end();
  }
}

main();
