import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  serverTimestamp,
  Timestamp,
  collection,
  getDocs,
  query,
  where
} from 'firebase/firestore';
import { db } from './firebase';
import { UserProfile, COLLECTIONS } from './firebase-database-schema';
import { addCreditSimulationRecord, getLatestCreditSummary } from './credit-data';
import { addLoanEligibilityRecord, getLoanEligibilitySummary } from './loan-data';

// ==================== USER PROFILE MANAGEMENT ====================

export const createUserProfile = async (userId: string, profileData: Partial<UserProfile>) => {
  try {
    console.log('Creating user profile for:', userId);
    
    const userProfile: UserProfile = {
      uid: userId,
      email: profileData.email || '',
      firstName: profileData.firstName || '',
      lastName: profileData.lastName || '',
      phoneNumber: profileData.phoneNumber || '',
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(doc(db, COLLECTIONS.USERS, userId), userProfile);
    console.log('User profile created successfully for:', userId);
    
    // Initialize default credit and loan data
    try {
      await initializeDefaultCreditData(userId);
      await initializeDefaultLoanData(userId);
      console.log('Default credit and loan data initialized for:', userId);
    } catch (initError) {
      console.warn('Failed to initialize default credit/loan data:', initError);
      // Don't fail user creation if credit/loan init fails
    }
    
    return userProfile;
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
};

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    console.log('Getting user profile for:', userId);
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, userId));
    const exists = userDoc.exists();
    console.log('User profile exists:', exists);
    return exists ? userDoc.data() as UserProfile : null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
};

export const checkUserProfileExists = async (userId: string): Promise<boolean> => {
  try {
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, userId));
    return userDoc.exists();
  } catch (error) {
    console.error('Error checking if user profile exists:', error);
    return false;
  }
};

