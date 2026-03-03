'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useConnectionStore } from '@/lib/store/connectionStore';
import { ConnectionDialog } from '@/components/connections/ConnectionDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Home() {
  const router = useRouter();
  const { connections, removeConnection, setActiveConnection, getActiveConnection } = useConnectionStore();
  const { toast } = useToast();
  const activeConnection = getActiveConnection();

  // Redirect to login if no active connection
  useEffect(() => {
    if (connections.length === 0) {
      router.push('/login');
    }
  }, [connections.length, router]);

  const handleRemove = async (id: string) => {
    try {
      await fetch(`/api/aerospike/connect?connectionId=${id}`, {
        method: 'DELETE',
      });
      removeConnection(id);
      toast({
        title: 'Success',
        description: 'Connection removed',
      });

      // If no connections left, redirect to login
      if (connections.length === 1) {
        router.push('/login');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to remove connection',
        variant: 'destructive',
      });
    }
  };

  const handleLogout = async () => {
    if (activeConnection) {
      await handleRemove(activeConnection.id);
    }
  };

  if (connections.length === 0) {
    return null; // Will redirect to login
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            Manage your Aerospike database connections
          </p>
        </div>
        <div className="flex gap-2">
          <ConnectionDialog />
          {activeConnection && (
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {connections.map((connection) => (
          <Card key={connection.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {connection.name}
                    {activeConnection?.id === connection.id && (
                      <Badge variant="default">Active</Badge>
                    )}
                  </CardTitle>
                  <CardDescription>{connection.hosts}</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemove(connection.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Namespace:</span>
                  <span className="font-medium">{connection.namespace}</span>
                </div>
                {connection.user && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">User:</span>
                    <span className="font-medium">{connection.user}</span>
                  </div>
                )}
                {activeConnection?.id !== connection.id && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => setActiveConnection(connection.id)}
                  >
                    Set as Active
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Stats */}
      {activeConnection && (
        <Card>
          <CardHeader>
            <CardTitle>Active Connection</CardTitle>
            <CardDescription>
              Connected to {activeConnection.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Hosts</p>
                <p className="text-2xl font-bold">{activeConnection.hosts.split(',').length}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Namespace</p>
                <p className="text-2xl font-bold">{activeConnection.namespace}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Timeout</p>
                <p className="text-2xl font-bold">
                  {activeConnection.connectionTimeout ? `${activeConnection.connectionTimeout / 1000}s` : 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
