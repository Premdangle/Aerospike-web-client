const Aerospike = require('aerospike');
const fs = require('fs');
const path = require('path');

// Configuration - update these values
const config = {
  hosts: process.env.AEROSPIKE_HOSTS || '172.16.0.4:3000',
  user: process.env.AEROSPIKE_USERNAME || 'admin',
  password: process.env.AEROSPIKE_PASSWORD || 'admin',
  policies: {
    read: new Aerospike.ReadPolicy({
      totalTimeout: 1000
    })
  }
};

const namespace = process.env.AEROSPIKE_NAMESPACE || 'superteam';
const setName = process.argv[2] || 'userEvents';
const outputFormat = process.argv[3] || 'json'; // 'json' or 'csv'

async function exportKeys() {
  let client;

  try {
    console.log(`Connecting to Aerospike at ${config.hosts}...`);
    client = await Aerospike.connect(config);
    console.log('Connected successfully!\n');

    console.log(`Scanning namespace: ${namespace}, set: ${setName}`);

    const keys = [];
    const scan = client.scan(namespace, setName);

    const stream = scan.foreach();

    await new Promise((resolve, reject) => {
      stream.on('data', (record) => {
        const keyValue = record.key.key;
        let processedKey;

        if (keyValue === undefined || keyValue === null) {
          // Key not stored, use digest
          if (record.key.digest) {
            const digestHex = record.key.digest.toString('hex');
            processedKey = `PK:${digestHex}`;
          } else {
            processedKey = 'unknown';
          }
        } else if (Buffer.isBuffer(keyValue)) {
          processedKey = keyValue.toString('utf8');
        } else {
          processedKey = String(keyValue);
        }

        keys.push({
          key: processedKey,
          digest: record.key.digest ? record.key.digest.toString('hex') : null,
          namespace: record.key.ns,
          set: record.key.set
        });
      });

      stream.on('error', (error) => {
        reject(error);
      });

      stream.on('end', () => {
        resolve();
      });
    });

    console.log(`\nFound ${keys.length} keys\n`);

    // Export to file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    let filename;
    let content;

    if (outputFormat === 'csv') {
      filename = `keys_${namespace}_${setName}_${timestamp}.csv`;
      content = 'key,digest,namespace,set\n' +
        keys.map(k => `"${k.key}","${k.digest}","${k.namespace}","${k.set}"`).join('\n');
    } else {
      filename = `keys_${namespace}_${setName}_${timestamp}.json`;
      content = JSON.stringify(keys, null, 2);
    }

    const outputPath = path.join(__dirname, '..', 'exports', filename);

    // Create exports directory if it doesn't exist
    const exportsDir = path.join(__dirname, '..', 'exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    fs.writeFileSync(outputPath, content);
    console.log(`Exported ${keys.length} keys to: ${outputPath}`);

    // Also print first 10 keys as preview
    console.log('\nFirst 10 keys:');
    keys.slice(0, 10).forEach((k, i) => {
      console.log(`${i + 1}. ${k.key}`);
    });

  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  } finally {
    if (client) {
      client.close();
      console.log('\nConnection closed.');
    }
  }
}

// Run the script
console.log('=== Aerospike Key Export Script ===\n');
exportKeys();
