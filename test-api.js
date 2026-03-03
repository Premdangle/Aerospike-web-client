#!/usr/bin/env node

/**
 * Test the API connection endpoint directly
 */

const connectionData = {
  id: `test_conn_${Date.now()}`,
  name: 'Test Connection',
  hosts: '172.16.0.4:3000',
  namespace: 'superteam',
  user: 'admin',
  password: 'admin',
  connectionTimeout: 30000,
  maxConnsPerNode: 256,
};

console.log('Testing API connection endpoint...');
console.log('Connection data:', JSON.stringify(connectionData, null, 2));

fetch('http://localhost:3000/api/aerospike/connect', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(connectionData),
})
  .then(response => response.json())
  .then(data => {
    console.log('\n✅ API Response:');
    console.log(JSON.stringify(data, null, 2));

    if (data.success) {
      console.log('\n✅ Connection successful!');
    } else {
      console.log('\n❌ Connection failed!');
      console.log('Error:', data.error);
    }
  })
  .catch(error => {
    console.error('\n❌ Request failed:');
    console.error(error.message);
  });
