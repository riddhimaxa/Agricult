import { RealtimeSession } from "@openai/agents/realtime";
import { coordinatorAgent } from "../agents/coordinator-agent";
import { SessionState } from "../types/session";

export class SessionManager {
  private static instance: SessionManager;
  private session: RealtimeSession | null = null;
  private state: SessionState = {
    isConnected: false,
    isConnecting: false,
    status: "Ready to connect",
    handoffs: [],
    toolActivities: [],
  };

  private constructor() {}

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  public getSession(): RealtimeSession | null {
    return this.session;
  }

  public getState(): SessionState {
    return { ...this.state };
  }

  public async connect(apiKey: string): Promise<void> {
    if (this.state.isConnected || this.state.isConnecting) {
      return;
    }

    try {
      this.updateState({ isConnecting: true, status: "Connecting to voice agent..." });
      
      this.session = new RealtimeSession(coordinatorAgent, {
        model: "gpt-4o-mini-realtime-preview-2024-12-17",
      });

      // Set up event listeners with proper typing
      (this.session as any).on("output_audio", () => {
        console.log("Audio output received");
      });

      (this.session as any).on("text", (event: { text: string }) => {
        console.log("Text output:", event.text);
      });

      (this.session as any).on("handoff", (event: { agent?: { name: string } }) => {
        console.log("Handoff to:", event.agent?.name);
        this.updateState({
          handoffs: [...this.state.handoffs, event.agent?.name || "Unknown"]
        });
      });

      await this.session.connect({ apiKey });
      this.updateState({
        isConnected: true,
        isConnecting: false,
        status: "Connected and ready"
      });

    } catch (error) {
      console.error("Connection error:", error);
      this.updateState({
        isConnected: false,
        isConnecting: false,
        status: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error instanceof Error ? error.message : "Unknown error"
      });
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.session) {
      try {
        this.updateState({ status: "Disconnecting..." });
        await this.session.close();
      } catch (error) {
        console.error("Disconnection error:", error);
      } finally {
        this.session = null;
        this.updateState({
          isConnected: false,
          isConnecting: false,
          status: "Disconnected",
          handoffs: [],
          toolActivities: [],
        });
      }
    }
  }

  private updateState(updates: Partial<SessionState>): void {
    this.state = { ...this.state, ...updates };
  }

  public reset(): void {
    this.session = null;
    this.state = {
      isConnected: false,
      isConnecting: false,
      status: "Ready to connect",
      handoffs: [],
      toolActivities: [],
    };
  }
}
