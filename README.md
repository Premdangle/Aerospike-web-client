# Aerospike CRUD UI

A full-featured Next.js application for managing Aerospike databases with complete CRUD operations, query capabilities, and batch import/export functionality.

## Features

- **Connection Management**: Connect to multiple Aerospike clusters with credential storage
- **CRUD Operations**: Create, read, update, and delete records with ease
- **Query Builder**: Execute queries with secondary indexes and filters
- **Scan Operations**: Browse all records in a namespace/set
- **Batch Operations**:
  - Import data from CSV or JSON
  - Export data to CSV or JSON
- **Modern UI**: Built with Next.js 15, React 19, and shadcn/ui components
- **State Management**: Zustand for lightweight, persistent state

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript
- **UI Components**: shadcn/ui (Radix UI + Tailwind CSS)
- **State Management**: Zustand with persistence
- **Database Client**: Aerospike Node.js Client
- **Validation**: Zod schemas
- **Styling**: Tailwind CSS

## Prerequisites

- Node.js 18+ installed
- Aerospike database running (default: localhost:3000)

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

The `.env.local` file is already configured with defaults:

```env
AEROSPIKE_HOSTS=localhost:3000
AEROSPIKE_NAMESPACE=test
```

Update these values if your Aerospike instance is running on different host/port.

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

### 4. Build for Production

```bash
npm run build
npm start
```

## Usage Guide

### Connecting to Aerospike

#### Login Page (Primary Method)

1. Open the application in your browser at [http://localhost:3000](http://localhost:3000)
2. You'll be automatically directed to the login page
3. Fill in the connection details:
   - **Connection Name**: A friendly name (e.g., "Primary Cluster")
   - **Hosts**: Comma-separated list (e.g., "localhost, 192.168.1.10")
   - **Port**: Default port for all hosts (e.g., "3000")
   - **Namespace**: The namespace to use (e.g., "test")
   - **Username/Password**: Optional authentication credentials
   - **Advanced Options**:
     - **Timeout**: Connection timeout in seconds (default: 30)
     - **Connection Queue Size**: Max connections per node (default: 256)
4. Click "Connect to Aerospike"

The login page provides runtime configuration matching this JSON structure:
```json
{
  "aerospike": {
    "hosts": ["localhost", "192.168.1.10"],
    "port": 3000,
    "username": "",
    "password": "",
    "timeout_seconds": 30,
    "connection_queue_size": 256,
    "namespace": "test"
  }
}
```

#### Dashboard Connection Dialog (Alternative)

Once logged in, you can add additional connections from the dashboard:
1. Click "New Connection" button on the dashboard
2. Fill in connection details
3. Click "Connect"

### Managing Records

#### Browsing Records

1. Navigate to **Records** page
2. Select namespace and set from dropdowns
3. Click "Scan Records" to load all records
4. View record details by clicking the eye icon
5. Delete records by clicking the trash icon

#### Creating Records

1. Click "Create Record" button
2. Enter a unique key
3. Provide bins as JSON (e.g., `{"name": "Alice", "age": 30}`)
4. Click "Create Record"

### Running Queries

1. Navigate to **Query** page
2. Select namespace and set
3. Optionally add filters:
   - **Bin Name**: The bin to filter on
   - **Operation**: equals, range, or contains
   - **Value**: The filter value(s)
4. Click "Run Query"

> **Note**: Queries with filters require secondary indexes to be created on the bins

### Batch Operations

#### Importing Data

1. Navigate to **Batch Import** page
2. Select namespace, set, and format (CSV or JSON)
3. Paste or type your data following the example format
4. Click "Import Records"

**Example JSON**:
```json
[
  {"key": "user1", "name": "Alice", "age": 30},
  {"key": "user2", "name": "Bob", "age": 25}
]
```

**Example CSV**:
```csv
key,name,age
user1,Alice,30
user2,Bob,25
```

#### Exporting Data

1. Navigate to **Batch Export** page
2. Select namespace, set, and format
3. Click "Export Records"
4. Download the file or copy the data

## Project Structure

```
/Users/premdangle/Desktop/Aerospike/
├── src/
│   ├── app/                        # Next.js App Router pages
│   │   ├── api/aerospike/          # API routes
│   │   ├── batch/                  # Batch import/export pages
│   │   ├── query/                  # Query builder page
│   │   ├── records/                # Records browser page
│   │   ├── layout.tsx              # Root layout
│   │   └── page.tsx                # Dashboard
│   ├── components/
│   │   ├── ui/                     # shadcn/ui components
│   │   ├── layout/                 # Header, Sidebar
│   │   └── connections/            # Connection management
│   ├── lib/
│   │   ├── aerospike/              # Aerospike client & operations
│   │   ├── store/                  # Zustand stores
│   │   └── utils.ts                # Utility functions
│   └── types/
│       └── aerospike.ts            # TypeScript types
└── package.json
```

## API Routes

All API routes are located in `src/app/api/aerospike/`:

- **POST** `/api/aerospike/connect` - Connect to cluster
- **DELETE** `/api/aerospike/connect` - Disconnect from cluster
- **GET** `/api/aerospike/namespaces` - List namespaces
- **GET** `/api/aerospike/sets` - List sets in namespace
- **POST** `/api/aerospike/records` - Create record
- **GET** `/api/aerospike/records` - Read record
- **PUT** `/api/aerospike/records/[key]` - Update record
- **DELETE** `/api/aerospike/records/[key]` - Delete record
- **POST** `/api/aerospike/query` - Execute query
- **POST** `/api/aerospike/scan` - Execute scan
- **POST** `/api/aerospike/batch/import` - Import data
- **POST** `/api/aerospike/batch/export` - Export data
- **GET** `/api/aerospike/indexes` - List indexes
- **POST** `/api/aerospike/indexes` - Create index
- **DELETE** `/api/aerospike/indexes` - Drop index

## Troubleshooting

### Connection Issues

- Verify Aerospike is running: `asd`
- Check firewall settings
- Confirm host and port in connection dialog
- Review browser console for error messages

### Import/Export Errors

- Ensure data format matches the example
- Check that all records have a "key" field
- Verify namespace and set exist
- Review bin data types (use numbers without quotes)

### Query Not Returning Results

- Verify namespace and set are correct
- Ensure records exist (use Scan first)
- Check if secondary index exists for filtered bins
- Try querying without filters first

## Development

### Adding New Features

1. **Backend**: Add API route in `src/app/api/aerospike/`
2. **Frontend**: Create page in `src/app/`
3. **Components**: Add reusable components in `src/components/`
4. **State**: Extend stores in `src/lib/store/`

### Running Linter

```bash
npm run lint
```

### Type Checking

```bash
npx tsc --noEmit
```

## Security Considerations

- Connection credentials are stored in browser localStorage
- For production use, implement:
  - Server-side authentication
  - Encrypted credential storage
  - Role-based access control
  - HTTPS/TLS connections

## License

MIT

## Support

For issues or questions, please create an issue in the repository.
