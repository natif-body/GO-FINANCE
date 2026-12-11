// Firebase — initialisation (Auth + Firestore)
// La configuration vient des variables VITE_FIREBASE_* (voir .env.example).
// Si elles sont absentes, l'app reste en mode local (localStorage uniquement).
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const env = import.meta.env;

// Projet Firebase "GO Finance" (compte bodynatif@gmail.com).
// Ces valeurs ne sont pas secrètes : la sécurité repose sur les règles Firestore.
// Elles peuvent être remplacées par les variables VITE_FIREBASE_* (ex. projet de test).
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyD7khyPmSWEX_n_LQePzxxhMieegss0_vU",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "go-finance-fc9f0.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "go-finance-fc9f0",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "go-finance-fc9f0.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "168899584879",
  appId: env.VITE_FIREBASE_APP_ID || "1:168899584879:web:01f41347842a8cc7097e9a",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps()[0] ?? initializeApp(firebaseConfig);
  auth = getAuth(app);
  auth.languageCode = "fr";
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
} else {
  console.info("[GO Finance] Firebase non configuré — mode local (localStorage).");
}

export const googleProvider = new GoogleAuthProvider();
export { app, auth, db };

/** Traduit les codes d'erreur Firebase Auth en messages lisibles. */
export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email ou mot de passe incorrect.";
    case "auth/invalid-email":
      return "Adresse email invalide.";
    case "auth/email-already-in-use":
      return "Un compte existe déjà avec cet email.";
    case "auth/weak-password":
      return "Mot de passe trop faible (6 caractères minimum).";
    case "auth/too-many-requests":
      return "Trop de tentatives. Réessayez dans quelques minutes.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Connexion Google annulée.";
    case "auth/network-request-failed":
      return "Problème de connexion réseau.";
    case "auth/operation-not-allowed":
      return "Ce mode de connexion n'est pas activé dans la console Firebase.";
    default:
      return "Une erreur est survenue. Veuillez réessayer.";
  }
}
