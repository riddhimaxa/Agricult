export type ToolEventStatus = 'start' | 'success' | 'error';

export interface ToolEvent {
  id: string;
  name: string;
  params?: unknown;
  status: ToolEventStatus;
  startedAt: number;
  endedAt?: number;
  agentName?: string;
  errorMessage?: string;
}

type ToolEventListener = (event: ToolEvent) => void;

const listeners = new Set<ToolEventListener>();

export function subscribeToToolEvents(listener: ToolEventListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitToolEvent(event: ToolEvent): void {
  // Create a shallow copy of listeners to avoid mutation issues during iteration
  const current = Array.from(listeners);
  for (const listener of current) {
    try {
      listener(event);
    } catch {
      // Ignore listener errors to avoid breaking the emitter chain
    }
  }
}

export function generateToolEventId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}


