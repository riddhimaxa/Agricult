import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User,
  fetchSignInMethodsForEmail
} from 'firebase/auth';
import { auth, analytics } from './firebase';
import { logEvent } from 'firebase/analytics';
import { 
  createUserProfile, 
  updateLastLogin, 
  checkUserProfileExists,
  ensureUserProfileExists,
  syncUserFromAuth
} from './user-database';
import {
  ensureWeatherSoilRecordExists,
  ensureFarmDataExists,
  getFarmData
} from './farming-data';
import { maintainDashboardForUser } from './dashboard-maintainer';
import { updateWeatherOnLogin } from './farm-weather-integration-service';

// Function to update market prices for user's crops on login
const updateMarketPricesOnLogin = async (userId: string) => {
  try {
    console.log(`Updating market prices for user: ${userId}`);
    
    // Call the server-side API route for market price updates
    const response = await fetch('/api/websearch/market-price', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        updateDatabase: true
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.warn('Market price update failed:', errorData.error);
      return;
    }

    const data = await response.json();
    
    if (data.message === 'No active crops found') {
      console.log('No active crops found for market price update');
      return;
    }

    console.log(`Market prices updated for ${data.summary.pricesUpdated} crops`);
  } catch (error) {
    console.error('Error updating market prices:', error);
    // Don't throw error to avoid breaking the login process
  }
};

// Authentication utilities
export const signInUser = async (email: string, password: string) => {
  try {
    console.log('Attempting to sign in user:', email);
    
    // Check if auth is properly initialized
    if (!auth) {
      throw new Error('Firebase Auth is not initialized');
    }
    
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    console.log('User signed in successfully:', user.uid);
    
    // Ensure user profile exists in Firestore and sync data
    try {
      await ensureUserProfileExists(user);
      console.log('User profile synchronized with Firestore');
    } catch (profileErr) {
      console.warn('Could not sync user profile:', profileErr);
      // Don't fail the sign-in if profile sync fails
    }
    
    // Only update weather data if farm setup is complete
    try {
      const farmData = await getFarmData(user.uid);
      if (farmData && farmData.location && farmData.location.state && farmData.location.district) {
        // Farm setup is complete, update weather data
        await updateWeatherOnLogin(user.uid);
        console.log('Weather data updated on login for user');
        
        // Maintain dashboard assets
        await maintainDashboardForUser(user.uid);
        console.log('Dashboard maintained for user');
        
        // Update market prices for user's crops
        try {
          await updateMarketPricesOnLogin(user.uid);
          console.log('Market prices updated on login for user');
        } catch (marketErr) {
          console.warn('Could not update market prices:', marketErr);
        }
      } else {
        console.log('Farm setup not complete - skipping weather update and dashboard maintenance');
      }
    } catch (weatherErr) {
      console.warn('Could not update weather data or maintain dashboard:', weatherErr);
    }
    
    if (analytics) {
      logEvent(analytics, 'login', { method: 'email' });
    }
    return user;
  } catch (error: any) {
    console.error('Error signing in:', error);
    
    // Provide more specific error messages
    if (error.code === 'auth/user-not-found') {
      throw new Error('No account found with this email address.');
    } else if (error.code === 'auth/wrong-password') {
      throw new Error('Incorrect password. Please try again.');
    } else if (error.code === 'auth/invalid-email') {
      throw new Error('Please enter a valid email address.');
    } else if (error.code === 'auth/too-many-requests') {
      throw new Error('Too many failed attempts. Please try again later.');
    } else if (error.code === 'auth/user-disabled') {
      throw new Error('This account has been disabled.');
    }
    
    throw new Error('Failed to sign in. Please check your credentials and try again.');
  }
};

export const checkEmailExists = async (email: string): Promise<boolean> => {
  try {
    const methods = await fetchSignInMethodsForEmail(auth, email);
    return methods.length > 0;
  } catch (error) {
    console.error('Error checking email existence:', error);
    return false;
  }
};

export const signUpUser = async (email: string, password: string, userData: any) => {
  try {
    console.log('Attempting to sign up user:', email);
    
    // Check if auth is properly initialized
    if (!auth) {
      throw new Error('Firebase Auth is not initialized');
    }

    // Check if email already exists in Firebase Auth
    const emailExists = await checkEmailExists(email);
    if (emailExists) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
    
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    console.log('User created in Firebase Auth:', user.uid);
    
    // Create user profile in Firestore with enhanced data
    try {
      const profileExists = await checkUserProfileExists(user.uid);
      if (!profileExists) {
        await createUserProfile(user.uid, {
          ...userData,
          email: user.email
        });
        console.log('User profile created in Firestore');
      } else {
        console.log('User profile already exists in Firestore');
        // Update with latest data
        await syncUserFromAuth(user);
      }
    } catch (profileErr) {
      console.error('Error creating user profile:', profileErr);
      throw new Error('Account created but profile setup failed. Please try signing in.');
    }
    
    // Note: Farm data and weather data will be created during farm setup
    // No default data is created here - user must complete farm setup first
    
    if (analytics) {
      logEvent(analytics, 'sign_up', { method: 'email' });
    }
    
    console.log('Sign up completed successfully - user needs to complete farm setup');
    return user;
  } catch (error: any) {
    console.error('Error signing up:', error);
    
    // If it's our custom error, throw it as is
    if (error.message.includes('already exists') || error.message.includes('profile setup failed')) {
      throw error;
    }
    
    // Provide more specific error messages for Firebase Auth errors
    if (error.code === 'auth/email-already-in-use') {
      throw new Error('An account with this email already exists. Please sign in instead.');
    } else if (error.code === 'auth/weak-password') {
      throw new Error('Password is too weak. Please choose a stronger password (at least 6 characters).');
    } else if (error.code === 'auth/invalid-email') {
      throw new Error('Please enter a valid email address.');
    } else if (error.code === 'auth/operation-not-allowed') {
      throw new Error('Email/password accounts are not enabled. Please contact support.');
    }
    
    throw new Error('Failed to create account. Please try again.');
  }
};

export const signOutUser = async () => {
  try {
    console.log('Attempting to sign out user');
    
    // Check if auth is properly initialized
    if (!auth) {
      throw new Error('Firebase Auth is not initialized');
    }
    
    await signOut(auth);
    console.log('User signed out successfully');
    
    if (analytics) {
      logEvent(analytics, 'logout');
    }
  } catch (error) {
    console.error('Error signing out:', error);
    throw new Error('Failed to sign out. Please try again.');
  }
};

// Analytics utilities
export const trackEvent = (eventName: string, parameters?: any) => {
  if (analytics) {
    logEvent(analytics, eventName, parameters);
  }
};

export const trackPageView = (pageName: string) => {
  if (analytics) {
    logEvent(analytics, 'page_view', { page_name: pageName });
  }
};

// Auth state listener
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
