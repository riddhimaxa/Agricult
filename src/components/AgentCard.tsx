import React from 'react';

interface AgentCardProps {
  title: string;
  description: string;
  color: string;
  className?: string;
}

export const AgentCard: React.FC<AgentCardProps> = ({ 
  title, 
  description, 
  color,
  className = '' 
}) => {
  const colorClasses = {
    green: 'bg-background-card text-text border-accent/30',
    blue: 'bg-background-card text-text border-accent/30',
    purple: 'bg-background-card text-text border-accent/30',
    yellow: 'bg-background-card text-text border-accent/30',
    red: 'bg-background-card text-text border-accent/30',
    indigo: 'bg-background-card text-text border-accent/30',
  };

  return (
    <div className={`p-4 rounded-lg border ${colorClasses[color as keyof typeof colorClasses] || colorClasses.green} ${className} transition-transform duration-200 hover:-translate-y-0.5`}>
      <h4 className="font-medium text-primary mb-1">{title}</h4>
      <p className="text-sm text-text-muted">{description}</p>
    </div>
  );
};
