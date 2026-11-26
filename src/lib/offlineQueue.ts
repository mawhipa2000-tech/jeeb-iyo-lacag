const QUEUE_KEY = 'jeeb-offline-queue';

export interface OfflineEntry {
  id: string;
  table: 'expenses' | 'income';
  data: Record<string, unknown>;
  createdAt: number;
}

export function getOfflineQueue(): OfflineEntry[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function addToOfflineQueue(entry: Omit<OfflineEntry, 'id' | 'createdAt'>) {
  const queue = getOfflineQueue();
  queue.push({
    ...entry,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function clearOfflineQueue() {
  localStorage.removeItem(QUEUE_KEY);
}

export function removeFromQueue(id: string) {
  const queue = getOfflineQueue().filter((e) => e.id !== id);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}
