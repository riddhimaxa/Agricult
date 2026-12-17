import React from 'react';

interface VoiceButtonProps {
  isConnected: boolean;
  isConnecting: boolean;
  onClick: () => void;
  className?: string;
}

export const VoiceButton: React.FC<VoiceButtonProps> = ({ 
  isConnected, 
  isConnecting, 
  onClick, 
  className = '' 
}) => {
  const getButtonText = () => {
    if (isConnecting) return 'Connecting...';
    if (isConnected) return 'Disconnect';
    return 'Connect to Voice Agent';
  };

  const getButtonClass = () => {
    if (isConnecting) {
      return 'btn-primary opacity-90';
    }
    if (isConnected) {
      return 'btn-primary';
    }
    return 'btn-primary';
  };

  return (
    <button 
      onClick={onClick}
      disabled={isConnecting}
      className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 focus-ring ${getButtonClass()} ${className}`}
    >
      {getButtonText()}
    </button>
  );
};
