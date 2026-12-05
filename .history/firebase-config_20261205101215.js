import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDz7zmX0DDbCJWQsgU0QKthLpuaw6m2N7g",
  authDomain: "fedex-site.firebaseapp.com",
  databaseURL: "https://fedex-site-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "fedex-site",
  storageBucket: "fedex-site.firebasestorage.app",
  messagingSenderId: "446424310716",
  appId: "1:446424310716:web:98c762ee149a3151bf81b9",
  measurementId: "G-ZFTSTD9BHD"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const ADMIN_EMAIL = "courierservicefedexconsultorg@gmail.com";