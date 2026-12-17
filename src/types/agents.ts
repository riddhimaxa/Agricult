import { RealtimeAgent } from "@openai/agents/realtime";

export interface AgentConfig {
  name: string;
  instructions: string;
  tools?: any[];
  handoffs?: RealtimeAgent[];
}

export interface SpecialistAgent extends RealtimeAgent {
  domain: string;
  description: string;
}

export type AgentDomain = 'crop' | 'weather' | 'market' | 'financial' | 'disease' | 'coordinator';

export interface HandoffEvent {
  agent?: RealtimeAgent;
  timestamp: Date;
}
