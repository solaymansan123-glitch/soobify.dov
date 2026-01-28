
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  query, 
  where, 
  deleteDoc, 
  orderBy 
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

/**
 * Premium Firebase Configuration
 * Linked to soobify-d8b43
 */
const firebaseConfig = {
  apiKey: "AIzaSyCIyd0-5lQuXTC74t7bbxLxQQhEMqotU6I",
  authDomain: "soobify-d8b43.firebaseapp.com",
  databaseURL: "https://soobify-d8b43-default-rtdb.firebaseio.com",
  projectId: "soobify-d8b43",
  storageBucket: "soobify-d8b43.firebasestorage.app",
  messagingSenderId: "845432270675",
  appId: "1:845432270675:web:c5da1d121dac0ae9f8fba6",
  measurementId: "G-2JFKP00EVX"
};

// Initialize Firebase Application Core
const app = initializeApp(firebaseConfig);

// Initialize Neural Cluster Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Standard Auth Methods
export { signInWithPopup, signOut, onAuthStateChanged };

// Strategic Data Persistence Methods (Firestore)
export { collection, doc, setDoc, getDocs, query, where, deleteDoc, orderBy };

// Provider Configuration
googleProvider.setCustomParameters({
  prompt: 'select_account'
});
