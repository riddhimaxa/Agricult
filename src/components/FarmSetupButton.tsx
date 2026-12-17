'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useFarmSetupStatus } from '../lib/useFarmSetupStatus';

export const FarmSetupButton: React.FC = () => {
  const pathname = usePathname();
  const { isComplete, isLoading, missingFields } = useFarmSetupStatus();
  const [isHighlighted, setIsHighlighted] = useState(false);

  // Highlight animation effect
  useEffect(() => {
    // Don't set up the interval if setup is complete or user is on farm setup page
    if (isComplete || pathname === '/farm-setup' || isLoading) {
      return;
    }

    const interval = setInterval(() => {
      setIsHighlighted(prev => !prev);
    }, 1500); // Toggle every 1.5 seconds

    return () => clearInterval(interval);
  }, [isComplete, pathname, isLoading]);

  // Don't show if setup is complete or user is on farm setup page
  if (isComplete || pathname === '/farm-setup' || isLoading) {
    return null;
  }

  return (
    <Link 
      href="/farm-setup" 
      className={`
        px-3 py-2 rounded-md transition-all duration-300 font-medium
        text-text hover:text-primary bg-accent/10 hover:bg-accent/20
        ${isHighlighted ? 'border-2 border-red-500' : 'border border-accent/30'}
      `}
      title={`Complete farm setup: Missing ${missingFields.join(', ')}`}
    >
      <span className="flex items-center gap-2">
        Farm Setup
      </span>
    </Link>
  );
};
