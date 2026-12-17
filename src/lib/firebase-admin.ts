import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK with default credentials
const apps = getApps();

if (!apps.length) {
  // For local development, use default credentials
  // This will work if you have gcloud CLI configured or are running on Google Cloud
  initializeApp({
    projectId: 'agriculture-631f4',
  });
}

// Get Firestore instance
export const adminDb = getFirestore();

// Helper function to verify user ID (basic validation)
export const verifyUserId = (userId: string): boolean => {
  // Basic validation - ensure it's a valid string and not empty
  // Allow both Firebase UID format and simple test IDs
  return typeof userId === 'string' && userId.length > 0;
};
