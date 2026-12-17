'use client';

import React, { useState, useEffect } from 'react';

// ===== AGRICULTURAL FINANCE LOGGING DASHBOARD =====
// Real-time monitoring of tool calls, API requests, and web research

interface LogEntry {
  timestamp: string;
  type: 'TOOL_CALL' | 'API_REQUEST' | 'WEB_SEARCH' | 'ERROR' | 'SYSTEM';
  category: 'FINANCE' | 'AGRICULTURE' | 'WEATHER' | 'MARKET' | 'DISEASE' | 'GENERAL';
  action: string;
  details: any;
}

interface SessionStats {
  totalLogs: number;
  toolCalls: number;
  apiRequests: number;
  webSearches: number;
  errors: number;
  averageResponseTime: number;
  topCategories: Array<{ category: string; count: number }>;
  topTools: Array<{ tool: string; count: number }>;
}

export default function LoggingDashboard() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    type: '',
    category: '',
    limit: 50
  });

  const fetchLogs = async () => {
    try {
      const params = new URLSearchParams();
      if (filter.type) params.append('type', filter.type);
      if (filter.category) params.append('category', filter.category);
      params.append('limit', filter.limit.toString());

      const response = await fetch(`/api/logging/dashboard?${params}`);
      const data = await response.json();

      if (data.success) {
        setLogs(data.logs);
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportLogs = async () => {
    try {
      const response = await fetch('/api/logging/dashboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'export' })
      });
      
      const data = await response.json();
      if (data.success) {
        const blob = new Blob([data.data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `agri-finance-logs-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
      }
    } catch (error) {
      console.error('Failed to export logs:', error);
    }
  };

  const clearLogs = async () => {
    if (confirm('Are you sure you want to clear all logs?')) {
      try {
        const response = await fetch('/api/logging/dashboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'clear' })
        });
        
        if (response.ok) {
          fetchLogs();
        }
      } catch (error) {
        console.error('Failed to clear logs:', error);
      }
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 5000); // Auto-refresh every 5 seconds
    return () => clearInterval(interval);
  }, [filter]);

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'TOOL_CALL': return 'bg-blue-100 text-blue-800';
      case 'API_REQUEST': return 'bg-green-100 text-green-800';
      case 'WEB_SEARCH': return 'bg-purple-100 text-purple-800';
      case 'ERROR': return 'bg-red-100 text-red-800';
      case 'SYSTEM': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'FINANCE': return 'bg-yellow-100 text-yellow-800';
      case 'AGRICULTURE': return 'bg-green-100 text-green-800';
      case 'WEATHER': return 'bg-blue-100 text-blue-800';
      case 'MARKET': return 'bg-orange-100 text-orange-800';
      case 'DISEASE': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-lg">Loading logging dashboard...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          🔍 Agricultural Finance Logging Dashboard
        </h1>
        <p className="text-gray-600">
          Monitor tool calls, API requests, and web research activities in real-time
        </p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Logs</h3>
            <p className="text-2xl font-bold text-gray-900">{stats.totalLogs}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Tool Calls</h3>
            <p className="text-2xl font-bold text-blue-600">{stats.toolCalls}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Web Searches</h3>
            <p className="text-2xl font-bold text-purple-600">{stats.webSearches}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Avg Response Time</h3>
            <p className="text-2xl font-bold text-green-600">{stats.averageResponseTime}ms</p>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="flex flex-wrap gap-4 items-center">
          <select
            value={filter.type}
            onChange={(e) => setFilter({ ...filter, type: e.target.value })}
            className="border rounded px-3 py-2"
          >
            <option value="">All Types</option>
            <option value="TOOL_CALL">Tool Calls</option>
            <option value="API_REQUEST">API Requests</option>
            <option value="WEB_SEARCH">Web Searches</option>
            <option value="ERROR">Errors</option>
            <option value="SYSTEM">System</option>
          </select>

          <select
            value={filter.category}
            onChange={(e) => setFilter({ ...filter, category: e.target.value })}
            className="border rounded px-3 py-2"
          >
            <option value="">All Categories</option>
            <option value="FINANCE">Finance</option>
            <option value="AGRICULTURE">Agriculture</option>
            <option value="WEATHER">Weather</option>
            <option value="MARKET">Market</option>
            <option value="DISEASE">Disease</option>
            <option value="GENERAL">General</option>
          </select>

          <input
            type="number"
            value={filter.limit}
            onChange={(e) => setFilter({ ...filter, limit: parseInt(e.target.value) || 50 })}
            placeholder="Limit"
            className="border rounded px-3 py-2 w-20"
          />

          <button
            onClick={fetchLogs}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Refresh
          </button>

          <button
            onClick={exportLogs}
            className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
          >
            Export
          </button>

          <button
            onClick={clearLogs}
            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
          >
            Clear Logs
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {logs.map((log, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(log.type)}`}>
                      {log.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCategoryColor(log.category)}`}>
                      {log.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {log.action}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {logs.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No logs found matching the current filters.
        </div>
      )}
    </div>
  );
}
