# Login Page Guide

## Overview

The Aerospike CRUD UI now features a dedicated login page that allows you to configure your Aerospike connection at runtime with all advanced options.

## Accessing the Login Page

When you first visit the application at [http://localhost:3000](http://localhost:3000), you'll be automatically redirected to the login page at [http://localhost:3000/login](http://localhost:3000/login).

## Connection Parameters

### Required Fields

- **Connection Name**: A friendly identifier for your connection
  - Example: "Primary Cluster", "Production DB", "Local Dev"

- **Hosts**: Comma-separated list of Aerospike host addresses
  - Example: `localhost`
  - Example: `192.168.1.10, 192.168.1.11`
  - Example: `aerospike-1.example.com, aerospike-2.example.com`

- **Port**: Default port for all hosts
  - Default: `3000`
  - This port will be appended to all hosts unless a host already specifies a port

- **Namespace**: The Aerospike namespace to connect to
  - Example: `test`, `production`, `myapp`

### Optional Authentication

- **Username**: Aerospike user (if authentication is enabled)
- **Password**: User password

### Advanced Options

- **Timeout (seconds)**: Connection and operation timeout
  - Default: `30` seconds
  - Converted to milliseconds internally

- **Connection Queue Size**: Maximum connections per node
  - Default: `256`
  - Controls connection pool size

## Configuration Format

The login page maps to this JSON configuration structure:

```json
{
  "aerospike": {
    "hosts": ["localhost", "192.168.1.10"],
    "port": 3000,
    "username": "admin",
    "password": "secret",
    "timeout_seconds": 30,
    "connection_queue_size": 256,
    "namespace": "test"
  }
}
```

## How It Works

1. **Fill in the form** with your Aerospike connection details
2. **Click "Connect to Aerospike"** - the app will:
   - Parse and validate your inputs
   - Combine hosts with the specified port (e.g., `localhost` + `3000` = `localhost:3000`)
   - Attempt to connect to the Aerospike cluster via API
   - Save the connection to browser localStorage for persistence
   - Set it as the active connection
3. **On success**: Redirect to the dashboard
4. **On failure**: Display error message with details

## Multiple Hosts

You can specify multiple hosts for high availability:

- Enter: `node1.example.com, node2.example.com, node3.example.com`
- Port: `3000`
- Result: Connects to all three nodes on port 3000

## Security Notes

- Credentials are stored in browser's localStorage
- Connection details persist across sessions
- For production use, consider implementing:
  - Server-side authentication
  - Encrypted credential storage
  - HTTPS/TLS connections

## Logout

Once logged in, you can logout from the dashboard:
1. Click the **"Logout"** button in the dashboard header
2. This will disconnect from the cluster and redirect back to login

## Example Configurations

### Local Development

```
Connection Name: Local Dev
Hosts: localhost
Port: 3000
Namespace: test
Username: (leave empty)
Password: (leave empty)
Timeout: 30
Connection Queue Size: 256
```

### Production Cluster with Authentication

```
Connection Name: Production
Hosts: prod-as-1.example.com, prod-as-2.example.com
Port: 3000
Namespace: myapp
Username: admin
Password: secure_password_here
Timeout: 60
Connection Queue Size: 512
```

### Multi-Region Setup

```
Connection Name: Global Cluster
Hosts: us-east-1.aerospike.example.com, us-west-2.aerospike.example.com, eu-west-1.aerospike.example.com
Port: 3000
Namespace: global_data
Username: app_user
Password: ••••••••
Timeout: 45
Connection Queue Size: 256
```

## Troubleshooting

### "Connection Failed" Error

- Verify Aerospike is running on the specified hosts
- Check firewall rules allow connection to the port
- Confirm namespace exists in your Aerospike cluster
- Validate username/password if authentication is enabled

### "Timeout" Error

- Increase the timeout value
- Check network latency to Aerospike hosts
- Verify Aerospike service is responding

### Cannot Access Login Page

- Ensure dev server is running: `npm run dev`
- Check browser console for errors
- Clear browser cache and localStorage
- Try accessing directly: [http://localhost:3000/login](http://localhost:3000/login)

## Alternative: Dashboard Connection Dialog

After logging in, you can still add additional connections using the "New Connection" button on the dashboard for managing multiple clusters.
