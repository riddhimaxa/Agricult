'use client';

import React from 'react';
import { useFarmerContext } from '../lib/useFarmerContext';

// Mounting this component initializes and keeps the farmer context fresh
// for the currently authenticated user across the entire app.
export const FarmerContextBootstrapper: React.FC = () => {
  // Simply invoking the hook kicks off initialization and subscriptions
  useFarmerContext();
  return null;
};

export default FarmerContextBootstrapper;


