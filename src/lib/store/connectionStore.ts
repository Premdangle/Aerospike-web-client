import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AerospikeConnection } from '@/types/aerospike';

interface ConnectionState {
  connections: AerospikeConnection[];
  activeConnectionId: string | null;
  currentNamespace: string | null;
  currentSet: string | null;

  // Actions
  addConnection: (connection: AerospikeConnection) => void;
  updateConnection: (id: string, connection: Partial<AerospikeConnection>) => void;
  removeConnection: (id: string) => void;
  setActiveConnection: (id: string) => void;
  setCurrentNamespace: (namespace: string) => void;
  setCurrentSet: (set: string) => void;
  getActiveConnection: () => AerospikeConnection | null;
  clearCurrentContext: () => void;
}

export const useConnectionStore = create<ConnectionState>()(
  persist(
    (set, get) => ({
      connections: [],
      activeConnectionId: null,
      currentNamespace: null,
      currentSet: null,

      addConnection: (connection) => {
        set((state) => ({
          connections: [...state.connections, connection],
        }));
      },

      updateConnection: (id, updates) => {
        set((state) => ({
          connections: state.connections.map((conn) =>
            conn.id === id ? { ...conn, ...updates } : conn
          ),
        }));
      },

      removeConnection: (id) => {
        set((state) => ({
          connections: state.connections.filter((conn) => conn.id !== id),
          activeConnectionId:
            state.activeConnectionId === id ? null : state.activeConnectionId,
        }));
      },

      setActiveConnection: (id) => {
        set({ activeConnectionId: id });
      },

      setCurrentNamespace: (namespace) => {
        set({ currentNamespace: namespace, currentSet: null });
      },

      setCurrentSet: (setName: string) => {
        set({ currentSet: setName });
      },

      getActiveConnection: () => {
        const state = get();
        return (
          state.connections.find(
            (conn) => conn.id === state.activeConnectionId
          ) || null
        );
      },

      clearCurrentContext: () => {
        set({ currentNamespace: null, currentSet: null });
      },
    }),
    {
      name: 'aerospike-connections',
      // Only persist connections, not active state
      partialize: (state) => ({ connections: state.connections }),
    }
  )
);
