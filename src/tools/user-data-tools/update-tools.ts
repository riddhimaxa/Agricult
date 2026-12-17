import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { 
  updateUserProfile as updateProfile 
} from "../../lib/user-database";
import { 
  updateFarmData, 
  getFarmData 
} from "../../lib/farming-data";
import { 
  createCropInfo,
  updateCropInfo,
  harvestCrop,
  markCropAsDiseased,
  deleteCropInfo,
  addFertilizerToCrop,
  updateCropIrrigationStatus,
  updateCropMarketPrice
} from "../../lib/crop-data";
import { 
  addDoc, 
  collection, 
  serverTimestamp 
} from "firebase/firestore";
import { db, auth } from "../../lib/firebase";
import { COLLECTIONS, ImageRecord } from "../../lib/firebase-database-schema";
import { getGlobalCurrentUserId } from "../../lib/useVoiceSession";

// Helper function to get current user ID from context or auth
function getCurrentUserId(context?: any): string | null {
  if (context?.user?.id) return context.user.id;
  if (context?.session?.user?.id) return context.session.user.id;
  if (context?.metadata?.userId) return context.metadata.userId;
  if (context?.metadata?.user) return context.metadata.user;
  if (context?.id) return context.id;
  if (context?.user) return context.user;
  const globalUserId = getGlobalCurrentUserId();
  if (globalUserId) return globalUserId;
  if (auth.currentUser?.uid) return auth.currentUser.uid;
  return null;
}

// ==================== USER PROFILE UPDATE TOOLS ====================

export const updateUserProfileTool = tool({
  name: "updateUserProfile",
  description: "Update the current user's profile information",
  parameters: z.object({
    firstName: z.string().nullable(),
    lastName: z.string().nullable(),
    phoneNumber: z.string().nullable(),
  }),
  execute: async ({ firstName, lastName, phoneNumber }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const updates: any = {};
      if (firstName !== null) updates.firstName = firstName;
      if (lastName !== null) updates.lastName = lastName;
      if (phoneNumber !== null) updates.phoneNumber = phoneNumber;
      
      await updateProfile(userId, updates);
      return `User profile updated successfully.`;
    } catch (error) {
      return `Error updating user profile: ${error}`;
    }
  }
});

// ==================== FARM DATA UPDATE TOOLS ====================

export const updateUserFarmDataTool = tool({
  name: "updateUserFarmDataTool",
  description: "Update the user's farm data including location, land area, soil type, and irrigation type",
  parameters: z.object({
    state: z.string().nullable(),
    district: z.string().nullable(),
    village: z.string().nullable(),
    pincode: z.string().nullable(),
    landArea: z.number().nullable(),
    landAreaUnit: z.string().nullable(),
    address: z.string().nullable(),
    landmark: z.string().nullable(),
    soilType: z.string().nullable(),
    irrigationType: z.string().nullable(),
  }),
  execute: async (updates, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) {
        return "Error: Not authenticated. Please log in to update farm data.";
      }

      console.log(`Updating farm data for user: ${userId}`);

      // Check if any location-related fields are being updated
      if (Object.keys(updates).some(key => ['state', 'district', 'village', 'pincode', 'landArea', 'landAreaUnit', 'address'].includes(key))) {
        const farmUpdates: any = {};
        
        if (updates.state !== null) farmUpdates['location.state'] = updates.state;
        if (updates.district !== null) farmUpdates['location.district'] = updates.district;
        if (updates.village !== null) farmUpdates['location.village'] = updates.village;
        if (updates.pincode !== null) farmUpdates['location.pincode'] = updates.pincode;
        if (updates.landArea !== null) farmUpdates['location.landArea'] = updates.landArea;
        if (updates.landAreaUnit !== null) farmUpdates['location.landAreaUnit'] = updates.landAreaUnit;
        if (updates.address !== null) farmUpdates['location.address'] = updates.address;
        if (updates.landmark !== null) farmUpdates['location.landmark'] = updates.landmark;

        await updateFarmData(userId, farmUpdates);
      }

      // Update other farm fields
      const otherUpdates: any = {};
      if (updates.soilType !== null) otherUpdates.soilType = updates.soilType;
      if (updates.irrigationType !== null) otherUpdates.irrigationType = updates.irrigationType;

      if (Object.keys(otherUpdates).length > 0) {
        await updateFarmData(userId, otherUpdates);
      }

      return `✅ Farm data updated successfully for user: ${userId}`;
    } catch (error) {
      console.error('Error updating farm data:', error);
      return `Error updating farm data: ${error}`;
    }
  }
});

