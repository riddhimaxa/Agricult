'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { getUserActiveCrops, harvestCrop, markCropAsDiseased, updateCropInfo, updateCropMarketPrice } from '../lib/crop-data';
import { CropInfo } from '../lib/firebase-database-schema';
import { useCropUpdates } from '../lib/useCropUpdates';

interface CropCardProps {
  crop: CropInfo;
  onUpdateCrop: (cropId: string, updates: Partial<CropInfo>) => void;
}

const CropCard: React.FC<CropCardProps> = ({ crop, onUpdateCrop }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [timeUntilHarvest, setTimeUntilHarvest] = useState<string>('');
  const [nextWatering, setNextWatering] = useState<string>('');

  // Calculate time until harvest
  useEffect(() => {
    if (crop.harvestingTime) {
      const harvestDate = crop.harvestingTime instanceof Date 
        ? crop.harvestingTime 
        : crop.harvestingTime.toDate();
      
      const now = new Date();
      const diffTime = harvestDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > 0) {
        setTimeUntilHarvest(`${diffDays} days`);
      } else if (diffDays === 0) {
        setTimeUntilHarvest('Today!');
      } else {
        setTimeUntilHarvest('Overdue');
      }
    }
  }, [crop.harvestingTime]);

  // Calculate next watering (simplified logic)
  useEffect(() => {
    if (crop.lastIrrigationDate) {
      const lastWatering = crop.lastIrrigationDate instanceof Date 
        ? crop.lastIrrigationDate 
        : crop.lastIrrigationDate.toDate();
      
      const now = new Date();
      const daysSinceWatering = Math.floor((now.getTime() - lastWatering.getTime()) / (1000 * 60 * 60 * 24));
      const daysUntilNextWatering = Math.max(0, 3 - daysSinceWatering); // Assuming 3-day watering cycle
      
      if (daysUntilNextWatering === 0) {
        setNextWatering('Needs watering today');
      } else {
        setNextWatering(`In ${daysUntilNextWatering} days`);
      }
    } else {
      setNextWatering('Not set');
    }
  }, [crop.lastIrrigationDate]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'growing': return 'text-green-600 bg-green-100';
      case 'harvested': return 'text-blue-600 bg-blue-100';
      case 'diseased': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getDiseaseColor = (diseaseType: string) => {
    return diseaseType === 'none' ? 'text-green-600' : 'text-red-600';
  };

  return (
    <div className="bg-background-light/30 backdrop-blur-sm rounded-lg shadow-md border border-accent/30 hover:shadow-lg transition-shadow duration-200">
      {/* Header */}
      <div className="p-4 border-b border-accent/20">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold text-white">{crop.cropName}</h3>
            <p className="text-sm text-text-muted capitalize">{crop.cropType}</p>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(crop.status)}`}>
              {crop.status}
            </span>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-text-muted hover:text-white transition-colors"
            >
              {isExpanded ? '▼' : '▶'}
            </button>
          </div>
        </div>
      </div>

      {/* Basic Info */}
      <div className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-sm text-text-muted">Market Price</p>
            <p className="font-semibold text-green-400">₹{crop.currentMarketPrice} per kg</p>
          </div>
          <div>
            <p className="text-sm text-text-muted">Disease Status</p>
            <p className={`font-semibold ${getDiseaseColor(crop.diseaseType)}`}>
              {crop.diseaseType === 'none' ? 'Healthy' : crop.diseaseType}
            </p>
          </div>
          <div>
            <p className="text-sm text-text-muted">Harvesting</p>
            <p className="font-semibold text-blue-400">{timeUntilHarvest}</p>
          </div>
          <div>
            <p className="text-sm text-text-muted">Next Watering</p>
            <p className="font-semibold text-purple-400">{nextWatering}</p>
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="border-t border-accent/20 pt-4 space-y-4">
            {/* Soil and Water Requirements */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-text-muted">Required Soil</p>
                <p className="font-medium text-white">{crop.requiredSoilType}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">Water Requirement</p>
                <p className="font-medium text-white">{crop.waterRequirement} L/day</p>
              </div>
            </div>

            {/* Irrigation Status */}
            <div>
              <p className="text-sm text-text-muted">Irrigation Required</p>
              <p className={`font-medium ${crop.irrigationRequired ? 'text-red-400' : 'text-green-400'}`}>
                {crop.irrigationRequired ? 'Yes' : 'No'}
              </p>
            </div>

            {/* Fertilizer Information */}
            <div>
              <p className="text-sm text-text-muted">Fertilizer Required</p>
              <p className="font-medium text-white">{crop.fertilizerRequired}</p>
            </div>

            {/* Market Information */}
            <div>
              <p className="text-sm text-text-muted">Market Location</p>
              <p className="font-medium text-white">{crop.marketLocation}</p>
            </div>

            {/* Timestamps */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-text-muted">Sowing Date</p>
                <p className="font-medium text-white">
                  {crop.sowingTime instanceof Date 
                    ? crop.sowingTime.toLocaleDateString()
                    : crop.sowingTime.toDate().toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-text-muted">Expected Harvest</p>
                <p className="font-medium text-white">
                  {crop.harvestingTime instanceof Date 
                    ? crop.harvestingTime.toLocaleDateString()
                    : crop.harvestingTime.toDate().toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Disease Details */}
            {crop.diseaseType !== 'none' && (
              <div className="bg-red-900/20 border border-red-500/30 p-3 rounded-lg">
                <p className="text-sm font-medium text-red-300">Disease Information</p>
                <p className="text-sm text-red-200">Type: {crop.diseaseType}</p>
                {crop.diseaseSeverity && (
                  <p className="text-sm text-red-200">Severity: {crop.diseaseSeverity}/5</p>
                )}
                {crop.treatmentSteps && crop.treatmentSteps.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-red-300 mt-2">Treatment Steps:</p>
                    <ul className="text-sm text-red-200 list-disc list-inside">
                      {crop.treatmentSteps.map((step, index) => (
                        <li key={index}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex space-x-2 pt-2">
              <button 
                onClick={async () => {
                  try {
                    await updateCropMarketPrice(
                      crop.id,
                      (Number(crop.currentMarketPrice) || 0) + 10,
                      crop.marketLocation || 'local'
                    );
                  } catch (err) {
                    console.error('Error updating market price:', err);
                  }
                }}
                className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors"
              >
                Update Price
              </button>
              <button 
                onClick={async () => {
                  try {
                    await harvestCrop(crop.id);
                    console.log('Crop harvested successfully');
                  } catch (err) {
                    console.error('Error harvesting crop:', err);
                  }
                }}
                className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition-colors"
              >
                Mark Harvested
              </button>
              {crop.diseaseType === 'none' && (
                <button 
                  onClick={async () => {
                    try {
                      await markCropAsDiseased(crop.id, 'Unknown Disease', 3, ['Apply fungicide', 'Remove affected parts']);
                      console.log('Crop marked as diseased');
                    } catch (err) {
                      console.error('Error marking crop as diseased:', err);
                    }
                  }}
                  className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors"
                >
                  Report Disease
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const CropManagementCard: React.FC = () => {
  const { user } = useAuth();
  const { crops, loading, error } = useCropUpdates();

  const handleCropUpdate = async (cropId: string, updates: Partial<CropInfo>) => {
    try {
      await updateCropInfo(cropId, updates);
      // Real-time listener will reflect changes automatically
    } catch (err) {
      console.error('Error updating crop:', err);
    }
  };

  if (loading) {
    return (
      <div className="bg-background-light/30 backdrop-blur-sm rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-accent/30 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-20 bg-accent/30 rounded"></div>
            <div className="h-20 bg-accent/30 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-background-light/30 backdrop-blur-sm rounded-lg shadow-md p-6">
        <div className="text-center text-red-400">
          <p>{error}</p>
          <button 
            onClick={() => {}} // No retry logic needed with useCropUpdates
            className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (crops.length === 0) {
    return (
      <div className="bg-background-light/30 backdrop-blur-sm rounded-lg shadow-md p-6">
        <div className="text-center text-text-muted">
          <div className="text-4xl mb-2">🌾</div>
          <h3 className="text-lg font-semibold mb-2 text-white">No Crops Growing</h3>
          <p className="text-sm">Add your first crop in your farm by talking to agent</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background-light/30 backdrop-blur-sm rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Your Crops</h2>
          <p className="text-sm text-text-muted">{crops.length} crop{crops.length !== 1 ? 's' : ''} growing</p>
        </div>
        <button 
          onClick={() => {}} // No refresh logic needed with useCropUpdates
          className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors"
        >
          Refresh
        </button>
      </div>

      <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2">
        {crops.map((crop) => (
          <CropCard 
            key={crop.id} 
            crop={crop} 
            onUpdateCrop={handleCropUpdate}
          />
        ))}
      </div>
    </div>
  );
};

export default CropManagementCard;
