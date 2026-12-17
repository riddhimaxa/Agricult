// ===== COMPREHENSIVE AGRICULTURAL FINANCE LOGGING SYSTEM =====
// Tracks all tool calls, API requests, and web research activities
// Essential for debugging and demonstrating system capabilities

export interface LogEntry {
  timestamp: string;
  type: 'TOOL_CALL' | 'API_REQUEST' | 'WEB_SEARCH' | 'ERROR' | 'SYSTEM';
  category: 'FINANCE' | 'AGRICULTURE' | 'WEATHER' | 'MARKET' | 'DISEASE' | 'GENERAL';
  action: string;
  details: {
    toolName?: string;
    query?: string;
    parameters?: any;
    response?: any;
    duration?: number;
    success?: boolean;
    error?: string;
    apiEndpoint?: string;
    searchResults?: any;
    confidence?: number;
    sources?: string[];
  };
  userId?: string;
  sessionId?: string;
}

class AgriLogger {
  private logs: LogEntry[] = [];
  private sessionId: string;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.logSystem('Logger initialized', { sessionId: this.sessionId });
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private createLogEntry(
    type: LogEntry['type'],
    category: LogEntry['category'],
    action: string,
    details: LogEntry['details'] = {},
    userId?: string
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      type,
      category,
      action,
      details,
      userId,
      sessionId: this.sessionId
    };
  }

  // ===== TOOL CALL LOGGING =====
  logToolCall(
    toolName: string,
    category: LogEntry['category'],
    parameters: any,
    startTime: number,
    userId?: string
  ): string {
    const logId = `tool_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    
    const entry = this.createLogEntry('TOOL_CALL', category, 'Tool Started', {
      toolName,
      parameters,
      duration: 0
    }, userId);

    this.logs.push(entry);
    
    console.log(`🔧 [${category}] Tool Called: ${toolName}`, {
      parameters,
      logId,
      sessionId: this.sessionId
    });

    return logId;
  }

  logToolResult(
    logId: string,
    toolName: string,
    category: LogEntry['category'],
    response: any,
    startTime: number,
    success: boolean = true,
    error?: string,
    userId?: string
  ): void {
    const duration = Date.now() - startTime;
    
    const entry = this.createLogEntry('TOOL_CALL', category, 'Tool Completed', {
      toolName,
      response: success ? response : undefined,
      duration,
      success,
      error
    }, userId);

    this.logs.push(entry);

    if (success) {
      console.log(`✅ [${category}] Tool Success: ${toolName}`, {
        duration: `${duration}ms`,
        responseSize: JSON.stringify(response).length,
        logId,
        sessionId: this.sessionId
      });
    } else {
      console.error(`❌ [${category}] Tool Failed: ${toolName}`, {
        error,
        duration: `${duration}ms`,
        logId,
        sessionId: this.sessionId
      });
    }
  }

  // ===== API REQUEST LOGGING =====
  logApiRequest(
    apiEndpoint: string,
    category: LogEntry['category'],
    query: string,
    parameters: any = {},
    userId?: string
  ): string {
    const logId = `api_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    
    const entry = this.createLogEntry('API_REQUEST', category, 'API Request Started', {
      apiEndpoint,
      query,
      parameters
    }, userId);

    this.logs.push(entry);
    
    console.log(`🌐 [${category}] API Request: ${apiEndpoint}`, {
      query,
      parameters,
      logId,
      sessionId: this.sessionId
    });

    return logId;
  }

  logApiResponse(
    logId: string,
    apiEndpoint: string,
    category: LogEntry['category'],
    response: any,
    startTime: number,
    success: boolean = true,
    error?: string,
    userId?: string
  ): void {
    const duration = Date.now() - startTime;
    
    const entry = this.createLogEntry('API_REQUEST', category, 'API Response Received', {
      apiEndpoint,
      response: success ? response : undefined,
      duration,
      success,
      error
    }, userId);

    this.logs.push(entry);

    if (success) {
      console.log(`✅ [${category}] API Success: ${apiEndpoint}`, {
        duration: `${duration}ms`,
        responseSize: JSON.stringify(response).length,
        logId,
        sessionId: this.sessionId
      });
    } else {
      console.error(`❌ [${category}] API Failed: ${apiEndpoint}`, {
        error,
        duration: `${duration}ms`,
        logId,
        sessionId: this.sessionId
      });
    }
  }

  // ===== WEB SEARCH LOGGING =====
  logWebSearch(
    query: string,
    category: LogEntry['category'] = 'GENERAL',
    searchContext?: any,
    userId?: string
  ): string {
    const logId = `search_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    
    const entry = this.createLogEntry('WEB_SEARCH', category, 'Web Search Started', {
      query,
      parameters: searchContext
    }, userId);

    this.logs.push(entry);
    
    console.log(`🔍 [${category}] Web Search: "${query}"`, {
      context: searchContext,
      logId,
      sessionId: this.sessionId
    });

    return logId;
  }

  logWebSearchResults(
    logId: string,
    query: string,
    category: LogEntry['category'],
    searchResults: any,
    startTime: number,
    confidence: number = 0.5,
    sources: string[] = [],
    success: boolean = true,
    error?: string,
    userId?: string
  ): void {
    const duration = Date.now() - startTime;
    
    const entry = this.createLogEntry('WEB_SEARCH', category, 'Web Search Completed', {
      query,
      searchResults: success ? searchResults : undefined,
      duration,
      success,
      error,
      confidence,
      sources
    }, userId);

    this.logs.push(entry);

    if (success) {
      console.log(`✅ [${category}] Search Success: "${query}"`, {
        duration: `${duration}ms`,
        confidence: `${Math.round(confidence * 100)}%`,
        sources: sources.length,
        resultsSize: JSON.stringify(searchResults).length,
        logId,
        sessionId: this.sessionId
      });
    } else {
      console.error(`❌ [${category}] Search Failed: "${query}"`, {
        error,
        duration: `${duration}ms`,
        logId,
        sessionId: this.sessionId
      });
    }
  }

  // ===== ERROR LOGGING =====
  logError(
    action: string,
    category: LogEntry['category'],
    error: string | Error,
    details: any = {},
    userId?: string
  ): void {
    const errorMessage = error instanceof Error ? error.message : error;
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    const entry = this.createLogEntry('ERROR', category, action, {
      error: errorMessage,
      ...details,
      stack: errorStack
    }, userId);

    this.logs.push(entry);
    
    console.error(`💥 [${category}] Error in ${action}:`, {
      error: errorMessage,
      details,
      sessionId: this.sessionId,
      stack: errorStack
    });
  }

  // ===== SYSTEM LOGGING =====
  logSystem(
    action: string,
    details: any = {},
    userId?: string
  ): void {
    const entry = this.createLogEntry('SYSTEM', 'GENERAL', action, details, userId);
    this.logs.push(entry);
    
    console.log(`⚙️ [SYSTEM] ${action}:`, {
      ...details,
      sessionId: this.sessionId
    });
  }

  // ===== LOG RETRIEVAL AND ANALYSIS =====
  getLogs(
    type?: LogEntry['type'],
    category?: LogEntry['category'],
    limit: number = 100
  ): LogEntry[] {
    let filteredLogs = this.logs;
    
    if (type) {
      filteredLogs = filteredLogs.filter(log => log.type === type);
    }
    
    if (category) {
      filteredLogs = filteredLogs.filter(log => log.category === category);
    }
    
    return filteredLogs
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  getSessionStats(): {
    totalLogs: number;
    toolCalls: number;
    apiRequests: number;
    webSearches: number;
    errors: number;
    averageResponseTime: number;
    topCategories: Array<{ category: string; count: number }>;
    topTools: Array<{ tool: string; count: number }>;
  } {
    const logs = this.logs;
    const toolCalls = logs.filter(log => log.type === 'TOOL_CALL');
    const apiRequests = logs.filter(log => log.type === 'API_REQUEST');
    const webSearches = logs.filter(log => log.type === 'WEB_SEARCH');
    const errors = logs.filter(log => log.type === 'ERROR');
    
    // Calculate average response time
    const completedActions = logs.filter(log => log.details.duration);
    const averageResponseTime = completedActions.length > 0
      ? completedActions.reduce((sum, log) => sum + (log.details.duration || 0), 0) / completedActions.length
      : 0;
    
    // Top categories
    const categoryCount: Record<string, number> = {};
    logs.forEach(log => {
      categoryCount[log.category] = (categoryCount[log.category] || 0) + 1;
    });
    const topCategories = Object.entries(categoryCount)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
    
    // Top tools
    const toolCount: Record<string, number> = {};
    toolCalls.forEach(log => {
      const toolName = log.details.toolName || 'unknown';
      toolCount[toolName] = (toolCount[toolName] || 0) + 1;
    });
    const topTools = Object.entries(toolCount)
      .map(([tool, count]) => ({ tool, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalLogs: logs.length,
      toolCalls: toolCalls.length,
      apiRequests: apiRequests.length,
      webSearches: webSearches.length,
      errors: errors.length,
      averageResponseTime: Math.round(averageResponseTime),
      topCategories,
      topTools
    };
  }

  // Export logs for analysis
  exportLogs(): string {
    return JSON.stringify({
      sessionId: this.sessionId,
      exportedAt: new Date().toISOString(),
      stats: this.getSessionStats(),
      logs: this.logs
    }, null, 2);
  }

  // Clear logs (for privacy)
  clearLogs(): void {
    const logCount = this.logs.length;
    this.logs = [];
    this.logSystem('Logs cleared', { previousLogCount: logCount });
  }
}

// Singleton logger instance
let logger: AgriLogger | null = null;

export function getLogger(): AgriLogger {
  if (!logger) {
    logger = new AgriLogger();
  }
  return logger;
}

// Convenience functions for common logging patterns
export function logToolExecution<T>(
  toolName: string,
  category: LogEntry['category'],
  parameters: any,
  execution: () => Promise<T>,
  userId?: string
): Promise<T> {
  const logger = getLogger();
  const startTime = Date.now();
  const logId = logger.logToolCall(toolName, category, parameters, startTime, userId);
  
  return execution()
    .then(result => {
      logger.logToolResult(logId, toolName, category, result, startTime, true, undefined, userId);
      return result;
    })
    .catch(error => {
      logger.logToolResult(logId, toolName, category, null, startTime, false, error.message, userId);
      throw error;
    });
}

export function logApiCall<T>(
  apiEndpoint: string,
  category: LogEntry['category'],
  query: string,
  parameters: any,
  execution: () => Promise<T>,
  userId?: string
): Promise<T> {
  const logger = getLogger();
  const startTime = Date.now();
  const logId = logger.logApiRequest(apiEndpoint, category, query, parameters, userId);
  
  return execution()
    .then(result => {
      logger.logApiResponse(logId, apiEndpoint, category, result, startTime, true, undefined, userId);
      return result;
    })
    .catch(error => {
      logger.logApiResponse(logId, apiEndpoint, category, null, startTime, false, error.message, userId);
      throw error;
    });
}
