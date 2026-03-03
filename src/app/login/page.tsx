'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useConnectionStore } from '@/lib/store/connectionStore';
import { Database, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const router = useRouter();
  const { addConnection, setActiveConnection } = useConnectionStore();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    connectionName: 'Primary Cluster',
    hosts: '',
    port: '3000',
    namespace: '',
    username: '',
    password: '',
    timeoutSeconds: '30',
    connectionQueueSize: '256',
  });

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.hosts || !formData.namespace) {
      toast({
        title: 'Validation Error',
        description: 'Hosts and namespace are required',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      // Parse hosts - can be comma-separated or array
      const hostsList = formData.hosts.split(',').map(h => h.trim());
      const hostsWithPorts = hostsList.map(host => {
        // If host already has port, use it; otherwise append the default port
        return host.includes(':') ? host : `${host}:${formData.port}`;
      }).join(',');

      const connectionId = `conn_${Date.now()}`;
      const timeout = parseInt(formData.timeoutSeconds) * 1000; // Convert to milliseconds

      // Attempt connection
      const response = await fetch('/api/aerospike/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: connectionId,
          name: formData.connectionName,
          hosts: hostsWithPorts,
          namespace: formData.namespace,
          user: formData.username || undefined,
          password: formData.password || undefined,
          connectionTimeout: timeout,
          maxConnsPerNode: parseInt(formData.connectionQueueSize),
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Save connection to store
        addConnection({
          id: connectionId,
          name: formData.connectionName,
          hosts: hostsWithPorts,
          namespace: formData.namespace,
          user: formData.username || undefined,
          password: formData.password || undefined,
          connectionTimeout: timeout,
          maxConnsPerNode: parseInt(formData.connectionQueueSize),
          isActive: true,
          lastConnected: new Date(),
        });

        setActiveConnection(connectionId);

        toast({
          title: 'Connected Successfully',
          description: `Connected to ${formData.connectionName}`,
        });

        // Redirect to dashboard
        router.push('/');
      } else {
        toast({
          title: 'Connection Failed',
          description: result.error || 'Unable to connect to Aerospike cluster',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Connection Error',
        description: error.message || 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Database className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold">Aerospike CRUD UI</CardTitle>
          <CardDescription>
            Connect to your Aerospike cluster to get started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            {/* Connection Name */}
            <div className="space-y-2">
              <Label htmlFor="connectionName">Connection Name</Label>
              <Input
                id="connectionName"
                placeholder="Primary Cluster"
                value={formData.connectionName}
                onChange={(e) => handleChange('connectionName', e.target.value)}
              />
            </div>

            {/* Hosts and Port */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="hosts">
                  Hosts *
                  <span className="text-xs text-muted-foreground ml-2">
                    (comma-separated)
                  </span>
                </Label>
                <Input
                  id="hosts"
                  placeholder="localhost, 192.168.1.10"
                  value={formData.hosts}
                  onChange={(e) => handleChange('hosts', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="port">Port</Label>
                <Input
                  id="port"
                  type="number"
                  placeholder="3000"
                  value={formData.port}
                  onChange={(e) => handleChange('port', e.target.value)}
                />
              </div>
            </div>

            {/* Namespace */}
            <div className="space-y-2">
              <Label htmlFor="namespace">Namespace *</Label>
              <Input
                id="namespace"
                placeholder="test"
                value={formData.namespace}
                onChange={(e) => handleChange('namespace', e.target.value)}
                required
              />
            </div>

            {/* Authentication (Optional) */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-medium mb-4">Authentication (Optional)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    placeholder="admin"
                    value={formData.username}
                    onChange={(e) => handleChange('username', e.target.value)}
                    autoComplete="username"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    autoComplete="current-password"
                  />
                </div>
              </div>
            </div>

            {/* Advanced Options */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-medium mb-4">Advanced Options</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="timeoutSeconds">Timeout (seconds)</Label>
                  <Input
                    id="timeoutSeconds"
                    type="number"
                    placeholder="30"
                    value={formData.timeoutSeconds}
                    onChange={(e) => handleChange('timeoutSeconds', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="connectionQueueSize">Connection Queue Size</Label>
                  <Input
                    id="connectionQueueSize"
                    type="number"
                    placeholder="256"
                    value={formData.connectionQueueSize}
                    onChange={(e) => handleChange('connectionQueueSize', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Connect to Aerospike
                </>
              )}
            </Button>

            {/* Help Text */}
            <p className="text-xs text-center text-muted-foreground">
              Your connection details are stored securely in your browser
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
