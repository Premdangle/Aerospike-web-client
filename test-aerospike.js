#!/usr/bin/env node

/**
 * Aerospike Connection Test Script
 *
 * This script tests the connection to your Aerospike cluster
 * using the configuration from .env.local
 */

require('dotenv').config({ path: '.env.local' });
const Aerospike = require('aerospike');

// Load configuration from environment variables
const config = {
  hosts: process.env.AEROSPIKE_HOSTS || '172.16.0.4',
  port: parseInt(process.env.AEROSPIKE_PORT || '3000'),
  username: process.env.AEROSPIKE_USERNAME,
  password: process.env.AEROSPIKE_PASSWORD,
  namespace: process.env.AEROSPIKE_NAMESPACE || 'superteam',
  timeoutSeconds: parseInt(process.env.AEROSPIKE_TIMEOUT_SECONDS || '30'),
  connectionQueueSize: parseInt(process.env.AEROSPIKE_CONNECTION_QUEUE_SIZE || '256'),
};

console.log('🔌 Aerospike Connection Test');
console.log('━'.repeat(50));
console.log('Configuration:');
console.log(`  Host: ${config.hosts}:${config.port}`);
console.log(`  Namespace: ${config.namespace}`);
console.log(`  Username: ${config.username || '(none)'}`);
console.log(`  Timeout: ${config.timeoutSeconds}s`);
console.log(`  Queue Size: ${config.connectionQueueSize}`);
console.log('━'.repeat(50));

// Parse hosts
const hostsList = config.hosts.split(',').map(host => ({
  addr: host.trim(),
  port: config.port
}));

// Create connection configuration
const aerospikeConfig = {
  hosts: hostsList,
  policies: {
    read: new Aerospike.policy.ReadPolicy({
      totalTimeout: config.timeoutSeconds * 1000,
      socketTimeout: config.timeoutSeconds * 1000,
    }),
    write: new Aerospike.policy.WritePolicy({
      totalTimeout: config.timeoutSeconds * 1000,
      socketTimeout: config.timeoutSeconds * 1000,
    }),
  },
  maxConnsPerNode: config.connectionQueueSize,
  connTimeoutMs: config.timeoutSeconds * 1000,
};

// Add authentication if provided
if (config.username && config.password) {
  aerospikeConfig.user = config.username;
  aerospikeConfig.password = config.password;
}

// Test connection
console.log('\n⏳ Connecting to Aerospike...\n');

Aerospike.connect(aerospikeConfig)
  .then(async (client) => {
    console.log('✅ Connected successfully!\n');

    // Get cluster info
    try {
      const info = await client.info('build', { timeout: 1000 });
      console.log('📊 Cluster Information:');
      Object.entries(info).forEach(([node, build]) => {
        console.log(`  Node: ${node}`);
        console.log(`  Build: ${build}`);
      });
    } catch (error) {
      console.log('ℹ️  Could not retrieve cluster info');
    }

    // Test namespace access
    console.log(`\n🔍 Testing namespace access: "${config.namespace}"`);
    try {
      const key = new Aerospike.Key(config.namespace, 'test_set', 'test_key_' + Date.now());

      // Try to write a test record
      await client.put(key, {
        test: 'connection_test',
        timestamp: new Date().toISOString(),
      });
      console.log('  ✅ Write test: SUCCESS');

      // Try to read the test record
      const record = await client.get(key);
      console.log('  ✅ Read test: SUCCESS');
      console.log(`  Data: ${JSON.stringify(record.bins)}`);

      // Clean up - remove test record
      await client.remove(key);
      console.log('  ✅ Delete test: SUCCESS');

    } catch (error) {
      console.log(`  ❌ Namespace access test failed: ${error.message}`);
    }

    // Get namespaces
    try {
      const nsInfo = await client.infoAll('namespaces');
      const namespaces = new Set();
      Object.values(nsInfo).forEach((nodeInfo) => {
        const ns = nodeInfo.split(';').filter(s => s.length > 0);
        ns.forEach(n => namespaces.add(n));
      });

      console.log(`\n📁 Available Namespaces: ${Array.from(namespaces).join(', ')}`);
    } catch (error) {
      console.log('ℹ️  Could not retrieve namespaces');
    }

    // Close connection
    await client.close();
    console.log('\n✅ Connection test completed successfully!');
    console.log('\n💡 You can now use the web UI at: http://localhost:3000');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Connection failed!\n');
    console.error('Error details:');
    console.error(`  Code: ${error.code}`);
    console.error(`  Message: ${error.message}`);

    console.error('\n📋 Troubleshooting:');
    console.error('  1. Check if Aerospike is running on the host');
    console.error('  2. Verify the host IP and port are correct');
    console.error('  3. Check firewall settings');
    console.error('  4. Verify username/password if authentication is enabled');
    console.error('  5. Ensure the namespace exists in your cluster\n');

    process.exit(1);
  });
