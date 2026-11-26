import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getOfflineQueue, removeFromQueue } from '@/lib/offlineQueue';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useOfflineSync() {
  const queryClient = useQueryClient();

  const syncQueue = useCallback(async () => {
    const queue = getOfflineQueue();
    if (queue.length === 0) return;

    let synced = 0;
    for (const entry of queue) {
      try {
        const { error } = await supabase.from(entry.table).insert(entry.data as any);
        if (!error) {
          removeFromQueue(entry.id);
          synced++;
        }
      } catch {
        // Still offline or error, skip
      }
    }

    if (synced > 0) {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['income'] });
      toast.success(`Synced ${synced} offline record${synced > 1 ? 's' : ''}`);
    }
  }, [queryClient]);

  useEffect(() => {
    // Sync when coming back online
    const handleOnline = () => syncQueue();
    window.addEventListener('online', handleOnline);

    // Also try syncing on mount
    if (navigator.onLine) syncQueue();

    return () => window.removeEventListener('online', handleOnline);
  }, [syncQueue]);
}
