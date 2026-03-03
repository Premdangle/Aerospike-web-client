'use client';

import { useState, useEffect } from 'react';
import { useConnectionStore } from '@/lib/store/connectionStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Download } from 'lucide-react';

export default function BatchExportPage() {
  const { getActiveConnection, currentNamespace, setCurrentNamespace, currentSet, setCurrentSet } = useConnectionStore();
  const activeConnection = getActiveConnection();
  const { toast } = useToast();

  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [sets, setSets] = useState<string[]>([]);
  const [format, setFormat] = useState<'csv' | 'json'>('json');
  const [exportData, setExportData] = useState('');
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

  const handleExport = async () => {
    if (!currentNamespace || !currentSet) {
      toast({
        title: 'Error',
        description: 'Please select namespace and set',
        variant: 'destructive',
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
        setExportData(result.data);
        if (result.count === 0) {
          toast({
            title: 'Export Complete',
            description: `No records found in ${currentSet}`,
            variant: 'default',
          });
        } else {
          toast({
            title: 'Export Complete',
            description: `Exported ${result.count} records from ${currentNamespace}.${currentSet}`,
          });
        }
      } else {
        toast({
          title: 'Export Failed',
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
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = () => {
    const blob = new Blob([exportData], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `export_${currentSet}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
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
        <h2 className="text-3xl font-bold tracking-tight">Batch Export</h2>
        <p className="text-muted-foreground">
          Export records to CSV or JSON format
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Export Configuration</CardTitle>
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

          <Button onClick={handleExport} disabled={loading} className="w-full">
            <Download className="mr-2 h-4 w-4" />
            {loading ? 'Exporting...' : 'Export Records'}
          </Button>

          {exportData && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Exported Data</Label>
                  <Button onClick={downloadFile} size="sm" variant="outline">
                    Download File
                  </Button>
                </div>
                <Textarea
                  value={exportData}
                  readOnly
                  rows={15}
                  className="font-mono text-sm"
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