// ==================== WEATHER & SOIL UPDATE TOOLS ====================

// Note: Weather and air quality data updates are handled automatically by the integration service
// based on farm location. Direct updates through tools are not supported in the current schema.

// ==================== CROP MANAGEMENT UPDATE TOOLS ====================

export const createUserCropTool = tool({
  name: "createUserCrop",
  description: "Create a new crop for the user",
  parameters: z.object({
    cropName: z.string().min(1),
    cropType: z.string().nullable(),
    sowingTime: z.string().nullable(), // ISO date string
    harvestingTime: z.string().nullable(), // ISO date string
    currentMarketPrice: z.number().nullable(),
    marketPriceUnit: z.string().nullable(),
    marketLocation: z.string().nullable(),
    requiredSoilType: z.string().nullable(),
    waterRequirement: z.number().nullable(),
    irrigationRequired: z.boolean().nullable(),
    fertilizerRequired: z.string().nullable(),
  }),
  execute: async ({ cropName, cropType, sowingTime, harvestingTime, currentMarketPrice, marketPriceUnit, marketLocation, requiredSoilType, waterRequirement, irrigationRequired, fertilizerRequired }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      
      // Get farm data to determine soil type
      const farm = await getFarmData(userId);
      if (!farm) {
        return "Error: Farm data not found. User must complete farm setup first.";
      }
      
      const soilType = requiredSoilType || farm.soilType;
      if (!soilType) {
        return "Error: Soil type not specified and not available in farm data.";
      }
      
      const cropInfo = {
        cropName,
        cropType: cropType || 'General',
        diseaseType: 'none',
        status: 'growing' as const,
        isActive: true,
        sowingTime: sowingTime ? new Date(sowingTime) : new Date(),
        harvestingTime: harvestingTime ? new Date(harvestingTime) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        currentMarketPrice: currentMarketPrice ?? 0,
        marketPriceUnit: marketPriceUnit || 'per kg',
        marketLocation: marketLocation || 'local',
        requiredSoilType: soilType,
        waterRequirement: waterRequirement ?? 0,
        irrigationRequired: irrigationRequired ?? false,
        fertilizerRequired: fertilizerRequired || 'N/A',
      };
      
      const cropId = await createCropInfo(userId, cropInfo as any);
      return `Crop "${cropName}" created successfully with ID: ${cropId}`;
    } catch (error) {
      return `Error creating crop: ${error}`;
    }
  }
});

export const updateUserCropTool = tool({
  name: "updateUserCrop",
  description: "Update an existing crop's information",
  parameters: z.object({
    cropId: z.string().min(1),
    cropName: z.string().nullable(),
    cropType: z.string().nullable(),
    currentMarketPrice: z.number().nullable(),
    marketPriceUnit: z.string().nullable(),
    marketLocation: z.string().nullable(),
    requiredSoilType: z.string().nullable(),
    waterRequirement: z.number().nullable(),
    irrigationRequired: z.boolean().nullable(),
    fertilizerRequired: z.string().nullable(),
  }),
  execute: async ({ cropId, ...updates }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const filteredUpdates: any = {};
      Object.keys(updates).forEach(key => {
        if (updates[key as keyof typeof updates] !== null) {
          filteredUpdates[key] = updates[key as keyof typeof updates];
        }
      });
      
      await updateCropInfo(cropId, filteredUpdates);
      return `Crop updated successfully for crop ID: ${cropId}`;
    } catch (error) {
      return `Error updating crop: ${error}`;
    }
  }
});

export const harvestUserCropTool = tool({
  name: "harvestUserCrop",
  description: "Mark a crop as harvested",
  parameters: z.object({
    cropId: z.string().min(1),
  }),
  execute: async ({ cropId }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      await harvestCrop(cropId);
      return `Crop harvested successfully for crop ID: ${cropId}`;
    } catch (error) {
      return `Error harvesting crop: ${error}`;
    }
  }
});

