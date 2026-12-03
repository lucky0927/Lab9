import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyALDdXtsa3zaDAIHm0t9Vjf5tGl3GHVJ2w",
  authDomain: "campuslostandfound-21122.firebaseapp.com",
  projectId: "campuslostandfound-21122",
  storageBucket: "campuslostandfound-21122.firebasestorage.app",
  messagingSenderId: "318012027911",
  appId: "1:318012027911:web:e20933200af704a32e26a2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);