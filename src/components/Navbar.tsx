"use client"

import Link from 'next/link';
import React, { useState } from 'react';
import { useAuth } from './AuthProvider';
import { SignOutButton } from './SignOutButton';
import { usePathname } from 'next/navigation';
import { FarmSetupButton } from './FarmSetupButton';
import { useUserProfile } from '../lib/useUserProfile';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { firstName, loading: profileLoading } = useUserProfile();
  const pathname = usePathname();
  const isAuthPage = pathname === '/auth';
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <nav className="w-full border-b border-accent/20 bg-background-light/70 backdrop-blur supports-[backdrop-filter]:bg-background-light/40">
      <div className="max-w-6xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-block w-8 h-8 rounded-md" style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)' }} />
            <span className="text-lg font-semibold text-primary">AgriCult</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6 text-sm">
            {isAuthenticated ? (
              <>
                <Link href="/dashboard" className="text-text hover:text-primary transition-colors font-medium">Dashboard</Link>
                <Link href="/disease" className="text-text hover:text-primary transition-colors">Disease</Link>
                <Link href="/agents" className="text-text hover:text-primary transition-colors">Agents</Link>
                <Link href="/profile" className="text-text hover:text-primary transition-colors">Profile</Link>
                <Link href="/help" className="text-text hover:text-primary transition-colors">Help</Link>
                <div className="flex items-center gap-3 ml-4">
                  <span className="text-text-muted text-xs hidden lg:block">
                    Welcome, {!profileLoading && firstName ? firstName : user?.email?.split('@')[0] || 'Farmer'}
                  </span>
                  <SignOutButton className="text-text hover:text-primary transition-colors">
                    Sign Out
                  </SignOutButton>
                </div>
              </>
            ) : (
              <>
                {!isAuthPage && (
                  <>
                    <Link href="/" className="text-text hover:text-primary transition-colors">Home</Link>
                    <Link href="/help" className="text-text hover:text-primary transition-colors">Help</Link>
                  </>
                )}
                <Link href="/auth" className="text-primary hover:text-primary-light font-medium transition-colors">
                  Sign In
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden flex flex-col gap-1 p-2"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle mobile menu"
          >
            <span className={`w-5 h-0.5 bg-text transition-all ${isMobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''}`}></span>
            <span className={`w-5 h-0.5 bg-text transition-all ${isMobileMenuOpen ? 'opacity-0' : ''}`}></span>
            <span className={`w-5 h-0.5 bg-text transition-all ${isMobileMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}`}></span>
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-accent/20">
            <div className="flex flex-col gap-3 pt-4">
              {isAuthenticated ? (
                <>
                  <Link href="/dashboard" className="text-text hover:text-primary transition-colors font-medium py-2" onClick={() => setIsMobileMenuOpen(false)}>Dashboard</Link>
                  <Link href="/disease" className="text-text hover:text-primary transition-colors py-2" onClick={() => setIsMobileMenuOpen(false)}>Disease</Link>
                  <Link href="/agents" className="text-text hover:text-primary transition-colors py-2" onClick={() => setIsMobileMenuOpen(false)}>Agents</Link>
                  <Link href="/profile" className="text-text hover:text-primary transition-colors py-2" onClick={() => setIsMobileMenuOpen(false)}>Profile</Link>
                  <Link href="/help" className="text-text hover:text-primary transition-colors py-2" onClick={() => setIsMobileMenuOpen(false)}>Help</Link>
                  <div className="border-t border-accent/20 pt-3 mt-2">
                    <span className="text-text-muted text-xs block mb-3">
                      Welcome, {!profileLoading && firstName ? firstName : user?.email?.split('@')[0] || 'Farmer'}
                    </span>
                    <SignOutButton className="text-text hover:text-primary transition-colors py-2">
                      Sign Out
                    </SignOutButton>
                  </div>
                </>
              ) : (
                <>
                  {!isAuthPage && (
                    <>
                      <Link href="/" className="text-text hover:text-primary transition-colors py-2" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
                      <Link href="/help" className="text-text hover:text-primary transition-colors py-2" onClick={() => setIsMobileMenuOpen(false)}>Help</Link>
                    </>
                  )}
                  <Link href="/auth" className="text-primary hover:text-primary-light font-medium transition-colors py-2" onClick={() => setIsMobileMenuOpen(false)}>
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};


