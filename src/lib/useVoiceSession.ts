"use client";

import { useState, useRef, useEffect } from 'react';
import { RealtimeSession } from "@openai/agents/realtime";
import { coordinatorAgent } from '../agents';
import { ensureFarmerContextInitialized } from './farmer-context';
import { SessionState, ToolActivity } from '../types/session';
import { subscribeToToolEvents } from './tool-events';
// Token fetched via API route to avoid server-only import in client

// Global fallback for user ID (temporary solution)
let globalCurrentUserId: string | null = null;

// Export function to get global user ID
export const getGlobalCurrentUserId = () => globalCurrentUserId;

export const useVoiceSession = (currentUserId?: string) => {
  const session = useRef<RealtimeSession | null>(null);
  const [sessionState, setSessionState] = useState<SessionState>({
    isConnected: false,
    isConnecting: false,
    status: "Ready to connect",
    handoffs: [],
    toolActivities: [],
  });

  // Update global user ID when it changes
  useEffect(() => {
    globalCurrentUserId = currentUserId || null;
  }, [currentUserId]);

  // Clean up on component unmount
  useEffect(() => {
    // Subscribe to tool events for realtime UI updates
    const unsubscribeToolEvents = subscribeToToolEvents(ev => {
      setSessionState(prev => {
        const existingIndex = prev.toolActivities.findIndex(a => a.id === ev.id);
        let updatedActivities: ToolActivity[] = prev.toolActivities.slice();
        if (ev.status === 'start') {
          const newActivity: ToolActivity = {
            id: ev.id,
            name: ev.name,
            status: 'running',
            startedAt: ev.startedAt || Date.now(),
            agentName: ev.agentName,
          };
          updatedActivities = [newActivity, ...updatedActivities].slice(0, 20);
        } else if (existingIndex >= 0) {
          const existing = updatedActivities[existingIndex];
          updatedActivities[existingIndex] = {
            ...existing,
            status: ev.status === 'success' ? 'success' : 'error',
            endedAt: ev.endedAt ?? Date.now(),
          };
        } else {
          // Late completion event without a start; add it anyway
          updatedActivities = [
            {
              id: ev.id,
              name: ev.name,
              status: ev.status === 'success' ? 'success' : 'error' as 'success' | 'error',
              startedAt: ev.startedAt || Date.now(),
              endedAt: ev.endedAt ?? Date.now(),
              agentName: ev.agentName,
            },
            ...updatedActivities,
          ].slice(0, 20);
        }
        return { ...prev, toolActivities: updatedActivities };
      });
    });

    return () => {
      unsubscribeToolEvents();
      if (session.current) {
        session.current.close();
      }
    };
  }, []);

  const connect = async () => {
    try {
      if (sessionState.isConnected || sessionState.isConnecting) {
        return;
      }

      if (!currentUserId) {
        console.error('No current user ID provided to voice session');
        setSessionState({
          isConnected: false,
          isConnecting: false,
          status: "Error: User not authenticated",
          handoffs: [],
          toolActivities: [],
          error: "User not authenticated"
        });
        return;
      }

      console.log('Connecting voice session with user ID:', currentUserId);

      setSessionState(prev => ({ ...prev, isConnecting: true, status: "Getting session token..." }));
      
      const tokenResp = await fetch('/api/session-token');
      if (!tokenResp.ok) {
        const errorData = await tokenResp.json().catch(() => ({}));
        throw new Error(`Failed to get session token: ${errorData.error || tokenResp.statusText}`);
      }
      const { token } = await tokenResp.json();
      
      setSessionState(prev => ({ ...prev, status: "Loading your farm data..." }));
      await ensureFarmerContextInitialized();
      setSessionState(prev => ({ ...prev, status: "Connecting to voice agent..." }));
      
      // Create a session with user context
      try {
        console.log('Creating RealtimeSession with coordinator agent...');
        session.current = new RealtimeSession(coordinatorAgent, {
          model: "gpt-4o-mini-realtime-preview-2024-12-17",
          // Note: Voice configuration is handled by OpenAI's default voice for realtime sessions
        });
        console.log('RealtimeSession created successfully');
      } catch (sessionError) {
        console.error('Error creating RealtimeSession:', sessionError);
        throw new Error(`Failed to create voice session: ${sessionError instanceof Error ? sessionError.message : 'Unknown error'}`);
      }

      // Set up event listeners with proper typing
      (session.current as any).on("output_audio", () => {
        console.log("Audio output received");
      });

      (session.current as any).on("text", (event: { text: string }) => {
        console.log("Text output:", event.text);
      });

      (session.current as any).on("handoff", (event: { agent?: { name: string } }) => {
        console.log("Handoff to:", event.agent?.name);
        setSessionState(prev => ({
          ...prev,
          handoffs: [...prev.handoffs, event.agent?.name || "Unknown"]
        }));
      });

      await session.current.connect({
        apiKey: token
      });

      setSessionState({
        isConnected: true,
        isConnecting: false,
        status: "Connected and ready",
        handoffs: [],
        toolActivities: [],
      });

    } catch (error) {
      console.error("Connection error:", error);
      setSessionState({
        isConnected: false,
        isConnecting: false,
        status: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        handoffs: [],
        toolActivities: [],
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  };

  const disconnect = async () => {
    if (session.current) {
      try {
        setSessionState(prev => ({ ...prev, status: "Disconnecting..." }));
        await session.current.close();
      } catch (error) {
        console.error("Disconnection error:", error);
      } finally {
        session.current = null;
        setSessionState({
          isConnected: false,
          isConnecting: false,
          status: "Disconnected",
          handoffs: [],
          toolActivities: [],
        });
      }
    }
  };

  const reset = () => {
    setSessionState({
      isConnected: false,
      isConnecting: false,
      status: "Ready to connect",
      handoffs: [],
      toolActivities: [],
    });
  };

  return {
    session: session.current,
    sessionState,
    connect,
    disconnect,
    reset
  };
};
