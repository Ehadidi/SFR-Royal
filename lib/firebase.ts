import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "AIzaSyDUCmCJpDJCh5vB0CGApvthlgJP_8VAwyQ",
  authDomain: "safr-2e05b.firebaseapp.com",
  projectId: "safr-2e05b",
  storageBucket: "safr-2e05b.firebasestorage.app",
  messagingSenderId: "558325081733",
  appId: "1:558325081733:web:e1b71e042bcae83f4dabec",
  measurementId: "G-N01KEQMQS0"
};

const VAPID_KEY = "BFSfGrCRD_d805j75iKbdERj9MW64HDorLzFD1eKgNOwlhN814kRQLe8txKOfY1RMPXabh-4-j2e7LWY9mP5Qwk";

// Initialize Firebase only if it hasn't been initialized already
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let messaging: ReturnType<typeof getMessaging> | null = null;

// Initialize messaging only in browser environment
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      messaging = getMessaging(app);
    }
  });
}

export const getFCMToken = async (): Promise<string> => {
  // Return fallback if not in browser
  if (typeof window === 'undefined') {
    return 'web-device';
  }

  try {
    const supported = await isSupported();
    if (!supported) {
      console.log('FCM not supported in this browser');
      return 'web-device';
    }

    // Initialize messaging if not already done
    if (!messaging) {
      messaging = getMessaging(app);
    }

    // Request notification permission
    const permission = await Notification.requestPermission();
    
    if (permission !== 'granted') {
      console.log('Notification permission denied');
      return 'web-device';
    }

    // Get FCM token
    const token = await getToken(messaging, { vapidKey: VAPID_KEY });
    
    if (token) {
      return token;
    }
    
    return 'web-device';
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return 'web-device';
  }
};

export { app, messaging };
