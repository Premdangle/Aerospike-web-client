'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useConnectionStore } from '@/lib/store/connectionStore';
import { Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function ConnectionDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [hosts, setHosts] = useState('localhost:3000');
  const [namespace, setNamespace] = useState('test');
  const [loading, setLoading] = useState(false);

  const { addConnection, setActiveConnection } = useConnectionStore();
  const { toast } = useToast();

  const handleConnect = async () => {
    if (!name || !hosts || !namespace) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    const connectionId = `conn_${Date.now()}`;

    try {
      const response = await fetch('/api/aerospike/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: connectionId,
          name,
          hosts,
          namespace,
        }),
      });

      const result = await response.json();

      if (result.success) {
        addConnection({
          id: connectionId,
          name,
          hosts,
          namespace,
          isActive: true,
          lastConnected: new Date(),
        });
        setActiveConnection(connectionId);

        toast({
          title: 'Success',
          description: 'Connected to Aerospike cluster',
        });

        setOpen(false);
        setName('');
        setHosts('localhost:3000');
        setNamespace('test');
      } else {
        toast({
          title: 'Connection Failed',
          description: result.error || 'Failed to connect',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to connect to cluster',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Connection
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect to Aerospike</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Connection Name *</Label>
            <Input
              id="name"
              placeholder="My Cluster"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hosts">Hosts *</Label>
            <Input
              id="hosts"
              placeholder="localhost:3000"
              value={hosts}
              onChange={(e) => setHosts(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Comma-separated list of host:port
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="namespace">Default Namespace *</Label>
            <Input
              id="namespace"
              placeholder="test"
              value={namespace}
              onChange={(e) => setNamespace(e.target.value)}
            />
          </div>
          <Button
            onClick={handleConnect}
            className="w-full"
            disabled={loading}
          >
            {loading ? 'Connecting...' : 'Connect'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
