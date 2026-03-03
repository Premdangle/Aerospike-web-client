'use client';

import { useConnectionStore } from '@/lib/store/connectionStore';
import { Button } from '@/components/ui/button';
import { Database, Menu } from 'lucide-react';
import { useUIStore } from '@/lib/store/uiStore';

export function Header() {
  const { getActiveConnection, currentNamespace, currentSet } = useConnectionStore();
  const { toggleSidebar } = useUIStore();
  const activeConnection = getActiveConnection();

  return (
    <header className="border-b bg-white px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={toggleSidebar}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Database className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">Aerospike CRUD UI</h1>
          </div>
        </div>

        {activeConnection && (
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="font-medium">{activeConnection.name}</span>
            </div>
            {currentNamespace && (
              <>
                <span>/</span>
                <span>{currentNamespace}</span>
              </>
            )}
            {currentSet && (
              <>
                <span>/</span>
                <span className="font-medium">{currentSet}</span>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
