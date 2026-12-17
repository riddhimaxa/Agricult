'use client';

import Link from 'next/link';
import { useAuth } from '../components/AuthProvider';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFarmSetupStatus } from '../lib/useFarmSetupStatus';

export default function Home() {
  const { user, isAuthenticated, loading } = useAuth();
  const { isComplete: farmSetupComplete, isLoading: farmSetupLoading } = useFarmSetupStatus();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/auth');
    }
  }, [isAuthenticated, loading, router]);

  useEffect(() => {
    if (!loading && isAuthenticated && !farmSetupLoading && !farmSetupComplete) {
      router.push('/farm-setup');
    }
  }, [isAuthenticated, loading, farmSetupLoading, farmSetupComplete, router]);

  if (loading || farmSetupLoading) {
    return (
      <div className="min-h-screen bg-gradient-dark p-4 md:p-12 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-text-muted">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect to auth
  }

  if (!farmSetupComplete) {
    return null; // Will redirect to farm setup
  }

  return (
    <div className="min-h-screen bg-gradient-dark p-4 md:p-12">
      <div className="max-w-5xl mx-auto">
        <header className="text-center mb-10 animate-slide-up">
          <h1 className="text-3xl md:text-5xl font-bold text-primary mb-3 tracking-tight">🌾 AgriCult</h1>
          <p className="text-text-muted text-sm md:text-base">Advanced AI agricultural advisor</p>
          <p className="text-secondary text-sm mt-2">Welcome back, {user?.displayName || user?.email?.split('@')[0] || 'Farmer'}!</p>
        </header>

        <div className="grid md:grid-cols-2 gap-6 mb-8 animate-fade-in">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-primary mb-3">🎤 Try the App</h3>
            <p className="text-text-muted text-sm mb-4">Start with the light dashboard designed just for interactions.</p>
            <Link href="/dashboard" className="btn-primary inline-block px-4 py-2 rounded-md focus-ring">Open Dashboard</Link>
          </div>
          
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-primary mb-3">🧭 Explore</h3>
            <ul className="space-y-2 text-text text-sm">
              <li>• <Link className="underline hover:no-underline text-accent hover:text-accent-light transition-colors" href="/disease">Disease identification</Link></li>
              <li>• <Link className="underline hover:no-underline text-accent hover:text-accent-light transition-colors" href="/agents">Specialist agents</Link></li>
              <li>• <Link className="underline hover:no-underline text-accent hover:text-accent-light transition-colors" href="/help">Help & usage guide</Link></li>
            </ul>
          </div>
        </div>

        <footer className="text-center text-text-dark text-sm mt-8">
          <p>AgriCult - Empowering farmers with expert knowledge</p>
        </footer>
      </div>
    </div>
  );
}