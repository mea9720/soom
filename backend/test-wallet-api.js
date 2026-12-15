const jwt = require('jsonwebtoken');
const http = require('http');

const JWT_SECRET = 'super-secret-key-soom-2026';

function generateToken(userId, phone, role) {
  const payload = { phone, sub: userId, role };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

function makeRequest(path, token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
}

async function main() {
  // Let's test for مجد اسعد
  const userToken = generateToken(
    'ff1d35a8-1b45-4c37-bf82-0f9f78112b61',
    '05398537783',
    'USER'
  );

  // Let's test for admin
  const adminToken = generateToken(
    '2e5b3bea-b806-4b00-9991-664d7a58f508',
    '09999999999',
    'ADMIN'
  );

  console.log('--- TESTING WALLET API ON RUNNING SERVER ---');
  console.log('Testing balance for User (مجد اسعد):');
  const userBalance = await makeRequest('/wallet/balance', userToken);
  console.log(userBalance);

  console.log('\nTesting balance for Admin:');
  const adminBalance = await makeRequest('/wallet/balance', adminToken);
  console.log(adminBalance);

  console.log('\nTesting history for User (مجد اسعد):');
  const userHistory = await makeRequest('/wallet/history', userToken);
  console.log(userHistory);
}

main().catch(console.error);
