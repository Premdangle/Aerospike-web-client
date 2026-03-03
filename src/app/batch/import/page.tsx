'use client';

import { useState, useEffect } from 'react';
import { useConnectionStore } from '@/lib/store/connectionStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Upload } from 'lucide-react';

export default function BatchImportPage() {
  const { getActiveConnection, currentNamespace, setCurrentNamespace, currentSet, setCurrentSet } = useConnectionStore();
  const activeConnection = getActiveConnection();
  const { toast } = useToast();

  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [sets, setSets] = useState<string[]>([]);
  const [format, setFormat] = useState<'csv' | 'json'>('json');
  const [data, setData] = useState('');
  const [loading, setLoading] = useState(false);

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
      console.error(error);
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

  const handleImport = async () => {
    if (!currentNamespace || !currentSet || !data) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/aerospike/batch/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namespace: currentNamespace,
          set: currentSet,
          format,
          data,
        }),
      });

      const result = await response.json();
      if (result.success > 0) {
        toast({
          title: 'Import Complete',
          description: `Successfully imported ${result.success} records. Failed: ${result.failed}`,
        });
        setData('');
      } else {
        toast({
          title: 'Import Failed',
          description: result.errors?.[0] || 'Failed to import data',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to import data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const exampleCSV = `key,name,age,city
user1,Alice,30,New York
user2,Bob,25,San Francisco
user3,Charlie,35,Boston`;

  const exampleJSON = `[
  {"key": "user1", "name": "Alice", "age": 30, "city": "New York"},
  {"key": "user2", "name": "Bob", "age": 25, "city": "San Francisco"},
  {"key": "user3", "name": "Charlie", "age": 35, "city": "Boston"}
]`;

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
        <h2 className="text-3xl font-bold tracking-tight">Batch Import</h2>
        <p className="text-muted-foreground">
          Import multiple records from CSV or JSON
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Import Configuration</CardTitle>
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
            <div className="space-y-2">
              <Label>Format</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={format}
                onChange={(e) => setFormat(e.target.value as any)}
              >
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Data</Label>
            <Textarea
              value={data}
              onChange={(e) => setData(e.target.value)}
              rows={12}
              className="font-mono text-sm"
              placeholder={format === 'csv' ? exampleCSV : exampleJSON}
            />
          </div>

          <div className="rounded-md bg-gray-50 p-4 text-sm">
            <p className="font-medium mb-2">Example {format.toUpperCase()}:</p>
            <pre className="text-xs overflow-auto">
              {format === 'csv' ? exampleCSV : exampleJSON}
            </pre>
          </div>

          <Button onClick={handleImport} disabled={loading} className="w-full">
            <Upload className="mr-2 h-4 w-4" />
            {loading ? 'Importing...' : 'Import Records'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
