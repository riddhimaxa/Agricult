'use client';

import React, { useState } from 'react';
import { useAuth } from './AuthProvider';

interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToSignUp?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess, onSwitchToSignUp }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signIn, loading, error } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signIn(email, password);
      onSuccess?.();
    } catch (err) {
      // Error is handled by the auth hook
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-white mb-2">
            Email
          </label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-accent/30 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-background-light/50 text-white placeholder-text-muted"
            placeholder="Enter your email"
            required
          />
        </div>
        
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-white mb-2">
            Password
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 border border-accent/30 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-background-light/50 text-white placeholder-text-muted"
            placeholder="Enter your password"
            required
          />
        </div>

        {error && (
          <div className="text-secondary text-sm bg-secondary/10 p-4 rounded-lg border border-secondary/20">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary hover:bg-primary-light text-white font-medium py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background-dark"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        {onSwitchToSignUp && (
          <div className="text-center pt-4">
            <button
              type="button"
              onClick={onSwitchToSignUp}
              className="text-white hover:text-primary text-sm transition-colors"
            >
              Don't have an account? Sign up
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
