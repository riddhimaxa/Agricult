import { auth } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

export interface FarmerContext {
  // Basic User Information
  user: User | null;
  
  // Authentication Status
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Timestamps
  lastUpdated: Date | null;
}

export interface FarmerInsights {
  // Basic Insights (no database data)
  welcomeMessage: string;
  currentDate: Date;
  isNewUser: boolean;
}

class FarmerContextManager {
  private context: FarmerContext | null = null;
  private updateCallbacks: ((context: FarmerContext) => void)[] = [];

  // Initialize farmer context
  async initializeFarmerContext(user: User): Promise<FarmerContext> {
    try {
      console.log('Initializing farmer context for user:', user.uid);
      
      // Create simple context without database data
      this.context = {
        user,
        isAuthenticated: true,
        isLoading: false,
        lastUpdated: new Date()
      };

      console.log('Farmer context initialized successfully');
      this.notifyUpdateCallbacks();
      
      return this.context;
    } catch (error) {
      console.error('Error initializing farmer context:', error);
      throw error;
    }
  }

  // Get current farmer context
  getFarmerContext(): FarmerContext | null {
    return this.context;
  }

  // Update context
  async updateContext(updates: Partial<FarmerContext>): Promise<void> {
    if (!this.context) return;

    this.context = { ...this.context, ...updates, lastUpdated: new Date() };
    this.notifyUpdateCallbacks();
  }

  // Generate basic insights
  generateFarmerInsights(): FarmerInsights | null {
    if (!this.context) return null;

    const { user } = this.context;
    const currentDate = new Date();
    const isNewUser = false; // Could be determined by user creation date if needed

    return {
      welcomeMessage: `Welcome back, ${user?.displayName || user?.email?.split('@')[0] || 'Farmer'}!`,
      currentDate,
      isNewUser
    };
  }

  // Subscribe to context updates
  subscribeToUpdates(callback: (context: FarmerContext) => void): () => void {
    this.updateCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.updateCallbacks.indexOf(callback);
      if (index > -1) {
        this.updateCallbacks.splice(index, 1);
      }
    };
  }

  private notifyUpdateCallbacks(): void {
    if (this.context) {
      this.updateCallbacks.forEach(callback => callback(this.context!));
    }
  }

  // Clear context when user logs out
  clearContext(): void {
    this.context = null;
    this.updateCallbacks = [];
  }
}

// Export singleton instance
export const farmerContextManager = new FarmerContextManager();

// Ensure context is initialized for the current Firebase auth user
export const ensureFarmerContextInitialized = async (): Promise<boolean> => {
  if (farmerContextManager.getFarmerContext()) return true;
  
  let currentUser: User | null = auth.currentUser;
  if (!currentUser?.uid) {
    // Wait briefly for auth to initialize
    currentUser = await new Promise<User | null>((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      });
    });
    if (!currentUser?.uid) return false;
  }
  
  try {
    await farmerContextManager.initializeFarmerContext(currentUser!);
    return true;
  } catch (err) {
    console.error('Failed to initialize farmer context:', err);
    return false;
  }
};

// Helper function to get farmer context for agents
export const getFarmerContextForAgents = (): FarmerContext | null => {
  return farmerContextManager.getFarmerContext();
};

// Helper function to get farmer insights for agents
export const getFarmerInsightsForAgents = (): FarmerInsights | null => {
  return farmerContextManager.generateFarmerInsights();
};
