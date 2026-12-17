"use client";

import React from 'react';
import { ToolActivity } from '../types/session';

interface ToolActivityCardProps {
  activities: ToolActivity[];
  className?: string;
}

const statusStyles: Record<ToolActivity['status'], string> = {
  running: 'border-yellow-400 text-yellow-700',
  success: 'border-green-500 text-green-600',
  error: 'border-red-500 text-red-600',
};

export const ToolActivityCard: React.FC<ToolActivityCardProps> = ({ activities, className = '' }) => {
  const hasItems = activities && activities.length > 0;

  return (
    <div className={`bg-background-light/20 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-accent/20 ${className}`}>
      <h3 className="font-medium text-white mb-3 text-sm">🛠️ Active Tools</h3>
      {!hasItems ? (
        <div className="text-xs text-text-muted bg-background-light/10 border border-accent/20 rounded-md p-2">
          No active tools. Start a session to see tools in action.
        </div>
      ) : (
        <div className="flex flex-col gap-2 max-h-40 overflow-auto">
          {activities.map(activity => (
            <div
              key={activity.id}
              className={`flex items-center justify-between rounded-md px-2 py-1.5 bg-background-light/10 border ${statusStyles[activity.status]}`}
            >
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-white">{activity.name}</span>
                {activity.agentName ? (
                  <span className="text-xs text-text-muted">Agent: {activity.agentName}</span>
                ) : null}
              </div>
              <div className="text-xs text-text-muted">
                {activity.status === 'running' ? '⏳' : activity.status === 'success' ? '✅' : '❌'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


