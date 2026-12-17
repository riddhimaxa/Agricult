// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getPerformance } from "firebase/performance";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD-KZufV7DxIrNmwdrm2w8AqwsrNvkvXo8",
  authDomain: "agriculture-631f4.firebaseapp.com",
  projectId: "agriculture-631f4",
  storageBucket: "agriculture-631f4.firebasestorage.app",
  messagingSenderId: "552257337226",
  appId: "1:552257337226:web:0e612738e6c0cfb83a3a73",
  measurementId: "G-CFMJPBKCPQ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const performance = typeof window !== 'undefined' ? getPerformance(app) : null;

// Verify Firebase initialization
if (typeof window !== 'undefined') {
  console.log('Firebase initialized:', {
    auth: !!auth,
    db: !!db,
    storage: !!storage,
    analytics: !!analytics,
    config: firebaseConfig
  });
  
  // Test auth initialization
  if (auth) {
    console.log('Firebase Auth initialized successfully');
  } else {
    console.error('Firebase Auth failed to initialize');
  }
}

export default app;
