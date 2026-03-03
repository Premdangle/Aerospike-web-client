# Aerospike Key Export Script

This script exports all keys (including digest-based PK keys) from an Aerospike set to a file.

## Usage

### Basic Usage (JSON format)
```bash
npm run export:keys
```

This will export all keys from the `userEvents` set to a JSON file in the `exports/` folder.

### Export as CSV
```bash
npm run export:keys:csv
```

### Custom Set
```bash
node scripts/exportKeys.js <setName> <format>
```

Examples:
```bash
# Export from 'mySet' as JSON
node scripts/exportKeys.js mySet json

# Export from 'users' as CSV
node scripts/exportKeys.js users csv
```

## Configuration

The script uses environment variables from your `.env.local` file:
- `AEROSPIKE_HOSTS` - Aerospike host (default: 172.16.0.4:3000)
- `AEROSPIKE_USERNAME` - Username (default: admin)
- `AEROSPIKE_PASSWORD` - Password (default: admin)
- `AEROSPIKE_NAMESPACE` - Namespace (default: superteam)

## Output

The script creates an `exports/` directory and saves files with the format:
- JSON: `keys_<namespace>_<set>_<timestamp>.json`
- CSV: `keys_<namespace>_<set>_<timestamp>.csv`

### JSON Format
```json
[
  {
    "key": "PK:08b76c5c73c74aad6fdc6d940126278c6bae7749",
    "digest": "08b76c5c73c74aad6fdc6d940126278c6bae7749",
    "namespace": "superteam",
    "set": "userEvents"
  },
  ...
]
```

### CSV Format
```csv
key,digest,namespace,set
"PK:08b76c5c73c74aad6fdc6d940126278c6bae7749","08b76c5c73c74aad6fdc6d940126278c6bae7749","superteam","userEvents"
...
```

## What are PK Keys?

Keys prefixed with `PK:` are digest-based keys. These are records where the original user key was not stored (created without the `SEND` policy). The digest is a one-way hash of the original key and cannot be reversed.

You can still retrieve these records by providing the original key - Aerospike will compute the digest and locate the record.
