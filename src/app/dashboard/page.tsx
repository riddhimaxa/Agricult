"use client"

import { useEffect } from 'react';
import { useVoiceSession } from '../../lib/useVoiceSession';
import { VoiceButton, HandoffTracker, ToolActivityCard, CropManagementCard } from '../../components';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { useAuth } from '../../components/AuthProvider';
import { useFarmSetupStatus } from '../../lib/useFarmSetupStatus';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function DashboardPage() {
  const { user } = useAuth();
  const { isComplete: farmSetupComplete, isLoading: farmSetupLoading } = useFarmSetupStatus();
  const { sessionState, connect, disconnect } = useVoiceSession(user?.uid);
  const router = useRouter();

  console.log('Dashboard - Current user:', user?.uid);

  // Redirect to farm setup if not complete
  useEffect(() => {
    if (!farmSetupLoading && !farmSetupComplete) {
      router.push('/farm-setup');
    }
  }, [farmSetupLoading, farmSetupComplete, router]);



  const handleConnect = async () => {
    if (sessionState.isConnected) await disconnect();
    else await connect();
  };

  // Show loading while checking farm setup status
  if (farmSetupLoading) {
    return (
      <ProtectedRoute>
        <div className="h-screen bg-gradient-dark p-0 animate-fade-in overflow-hidden flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-text-muted">Checking farm setup...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  // Don't render dashboard if farm setup is not complete
  if (!farmSetupComplete) {
    return null; // Will redirect to farm setup
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-dark">
        {/* Desktop Layout */}
        <div className="hidden lg:flex h-screen">
          {/* Left Column - Voice Interface & Controls */}
          <div className="w-1/2 flex flex-col justify-center p-8 md:p-12">
            <div className="max-w-md mx-auto w-full">
              {/* Header with accent line */}
              <div className="mb-8">
                <div className="w-16 h-1 bg-primary mb-4"></div>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                  AI Farming Assistant
                </h1>
                <p className="text-text-muted text-lg">
                  Connect to your voice agent for intelligent farming guidance
                </p>
              </div>

              {/* Voice Interface Card */}
              <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-8 border border-accent/20 mb-6 transition-all duration-300 hover:border-orange-400/60 hover:shadow-lg hover:shadow-orange-500/20">
                <div className="flex flex-col items-center gap-4 mb-4">
                  <div className="text-center">
                    <h2 className="text-lg font-semibold text-white mb-1">Realtime Voice</h2>
                    <p className="text-text-muted text-xs">Speech ↔ Speech</p>
                  </div>
                  <VoiceButton 
                    isConnected={sessionState.isConnected}
                    isConnecting={sessionState.isConnecting}
                    onClick={handleConnect}
                  />
                </div>
                <HandoffTracker handoffs={sessionState.handoffs} />
              </div>

              {/* Crop Management Card */}
              <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-8 border border-accent/20 transition-all duration-300 hover:border-yellow-400/60 hover:shadow-lg hover:shadow-yellow-500/20">
                <CropManagementCard />
              </div>
            </div>
          </div>

          {/* Right Column - Soil Night Image */}
          <div className="w-1/2 relative bg-black">
            <Image
              src="/images/soil_night.jpeg"
              alt="Night soil view"
              fill
              className="object-cover"
              priority
            />
            {/* Overlay with farming info */}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <div className="text-center text-white">
                <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20">
                  <h2 className="text-2xl font-bold mb-2">SOIL MONITORING</h2>
                  <div className="flex items-center justify-center mb-4">
                    <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-2xl">🌱</span>
                    </div>
                  </div>
                  <p className="text-lg">Your Personalised Farm Dashboard</p>
                  <p className="text-sm text-text-muted mt-2">AI-Powered Soil Intelligence</p>
                </div>
              </div>
            </div>

            {/* Floating Tool Activity Panel */}
            <div className="absolute top-4 right-4 w-80">
              <ToolActivityCard activities={sessionState.toolActivities} />
            </div>
          </div>
        </div>

        {/* Mobile Layout */}
        <div className="lg:hidden min-h-screen">
          {/* Mobile Header with Background Image */}
          <div className="relative h-64 bg-black">
            <Image
              src="/images/soil_night.jpeg"
              alt="Night soil view"
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <div className="text-center text-white px-4">
                <div className="w-12 h-1 bg-primary mb-3 mx-auto"></div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                  AI Farming Assistant
                </h1>
                <p className="text-text-muted text-sm">
                  Your intelligent farming guidance
                </p>
              </div>
            </div>
          </div>

          {/* Mobile Content */}
          <div className="p-4 space-y-6">
            {/* Voice Interface Card */}
            <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20 transition-all duration-300">
              <div className="flex flex-col items-center gap-4 mb-4">
                <div className="text-center">
                  <h2 className="text-lg font-semibold text-white mb-1">Realtime Voice</h2>
                  <p className="text-text-muted text-xs">Speech ↔ Speech</p>
                </div>
                <VoiceButton 
                  isConnected={sessionState.isConnected}
                  isConnecting={sessionState.isConnecting}
                  onClick={handleConnect}
                />
              </div>
              <HandoffTracker handoffs={sessionState.handoffs} />
            </div>

            {/* Crop Management Card */}
            <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20 transition-all duration-300">
              <CropManagementCard />
            </div>

            {/* Tool Activity Card */}
            <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20">
              <ToolActivityCard activities={sessionState.toolActivities} />
            </div>

            {/* Soil Monitoring Info */}
            <div className="bg-background-light/20 backdrop-blur-sm rounded-lg p-6 border border-accent/20 text-center">
              <h2 className="text-xl font-bold mb-2 text-white">SOIL MONITORING</h2>
              <div className="flex items-center justify-center mb-4">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-xl">🌱</span>
                </div>
              </div>
              <p className="text-base text-white">Your Personalised Farm Dashboard</p>
              <p className="text-sm text-text-muted mt-2">AI-Powered Soil Intelligence</p>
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
    </ProtectedRoute>
  );
}


