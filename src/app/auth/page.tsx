'use client';

import React, { useState } from 'react';
import { LoginForm } from '../../components/LoginForm';
import { SignUpForm } from '../../components/SignUpForm';
import { useAuth } from '../../components/AuthProvider';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Image from 'next/image';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated && !loading) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-dark flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-text-muted">Loading...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return null; // Will redirect to dashboard
  }

  return (
    <div className="min-h-screen bg-gradient-dark">
      {/* Desktop Layout */}
      <div className="hidden lg:flex h-screen">
        {/* Left Column - Form */}
        <div className="w-1/2 flex flex-col justify-center p-8 md:p-12">
          <div className="max-w-md mx-auto w-full">
            {/* Header with accent line */}
            <div className="mb-8">
              <div className="w-16 h-1 bg-primary mb-4"></div>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                Connect to Voice Agent
              </h1>
              <p className="text-text-muted text-lg">
                {isLogin ? 'Welcome back to AgriCult!' : 'Join our AI-powered farming community'}
              </p>
            </div>

            {/* Form Card */}
            <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-8 border border-accent/20">
              {isLogin ? (
                <LoginForm
                  onSuccess={() => router.push('/dashboard')}
                  onSwitchToSignUp={() => setIsLogin(false)}
                />
              ) : (
                <SignUpForm
                  onSuccess={() => router.push('/farm-setup')}
                  onSwitchToLogin={() => setIsLogin(true)}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Wheat Image */}
        <div className="w-1/2 relative bg-black">
          <Image
            src="/images/wheat.jpg"
            alt="Wheat field"
            fill
            className="object-cover"
            priority
          />
          {/* Overlay with crop cycle info */}
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <div className="text-center text-white">
              <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20">
                <h2 className="text-2xl font-bold mb-2">CROP CYCLE</h2>
                <div className="flex items-center justify-center mb-4">
                  <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center">
                    <span className="text-2xl">🌾</span>
                  </div>
                </div>
                <p className="text-lg">Wheat Cultivation</p>
                <p className="text-sm text-text-muted mt-2">AI-Powered Agricultural Intelligence</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden min-h-screen">
        {/* Mobile Header with Background Image */}
        <div className="relative h-48 bg-black">
          <Image
            src="/images/wheat.jpg"
            alt="Wheat field"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <div className="text-center text-white px-4">
              <div className="w-12 h-1 bg-primary mb-3 mx-auto"></div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                Connect to Voice Agent
              </h1>
              <p className="text-text-muted text-sm">
                {isLogin ? 'Welcome back to AgriCult!' : 'Join our AI-powered farming community'}
              </p>
            </div>
          </div>
        </div>

        {/* Mobile Form */}
        <div className="p-4">
          <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20">
            {isLogin ? (
              <LoginForm
                onSuccess={() => router.push('/dashboard')}
                onSwitchToSignUp={() => setIsLogin(false)}
              />
            ) : (
              <SignUpForm
                onSuccess={() => router.push('/farm-setup')}
                onSwitchToLogin={() => setIsLogin(true)}
              />
            )}
          </div>

          {/* Mobile Crop Info */}
          <div className="mt-6 bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20 text-center">
            <h2 className="text-xl font-bold mb-2 text-white">CROP CYCLE</h2>
            <div className="flex items-center justify-center mb-4">
              <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                <span className="text-xl">🌾</span>
              </div>
            </div>
            <p className="text-base text-white">Wheat Cultivation</p>
            <p className="text-sm text-text-muted mt-2">AI-Powered Agricultural Intelligence</p>
          </div>
        </div>
      </div>

      {/* AI Logo - Responsive positioning */}
      <div className="fixed bottom-4 right-4 z-10">
        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary rounded-full flex items-center justify-center">
          <span className="text-white font-bold text-xs sm:text-sm">ai</span>
        </div>
      </div>
    </div>
  );
}
