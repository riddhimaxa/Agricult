import React from 'react';

interface HandoffTrackerProps {
  handoffs: string[];
  className?: string;
}

export const HandoffTracker: React.FC<HandoffTrackerProps> = ({ handoffs, className = '' }) => {
  if (handoffs.length === 0) return null;

  return (
    <div className={`mt-4 p-4 card ${className}`}>
      <h3 className="font-medium text-primary mb-2">Consulted Specialists:</h3>
      <div className="flex flex-wrap gap-2">
        {handoffs.map((handoff, index) => (
          <span key={index} className="px-3 py-1 bg-secondary text-white rounded-full text-sm border border-primary/20">
            {handoff}
          </span>
        ))}
      </div>
    </div>
  );
};