export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>) => {
  try {
    console.log('Updating user profile for:', userId);
    await updateDoc(doc(db, COLLECTIONS.USERS, userId), {
      ...updates,
      updatedAt: serverTimestamp()
    });
    console.log('User profile updated successfully for:', userId);
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

export const updateLastLogin = async (userId: string) => {
  try {
    console.log('Updating last login for:', userId);
    await updateDoc(doc(db, COLLECTIONS.USERS, userId), {
      lastLogin: serverTimestamp()
    });
    console.log('Last login updated successfully for:', userId);
  } catch (error) {
    console.error('Error updating last login:', error);
    throw error;
  }
};

// ==================== AUTH-FIRESTORE SYNCHRONIZATION ====================

export const syncUserFromAuth = async (authUser: any) => {
  try {
    console.log('Syncing user from Auth to Firestore:', authUser.uid);
    
    // Check if profile already exists
    const profileExists = await checkUserProfileExists(authUser.uid);
    
    if (!profileExists) {
      // Create new profile from Auth data
      const userProfile: UserProfile = {
        uid: authUser.uid,
        email: authUser.email || '',
        firstName: authUser.displayName?.split(' ')[0] || '',
        lastName: authUser.displayName?.split(' ').slice(1).join(' ') || '',
        phoneNumber: authUser.phoneNumber || '',
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await setDoc(doc(db, COLLECTIONS.USERS, authUser.uid), userProfile);
      console.log('User profile synced from Auth successfully');
      
      // Initialize default credit and loan data for new users
      try {
        await initializeDefaultCreditData(authUser.uid);
        await initializeDefaultLoanData(authUser.uid);
        console.log('Default credit and loan data initialized for new user');
      } catch (initError) {
        console.warn('Failed to initialize default credit/loan data:', initError);
      }
      
      return userProfile;
    } else {
      // Update existing profile with latest Auth data
      await updateDoc(doc(db, COLLECTIONS.USERS, authUser.uid), {
        email: authUser.email || '',
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      console.log('Existing user profile updated with Auth data');
      return await getUserProfile(authUser.uid);
    }
  } catch (error) {
    console.error('Error syncing user from Auth:', error);
    throw error;
  }
};

export const ensureUserProfileExists = async (authUser: any) => {
  try {
    console.log('Ensuring user profile exists for:', authUser.uid);
    
    const profileExists = await checkUserProfileExists(authUser.uid);
    
    if (!profileExists) {
      console.log('Profile does not exist, creating from Auth data...');
      return await syncUserFromAuth(authUser);
    } else {
      console.log('Profile already exists, updating last login...');
      await updateLastLogin(authUser.uid);
      
      // Ensure default credit and loan data exists for existing users
      try {
        await ensureDefaultCreditLoanData(authUser.uid);
        console.log('Default credit and loan data ensured for existing user');
      } catch (initError) {
        console.warn('Failed to ensure default credit/loan data for existing user:', initError);
      }
      
      return await getUserProfile(authUser.uid);
    }
  } catch (error) {
    console.error('Error ensuring user profile exists:', error);
    throw error;
  }
};

export const getUserProfileByEmail = async (email: string): Promise<UserProfile | null> => {
  try {
    console.log('Getting user profile by email:', email);
    
    const usersRef = collection(db, COLLECTIONS.USERS);
    const q = query(usersRef, where('email', '==', email));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const userDoc = querySnapshot.docs[0];
      console.log('User profile found by email');
      return userDoc.data() as UserProfile;
    } else {
      console.log('No user profile found for email');
      return null;
    }
  } catch (error) {
    console.error('Error getting user profile by email:', error);
    throw error;
  }
};

export const getAllUsers = async (): Promise<UserProfile[]> => {
  try {
    console.log('Getting all users from Firestore');
    
    const usersRef = collection(db, COLLECTIONS.USERS);
    const querySnapshot = await getDocs(usersRef);
    
    const users: UserProfile[] = [];
    querySnapshot.forEach(doc => {
      users.push(doc.data() as UserProfile);
    });
    
    console.log(`Found ${users.length} users in Firestore`);
    return users;
  } catch (error) {
    console.error('Error getting all users:', error);
    throw error;
  }
};

// ==================== UTILITY FUNCTIONS ====================

export const convertTimestampToDate = (timestamp: any): Date => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  return new Date(timestamp);
};

export const convertDateToTimestamp = (date: Date): Timestamp => {
  return Timestamp.fromDate(date);
};

// ==================== DEFAULT CREDIT & LOAN DATA INITIALIZATION ====================

export const initializeDefaultCreditData = async (userId: string): Promise<void> => {
  try {
    console.log('Initializing default credit data for user:', userId);
    
    // Create a default credit simulation record
    await addCreditSimulationRecord(userId, {
      inputs: {
        income: 0,
        loanHistoryYears: 0,
        repaymentTimeliness: 0,
        activeLoans: 0,
        landSize: 0,
        diversification: 0,
      },
      score: 300, // Minimum score
      rating: "Very Poor",
      advice: ["📌 Complete your profile to get a personalized credit assessment", "📌 Add your farm details for better scoring"],
    });
    
    console.log('Default credit data initialized successfully');
  } catch (error) {
    console.error('Error initializing default credit data:', error);
    throw error;
  }
};

export const initializeDefaultLoanData = async (userId: string): Promise<void> => {
  try {
    console.log('Initializing default loan data for user:', userId);
    
    // Create a default loan eligibility record
    await addLoanEligibilityRecord(userId, {
      inputs: {
        income: 0,
        hasLandOwnership: false,
        creditScore: 300,
        subsidyEligible: false,
      },
      eligibility: ["❌ Not currently eligible for NABARD, PM-KISAN, or Cooperative loans."],
      suggestions: ["📌 Complete your profile with income and land details", "📌 Improve your credit score through regular financial activities"],
    });
    
    console.log('Default loan data initialized successfully');
  } catch (error) {
    console.error('Error initializing default loan data:', error);
    throw error;
  }
};

// Initialize default data for existing users who don't have it
export const ensureDefaultCreditLoanData = async (userId: string): Promise<void> => {
  try {
    console.log('Ensuring default credit and loan data exists for user:', userId);
    
    // Check if credit summary exists
    const creditSummary = await getLatestCreditSummary(userId);
    if (!creditSummary) {
      console.log('No credit summary found, initializing default credit data...');
      await initializeDefaultCreditData(userId);
    }
    
    // Check if loan summary exists
    const loanSummary = await getLoanEligibilitySummary(userId);
    if (!loanSummary) {
      console.log('No loan summary found, initializing default loan data...');
      await initializeDefaultLoanData(userId);
    }
    
    console.log('Default credit and loan data ensured for user:', userId);
  } catch (error) {
    console.error('Error ensuring default credit and loan data:', error);
    throw error;
  }
};
