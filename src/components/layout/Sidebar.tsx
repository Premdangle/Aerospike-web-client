'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUIStore } from '@/lib/store/uiStore';
import { cn } from '@/lib/utils';
import {
  Database,
  Table2,
  Search,
  Upload,
  Download,
  Home
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Records', href: '/records', icon: Table2 },
  { name: 'Query', href: '/query', icon: Search },
  { name: 'Batch Import', href: '/batch/import', icon: Upload },
  { name: 'Batch Export', href: '/batch/export', icon: Download },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isSidebarOpen } = useUIStore();

  if (!isSidebarOpen) return null;

  return (
    <aside className="w-64 border-r bg-gray-50 p-4">
      <nav className="space-y-1">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-gray-100 hover:text-foreground'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
