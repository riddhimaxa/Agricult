import { RealtimeSession } from "@openai/agents/realtime";

export interface SessionState {
  isConnected: boolean;
  isConnecting: boolean;
  status: string;
  handoffs: string[];
  error?: string;
  toolActivities: ToolActivity[];
}

export interface SessionContextType {
  session: RealtimeSession | null;
  sessionState: SessionState;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  reset: () => void;
}

export interface ToolActivity {
  id: string;
  name: string;
  status: 'running' | 'success' | 'error';
  startedAt: number;
  endedAt?: number;
  agentName?: string;
}
