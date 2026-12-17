import React from 'react';
import { CropInfo } from '../lib/firebase-database-schema';
import { convertTimestampToDate } from '../lib/crop-data';

interface CropInfoCardProps {
  crop: CropInfo;
  onHarvest?: (cropId: string) => void;
  onDelete?: (cropId: string) => void;
  onUpdate?: (cropId: string, updates: Partial<CropInfo>) => void;
  onMarkDiseased?: (cropId: string) => void;
}

export const CropInfoCard: React.FC<CropInfoCardProps> = ({
  crop,
  onHarvest,
  onDelete,
  onUpdate,
  onMarkDiseased
}) => {
  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Not set';
    const date = convertTimestampToDate(timestamp);
    return date.toLocaleDateString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'growing':
        return 'bg-green-100 text-green-800';
      case 'harvested':
        return 'bg-blue-100 text-blue-800';
      case 'diseased':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getDiseaseSeverityColor = (severity?: number) => {
    if (!severity) return 'bg-gray-100 text-gray-800';
    if (severity <= 2) return 'bg-yellow-100 text-yellow-800';
    if (severity <= 4) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">{crop.cropName}</h3>
          <p className="text-sm text-gray-600 capitalize">{crop.cropType}</p>
        </div>
        <div className="flex gap-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(crop.status)}`}>
            {crop.status}
          </span>
          {crop.diseaseSeverity && (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDiseaseSeverityColor(crop.diseaseSeverity)}`}>
              Severity: {crop.diseaseSeverity}/5
            </span>
          )}
        </div>
      </div>

      {/* Crop Images */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {crop.imageUrls && Object.entries(crop.imageUrls).map(([condition, url]) => (
          <div key={condition} className="relative">
            <img
              src={url}
              alt={`${crop.cropName} in ${condition} weather`}
              className="w-full h-24 object-cover rounded-md"
              onError={(e) => {
                e.currentTarget.src = 'https://via.placeholder.com/150x100?text=No+Image';
              }}
            />
            <span className="absolute bottom-1 left-1 text-xs bg-black bg-opacity-50 text-white px-1 rounded capitalize">
              {condition}
            </span>
          </div>
        ))}
      </div>

      {/* Timing Information */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <h4 className="font-medium text-gray-900 mb-1">Timing</h4>
          <p className="text-sm text-gray-600">Sown: {formatDate(crop.sowingTime)}</p>
          <p className="text-sm text-gray-600">Harvest: {formatDate(crop.harvestingTime)}</p>
        </div>
        <div>
          <h4 className="font-medium text-gray-900 mb-1">Market Info</h4>
          <p className="text-sm text-gray-600">₹{crop.currentMarketPrice} per kg</p>
          <p className="text-sm text-gray-600">{crop.marketLocation}</p>
        </div>
      </div>

      {/* Soil and Water Requirements */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <h4 className="font-medium text-gray-900 mb-1">Soil Requirements</h4>
          <p className="text-sm text-gray-600">Type: {crop.requiredSoilType}</p>
          <p className="text-sm text-gray-600">Moisture: {crop.currentSoilMoisture}%</p>
        </div>
        <div>
          <h4 className="font-medium text-gray-900 mb-1">Water & Irrigation</h4>
          <p className="text-sm text-gray-600">Requirement: {crop.waterRequirement} L/day</p>
          <p className={`text-sm font-medium ${crop.irrigationRequired ? 'text-red-600' : 'text-green-600'}`}>
            Irrigation: {crop.irrigationRequired ? 'Required' : 'Not Required'}
          </p>
        </div>
      </div>

      {/* Disease and Treatment */}
      {crop.diseaseType !== 'none' && (
        <div className="mb-4 p-3 bg-red-50 rounded-md border border-red-200">
          <h4 className="font-medium text-red-900 mb-2">Disease Information</h4>
          <p className="text-sm text-red-800 mb-2">Type: {crop.diseaseType}</p>
          {crop.treatmentSteps && crop.treatmentSteps.length > 0 && (
            <div>
              <p className="text-sm font-medium text-red-900 mb-1">Treatment Steps:</p>
              <ul className="text-sm text-red-800 list-disc list-inside">
                {crop.treatmentSteps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Care Information */}
      <div className="mb-4">
        <h4 className="font-medium text-gray-900 mb-2">Care Information</h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-600">Fertilizer: {crop.fertilizerRequired}</p>
            {crop.lastFertilizerDate && (
              <p className="text-gray-600">Last added: {formatDate(crop.lastFertilizerDate)}</p>
            )}
          </div>
          <div>
            {crop.pesticideRequired && (
              <p className="text-gray-600">Pesticide: {crop.pesticideRequired}</p>
            )}
            {crop.lastIrrigationDate && (
              <p className="text-gray-600">Last irrigation: {formatDate(crop.lastIrrigationDate)}</p>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4 border-t border-gray-200">
        {crop.status === 'growing' && onHarvest && (
          <button
            onClick={() => onHarvest(crop.id)}
            className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-green-700 transition-colors"
          >
            Harvest Crop
          </button>
        )}
        
        {crop.status === 'growing' && onMarkDiseased && (
          <button
            onClick={() => onMarkDiseased(crop.id)}
            className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-700 transition-colors"
          >
            Mark Diseased
          </button>
        )}
        
        {onDelete && (
          <button
            onClick={() => onDelete(crop.id)}
            className="flex-1 bg-gray-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-700 transition-colors"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
};
