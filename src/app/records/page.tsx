'use client';

import { useState, useEffect } from 'react';
import { useConnectionStore } from '@/lib/store/connectionStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Trash2, Eye, Download } from 'lucide-react';

export default function RecordsPage() {
  const { getActiveConnection, currentNamespace, setCurrentNamespace, currentSet, setCurrentSet } = useConnectionStore();
  const activeConnection = getActiveConnection();
  const { toast } = useToast();

  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [sets, setSets] = useState<string[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Create record dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newBins, setNewBins] = useState('{"name": "example", "value": 123}');

  // View record dialog state
  const [viewOpen, setViewOpen] = useState(false);
  const [viewRecord, setViewRecord] = useState<any>(null);

  useEffect(() => {
    if (activeConnection) {
      loadNamespaces();
    }
  }, [activeConnection]);

  useEffect(() => {
    if (currentNamespace) {
      loadSets();
    }
  }, [currentNamespace]);

  const loadNamespaces = async () => {
    try {
      const response = await fetch('/api/aerospike/namespaces');
      const result = await response.json();
      if (result.success) {
        setNamespaces(result.namespaces);
        if (result.namespaces.length > 0 && !currentNamespace) {
          setCurrentNamespace(result.namespaces[0]);
        }
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load namespaces',
        variant: 'destructive',
      });
    }
  };

  const loadSets = async () => {
    if (!currentNamespace) return;
    try {
      const response = await fetch(`/api/aerospike/sets?namespace=${currentNamespace}`);
      const result = await response.json();
      if (result.success) {
        setSets(result.sets);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load sets',
        variant: 'destructive',
      });
    }
  };

  const loadRecords = async () => {
    if (!currentNamespace || !currentSet) {
      toast({
        title: 'Info',
        description: 'Please select namespace and set',
      });
      return;
    }

    if (!activeConnection) {
      toast({
        title: 'Error',
        description: 'No active connection',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/aerospike/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namespace: currentNamespace,
          set: currentSet,
          connection: activeConnection,
        }),
      });

      const result = await response.json();
      if (result.success) {
        setRecords(result.records);
        toast({
          title: 'Success',
          description: `Loaded ${result.records.length} records`,
        });
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to scan records',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to scan records',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const createRecord = async () => {
    if (!currentNamespace || !currentSet || !newKey) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      const bins = JSON.parse(newBins);
      const response = await fetch('/api/aerospike/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namespace: currentNamespace,
          set: currentSet,
          key: newKey,
          bins,
        }),
      });

      const result = await response.json();
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Record created successfully',
        });
        setCreateOpen(false);
        setNewKey('');
        setNewBins('{"name": "example", "value": 123}');
        loadRecords();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create record',
        variant: 'destructive',
      });
    }
  };

  const deleteRecord = async (key: string) => {
    if (!currentNamespace || !currentSet) return;

    try {
      const response = await fetch(
        `/api/aerospike/records/${key}?namespace=${currentNamespace}&set=${currentSet}`,
        { method: 'DELETE' }
      );

      const result = await response.json();
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Record deleted successfully',
        });
        loadRecords();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete record',
        variant: 'destructive',
      });
    }
  };

  const exportData = async (format: 'csv' | 'json') => {
    if (!currentNamespace || !currentSet || !activeConnection) {
      toast({
        title: 'Error',
        description: 'Please select namespace and set first',
        variant: 'destructive',
      });
      return;
    }

    try {
      const response = await fetch('/api/aerospike/batch/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namespace: currentNamespace,
          set: currentSet,
          format,
          connection: activeConnection,
        }),
      });

      const result = await response.json();
      if (result.success) {
        // Create a download link
        const blob = new Blob([result.data], {
          type: format === 'csv' ? 'text/csv' : 'application/json',
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast({
          title: 'Success',
          description: `Exported ${result.count} records`,
        });
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to export data',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to export data',
        variant: 'destructive',
      });
    }
  };

  if (!activeConnection) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">
            Please connect to a cluster first
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Records</h2>
          <p className="text-muted-foreground">Browse and manage Aerospike records</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Record
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Record</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Key *</Label>
                <Input
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="record_key"
                />
              </div>
              <div className="space-y-2">
                <Label>Bins (JSON) *</Label>
                <Textarea
                  value={newBins}
                  onChange={(e) => setNewBins(e.target.value)}
                  rows={10}
                  className="font-mono text-sm"
                />
              </div>
              <Button onClick={createRecord} className="w-full">
                Create Record
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scan Records</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Namespace</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={currentNamespace || ''}
                onChange={(e) => setCurrentNamespace(e.target.value)}
              >
                <option value="">Select namespace</option>
                {namespaces.map((ns) => (
                  <option key={ns} value={ns}>
                    {ns}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Set</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={currentSet || ''}
                onChange={(e) => setCurrentSet(e.target.value)}
              >
                <option value="">Select set</option>
                {sets.map((set) => (
                  <option key={set} value={set}>
                    {set}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={loadRecords} disabled={loading} className="w-full">
                <Search className="mr-2 h-4 w-4" />
                {loading ? 'Scanning...' : 'Scan Records'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {records.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>Results ({records.length} records)</CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportData('csv')}
              >
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportData('json')}
              >
                <Download className="mr-2 h-4 w-4" />
                Export JSON
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Bins</TableHead>
                  <TableHead>TTL</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-mono">{String(record.key.key)}</TableCell>
                    <TableCell className="max-w-md truncate">
                      {JSON.stringify(record.bins)}
                    </TableCell>
                    <TableCell>
                      {record.ttl === -1 ? 'Never' : record.ttl ? `${record.ttl}s` : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setViewRecord(record);
                            setViewOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteRecord(String(record.key.key))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record Details</DialogTitle>
          </DialogHeader>
          {viewRecord && (
            <div className="space-y-4">
              <div>
                <Label>Key</Label>
                <div className="mt-1 font-mono text-sm">{String(viewRecord.key.key)}</div>
              </div>
              <div>
                <Label>Bins</Label>
                <pre className="mt-1 rounded-md bg-gray-100 p-4 text-sm overflow-auto max-h-96">
                  {JSON.stringify(viewRecord.bins, null, 2)}
                </pre>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>TTL</Label>
                  <div className="mt-1 text-sm">
                    {viewRecord.ttl === -1 ? 'Never expires' : viewRecord.ttl ? `${viewRecord.ttl}s` : 'N/A'}
                  </div>
                </div>
                <div>
                  <Label>Generation</Label>
                  <div className="mt-1 text-sm">{viewRecord.gen || 'N/A'}</div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
