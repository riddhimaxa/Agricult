'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../components/AuthProvider';
import { useRouter } from 'next/navigation';
import { useFarmSetupStatus } from '../../lib/useFarmSetupStatus';
import { completeFarmSetup } from '../../lib/farm-weather-integration-service';

export default function FarmSetupPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const { isComplete, isLoading: setupStatusLoading } = useFarmSetupStatus();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Farm location form data
  const [farmData, setFarmData] = useState({
    state: '',
    district: '',
    village: '',
    landArea: '',
    landAreaUnit: 'acres'
  });

  // No soil data needed - only API data will be stored

  useEffect(() => {
    if (!loading && !setupStatusLoading) {
      if (!isAuthenticated) {
        router.push('/auth');
      } else if (isComplete) {
        // Redirect to dashboard if farm setup is already complete
        router.push('/dashboard');
      }
    }
  }, [isAuthenticated, loading, setupStatusLoading, isComplete, router]);

  const handleFarmDataChange = (field: string, value: string) => {
    setFarmData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // No soil data handling needed

  const validateFarmData = () => {
    if (!farmData.state || !farmData.district || !farmData.landArea) {
      setError('Please fill in all required farm details');
      return false;
    }
    if (isNaN(Number(farmData.landArea)) || Number(farmData.landArea) <= 0) {
      setError('Please enter a valid land area');
      return false;
    }
    return true;
  };

  // No soil data validation needed

  const handleNextStep = () => {
    setError(null);
    if (currentStep === 1 && !validateFarmData()) {
      return;
    }
    // Only farm data validation needed
    setCurrentStep(prev => prev + 1);
  };

  const handlePreviousStep = () => {
    setCurrentStep(prev => prev - 1);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!user?.uid) return;

    setIsSubmitting(true);
    setError(null);

    try {
      // Use the client-side farm setup function directly
      const farmSetupData = {
        state: farmData.state,
        district: farmData.district,
        village: farmData.village,
        landArea: parseFloat(farmData.landArea),
        landAreaUnit: farmData.landAreaUnit
      };

      const result = await completeFarmSetup(user.uid, farmSetupData);

      console.log('Farm setup completed successfully:', result);

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Error completing farm setup:', err);
      setError(err.message || 'Failed to complete farm setup. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || setupStatusLoading) {
    return (
      <div className="min-h-screen bg-gradient-dark flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-text-muted">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || isComplete) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gradient-dark p-4 md:p-12">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary mb-2">🌾 Farm Setup</h1>
          <p className="text-text-muted">
            Let's get to know your farm better
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-text-muted">Step {currentStep} of 2</span>
            <span className="text-sm text-text-muted">{Math.round((currentStep / 2) * 100)}% Complete</span>
          </div>
          <div className="w-full bg-background-light rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / 2) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="card p-6 animate-fade-in">
          {/* Step 1: Farm Location */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-primary mb-2">📍 Farm Location</h2>
                <p className="text-text-muted">Tell us about your farm's location and size</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    value={farmData.state}
                    onChange={(e) => handleFarmDataChange('state', e.target.value)}
                    className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
                    placeholder="e.g., Maharashtra"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    District *
                  </label>
                  <input
                    type="text"
                    value={farmData.district}
                    onChange={(e) => handleFarmDataChange('district', e.target.value)}
                    className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
                    placeholder="e.g., Pune"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-1">
                    Village (Optional)
                  </label>
                  <input
                    type="text"
                    value={farmData.village}
                    onChange={(e) => handleFarmDataChange('village', e.target.value)}
                    className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
                    placeholder="e.g., Wakad"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium text-primary mb-1">
                      Land Area *
                    </label>
                    <input
                      type="number"
                      value={farmData.landArea}
                      onChange={(e) => handleFarmDataChange('landArea', e.target.value)}
                      className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
                      placeholder="1.5"
                      step="0.1"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary mb-1">
                      Land Area Unit
                    </label>
                    <select
                      value={farmData.landAreaUnit}
                      onChange={(e) => handleFarmDataChange('landAreaUnit', e.target.value)}
                      className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
                    >
                      <option value="acres">Acres</option>
                      <option value="hectares">Hectares</option>
                      <option value="sq_meters">Square Meters</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Review & Submit */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-primary mb-2">📋 Review Your Information</h2>
                <p className="text-text-muted">Please review your farm details before submitting</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-primary">📍 Farm Location</h3>
                  <div className="space-y-2 text-sm text-text">
                    <div><span className="font-medium">State:</span> {farmData.state}</div>
                    <div><span className="font-medium">District:</span> {farmData.district}</div>
                    {farmData.village && <div><span className="font-medium">Village:</span> {farmData.village}</div>}
                    <div><span className="font-medium">Land Area:</span> {farmData.landArea} {farmData.landAreaUnit}</div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-primary">🌤️ Weather & Air Quality</h3>
                  <div className="space-y-2 text-sm text-text">
                    <div><span className="font-medium">Status:</span> Will be fetched automatically from APIs</div>
                    <div><span className="font-medium">Location:</span> Based on your farm coordinates</div>
                    <div><span className="font-medium">Updates:</span> Real-time data on every login</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="text-secondary text-sm bg-secondary/10 p-3 rounded-md border border-secondary/20">
              {error}
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-6">
            <button
              type="button"
              onClick={handlePreviousStep}
              disabled={currentStep === 1}
              className="px-4 py-2 border border-accent rounded-md hover:bg-accent/10 focus-ring disabled:opacity-50 disabled:cursor-not-allowed text-text transition-colors"
            >
              Previous
            </button>

            {currentStep < 2 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="btn-primary px-6 py-2 rounded-md focus-ring"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="btn-primary px-6 py-2 rounded-md focus-ring disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : 'Complete Setup'}
              </button>
            )}
          </div>

          {/* Farm setup is mandatory */}
          <div className="text-center pt-4">
            <p className="text-text-muted text-sm">
              Farm setup is required to provide accurate weather and air quality data for your location
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
