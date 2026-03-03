#!/usr/bin/env node

/**
 * Test script to verify Aerospike connection
 * Run with: node test-connection.js
 */

const Aerospike = require('aerospike');

const config = {
  hosts: [{ addr: 'localhost', port: 3000 }],
  policies: {
    read: new Aerospike.policy.ReadPolicy({
      totalTimeout: 1000,
    }),
  },
};

console.log('Testing Aerospike connection...');
console.log('Connecting to: localhost:3000');

Aerospike.connect(config)
  .then(client => {
    console.log('✅ Successfully connected to Aerospike!');

    return client.info('build', { timeout: 1000 })
      .then(info => {
        console.log('Cluster info:', info);
        return client.close();
      });
  })
  .then(() => {
    console.log('✅ Connection test complete - you can now use the UI!');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Connection failed:', error.message);
    console.error('\nPossible issues:');
    console.error('1. Aerospike is not running (start with: sudo service aerospike start)');
    console.error('2. Aerospike is running on a different port');
    console.error('3. Firewall is blocking the connection');
    console.error('4. Aerospike is not installed');
    console.error('\nFull error:', error);
    process.exit(1);
  });