export const markCropDiseasedTool = tool({
  name: "markCropDiseased",
  description: "Mark a crop as diseased with treatment information",
  parameters: z.object({
    cropId: z.string().min(1),
    diseaseType: z.string().min(1),
    severity: z.number().min(1).max(5),
    treatmentSteps: z.array(z.string()).min(1),
    pesticideRequired: z.string().nullable(),
  }),
  execute: async ({ cropId, diseaseType, severity, treatmentSteps, pesticideRequired }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      await markCropAsDiseased(cropId, diseaseType, severity, treatmentSteps);
      
      if (pesticideRequired) {
        await updateCropInfo(cropId, { pesticideRequired });
      }
      
      return `Crop marked as diseased successfully for crop ID: ${cropId}. Disease: ${diseaseType}, Severity: ${severity}/5`;
    } catch (error) {
      return `Error marking crop as diseased: ${error}`;
    }
  }
});

export const deleteUserCropTool = tool({
  name: "deleteUserCrop",
  description: "Delete a crop from the user's farm",
  parameters: z.object({
    cropId: z.string().min(1),
  }),
  execute: async ({ cropId }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      await deleteCropInfo(cropId);
      return `Crop deleted successfully for crop ID: ${cropId}`;
    } catch (error) {
      return `Error deleting crop: ${error}`;
    }
  }
});

export const addFertilizerToCropTool = tool({
  name: "addFertilizerToCrop",
  description: "Add fertilizer to a specific crop",
  parameters: z.object({
    cropId: z.string().min(1),
    fertilizerType: z.string().min(1),
  }),
  execute: async ({ cropId, fertilizerType }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      await addFertilizerToCrop(cropId, fertilizerType);
      return `Fertilizer "${fertilizerType}" added successfully to crop ID: ${cropId}`;
    } catch (error) {
      return `Error adding fertilizer: ${error}`;
    }
  }
});

export const updateCropIrrigationTool = tool({
  name: "updateCropIrrigation",
  description: "Update irrigation status for a crop",
  parameters: z.object({
    cropId: z.string().min(1),
    irrigationRequired: z.boolean(),
    currentSoilMoisture: z.number().min(0).max(100),
  }),
  execute: async ({ cropId, irrigationRequired, currentSoilMoisture }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      await updateCropIrrigationStatus(cropId, irrigationRequired, currentSoilMoisture);
      return `Irrigation status updated for crop ID: ${cropId}. Required: ${irrigationRequired}, Soil Moisture: ${currentSoilMoisture}%`;
    } catch (error) {
      return `Error updating irrigation status: ${error}`;
    }
  }
});

export const updateCropMarketPriceTool = tool({
  name: "updateCropMarketPrice",
  description: "Update market price for a crop",
  parameters: z.object({
    cropId: z.string().min(1),
    newPrice: z.number().min(0),
    marketLocation: z.string().min(1),
  }),
  execute: async ({ cropId, newPrice, marketLocation }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      await updateCropMarketPrice(cropId, newPrice, marketLocation);
      return `Market price updated for crop ID: ${cropId}. New price: ₹${newPrice} at ${marketLocation}`;
    } catch (error) {
      return `Error updating market price: ${error}`;
    }
  }
});

// ==================== DASHBOARD IMAGE UPDATE TOOLS ====================

export const updateUserDashboardImageTool = tool({
  name: "updateUserDashboardImage",
  description: "Update the user's dashboard image",
  parameters: z.object({
    type: z.enum(['soil', 'crop']),
    name: z.string().min(1),
    variant: z.enum(['day', 'night', 'sunny', 'cloudy', 'rainy']),
    imageBase64: z.string().nullable(),
  }),
  execute: async ({ type, name, variant, imageBase64 }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const record: ImageRecord = {
        type,
        name,
        variant,
        imageBase64: imageBase64 || '',
        createdAt: serverTimestamp(),
        createdBy: userId,
      } as any;
      
      await addDoc(collection(db, COLLECTIONS.IMAGES), record as any);
      return `Dashboard image updated successfully. Type: ${type}, Name: ${name}, Variant: ${variant}`;
    } catch (error) {
      return `Error updating dashboard image: ${error}`;
    }
  }
});
