// src/lib/backend/index.js — uses Firebase when it's configured, demo mode otherwise.
import { createFirebaseBackend } from "./firebase";
import { createLocalBackend } from "./local";

const env = import.meta.env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  // On the live (https) site, sign-in runs through our own address — proxied to Firebase
  // by vercel.json / public/_redirects — so Google sign-in keeps working in browsers that
  // block third-party storage. Firebase needs https for that, so local http testing uses
  // the normal firebaseapp.com address (with the Google pop-up).
  authDomain:
    window.location.protocol === "https:" && env.VITE_FIREBASE_SAME_SITE_AUTH !== "false"
      ? window.location.host
      : env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const backend =
  firebaseConfig.apiKey && firebaseConfig.projectId
    ? createFirebaseBackend(firebaseConfig, { googleClientId: env.VITE_GOOGLE_CLIENT_ID })
    : createLocalBackend();

export const isDemo = backend.mode === "local";
