import { tool as baseTool } from "@openai/agents/realtime";
import { emitToolEvent, generateToolEventId } from "./tool-events";

type AnyExecute = (params: any, context?: any) => Promise<any> | any;

interface ToolOptions {
  name: string;
  description?: string;
  parameters?: any;
  strict?: boolean;
  execute: AnyExecute;
}

export function trackedTool(options: ToolOptions) {
  const wrappedExecute: AnyExecute = async (params: any, context?: any) => {
    const eventId = generateToolEventId();
    const startedAt = Date.now();
    const agentName = context?.agent?.name || context?.agentName;

    emitToolEvent({
      id: eventId,
      name: options.name,
      params,
      status: 'start',
      startedAt,
      agentName,
    });

    try {
      const result = await options.execute(params, context);
      emitToolEvent({
        id: eventId,
        name: options.name,
        status: 'success',
        startedAt,
        endedAt: Date.now(),
        agentName,
      });
      return result;
    } catch (error: any) {
      emitToolEvent({
        id: eventId,
        name: options.name,
        status: 'error',
        startedAt,
        endedAt: Date.now(),
        agentName,
        errorMessage: error?.message || String(error),
      });
      throw error;
    }
  };

  return baseTool({
    ...options,
    execute: wrappedExecute,
  } as any);
}


