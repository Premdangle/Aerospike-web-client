'use client';

import { useState, useEffect } from 'react';
import { useConnectionStore } from '@/lib/store/connectionStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Search } from 'lucide-react';

export default function QueryPage() {
  const { getActiveConnection, currentNamespace, setCurrentNamespace, currentSet, setCurrentSet } = useConnectionStore();
  const activeConnection = getActiveConnection();
  const { toast } = useToast();

  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [sets, setSets] = useState<string[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Filter state
  const [binName, setBinName] = useState('');
  const [operation, setOperation] = useState<'equals' | 'range'>('equals');
  const [value, setValue] = useState('');
  const [minValue, setMinValue] = useState('');
  const [maxValue, setMaxValue] = useState('');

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
      console.error(error);
    }
  };

  const runQuery = async () => {
    if (!currentNamespace || !currentSet) {
      toast({
        title: 'Error',
        description: 'Please select namespace and set',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const filters = binName ? [{
        bin: binName,
        operation,
        ...(operation === 'equals' ? { value } : { min: minValue, max: maxValue }),
      }] : [];

      const response = await fetch('/api/aerospike/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namespace: currentNamespace,
          set: currentSet,
          filters,
        }),
      });

      const result = await response.json();
      if (result.success) {
        setResults(result.records);
        toast({
          title: 'Success',
          description: `Found ${result.records.length} records`,
        });
      } else {
        toast({
          title: 'Query Failed',
          description: result.error || 'Failed to execute query',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to execute query',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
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
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Query Builder</h2>
        <p className="text-muted-foreground">
          Build and execute queries with secondary indexes
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Query Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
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
          </div>

          <div className="border-t pt-4">
            <h3 className="font-semibold mb-4">Filters (Optional)</h3>
            <div className="grid gap-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Bin Name</Label>
                  <Input
                    value={binName}
                    onChange={(e) => setBinName(e.target.value)}
                    placeholder="bin_name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Operation</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={operation}
                    onChange={(e) => setOperation(e.target.value as any)}
                  >
                    <option value="equals">Equals</option>
                    <option value="range">Range</option>
                  </select>
                </div>
              </div>

              {operation === 'equals' ? (
                <div className="space-y-2">
                  <Label>Value</Label>
                  <Input
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="value"
                  />
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Min Value</Label>
                    <Input
                      value={minValue}
                      onChange={(e) => setMinValue(e.target.value)}
                      placeholder="min"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Value</Label>
                    <Input
                      value={maxValue}
                      onChange={(e) => setMaxValue(e.target.value)}
                      placeholder="max"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <Button onClick={runQuery} disabled={loading} className="w-full">
            <Search className="mr-2 h-4 w-4" />
            {loading ? 'Querying...' : 'Run Query'}
          </Button>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Results ({results.length} records)</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Bins</TableHead>
                  <TableHead>TTL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((record, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-mono">{String(record.key.key)}</TableCell>
                    <TableCell className="max-w-md truncate">
                      {JSON.stringify(record.bins)}
                    </TableCell>
                    <TableCell>{record.ttl || 'N/A'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
