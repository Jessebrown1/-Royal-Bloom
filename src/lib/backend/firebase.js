// src/lib/backend/firebase.js — real backend: Firebase Auth + Cloud Firestore.
// Who can read/write what is enforced by firestore.rules (see SETUP.md).
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  updateProfile as fbUpdateProfile,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
  onSnapshot,
} from "firebase/firestore";
import { seedProducts } from "../../data/products";
import { gisReady, googleAccessToken, loadGis, startGoogleRedirect } from "../googleIdentity";

const friendly = (e) => {
  const code = e?.code || "";
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code))
    return "That email and password don't match an account.";
  if (code.includes("email-already-in-use")) return "An account with this email already exists. Try logging in.";
  if (code.includes("weak-password")) return "Use at least 8 characters for your password.";
  if (code.includes("invalid-email")) return "That email address doesn't look right.";
  if (code.includes("too-many-requests")) return "Too many attempts. Please wait a few minutes and try again.";
  if (code === "gis/popup_failed_to_open")
    return "Your browser blocked the Google window. Allow pop-ups for this site and try again.";
  if (code.includes("popup-closed-by-user") || code.includes("cancelled-popup-request") || code === "gis/popup_closed" || code === "gis/access_denied")
    return "Google sign-in was closed before it finished.";
  if (code.includes("unauthorized-domain"))
    return "This website address isn't allowed to sign in yet (Firebase → Authentication → Settings → Authorized domains).";
  if (code.includes("operation-not-allowed")) return "This sign-in method isn't switched on yet.";
  if (code.includes("permission-denied")) return "You don't have permission to do that.";
  if (code.includes("network-request-failed") || code.includes("unavailable"))
    return "Can't reach the server. Check your connection and try again.";
  return e?.message || "Something went wrong. Please try again.";
};

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export const createFirebaseBackend = (config, { googleClientId } = {}) => {
  const app = initializeApp(config);
  // No pop-up/redirect helper up front: Google's helper scripts load only when
  // someone actually uses "Continue with Google" (keeps every page fast).
  const auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
  });
  const resolver = browserPopupRedirectResolver;
  const db = getFirestore(app);

  // Finish a Google sign-in that came back from a full-page redirect (used on
  // phones that block pop-ups), and remember any error so the login page can show it.
  // Only done when we really are coming back from Google (flag set just before leaving),
  // so normal page loads never wait on Google's helper scripts — and we never wait
  // more than 8 s, in case an ad blocker stops those scripts from loading.
  const REDIRECT_FLAG = "rb_google_redirect";
  let redirectError = "";
  let pending = false;
  try {
    pending = sessionStorage.getItem(REDIRECT_FLAG) === "1";
    sessionStorage.removeItem(REDIRECT_FLAG);
  } catch {
    pending = false;
  }
  const redirectDone = pending
    ? Promise.race([
        getRedirectResult(auth, resolver),
        new Promise((_, reject) =>
          setTimeout(() => reject(Object.assign(new Error("Google sign-in took too long to finish. Please try again."), { code: "timeout" })), 8000)
        ),
      ]).catch((e) => {
        console.error("Google sign-in (redirect) failed:", e?.code, e);
        redirectError = `${friendly(e)}${e?.code ? ` (${e.code})` : ""}`;
      })
    : Promise.resolve();

  const wrap = (fn) => async (...args) => {
    try {
      return await fn(...args);
    } catch (e) {
      throw new Error(friendly(e));
    }
  };

  const toUser = (u) => (u ? { id: u.uid, email: u.email, displayName: u.displayName || "" } : null);

  // Every signed-in person gets a profile document; new ones start as "customer".
  // Two parts of the app may try to create it at the same moment, so a failed
  // create simply re-reads the document the other one made.
  const ensureProfile = async (fbUser) => {
    const ref = doc(db, "profiles", fbUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data();
    const data = {
      email: (fbUser.email || "").slice(0, 200),
      name: (fbUser.displayName || "").slice(0, 80),
      phone: "",
      role: "customer",
      createdAt: Date.now(),
    };
    try {
      await setDoc(ref, data);
      return data;
    } catch (e) {
      const again = await getDoc(ref);
      if (again.exists()) return again.data();
      throw e;
    }
  };

  const toProduct = (d) => ({ ...d.data(), id: Number(d.id) });

  return {
    mode: "firebase",

    // ----- catalog -----
    // ----- live updates (admin dashboard + customers' own orders) -----
    watchProducts({ admin } = {}, cb, onError) {
      const q = admin ? collection(db, "products") : query(collection(db, "products"), where("active", "==", true));
      return onSnapshot(q, (snap) => cb(snap.docs.map(toProduct).sort((a, b) => a.id - b.id)), (e) => onError?.(e));
    },
    watchOrders({ uid, admin } = {}, cb, onError) {
      if (!uid) return () => {};
      const q = admin ? collection(db, "orders") : query(collection(db, "orders"), where("userId", "==", uid));
      return onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data()).sort((a, b) => b.createdAt - a.createdAt)), (e) => onError?.(e));
    },
    watchRequests({ uid, admin } = {}, cb, onError) {
      if (!uid) return () => {};
      const q = admin ? collection(db, "requests") : query(collection(db, "requests"), where("userId", "==", uid));
      return onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data()).sort((a, b) => b.createdAt - a.createdAt)), (e) => onError?.(e));
    },
    // Dashboard look (theme, notifications) follows the admin across devices.
    saveAdminPrefs: wrap(async (uid, prefs) => {
      await updateDoc(doc(db, "profiles", uid), { adminPrefs: prefs });
    }),

    listProducts: wrap(async ({ admin } = {}) => {
      const q = admin
        ? collection(db, "products")
        : query(collection(db, "products"), where("active", "==", true));
      const snap = await getDocs(q);
      return snap.docs.map(toProduct).sort((a, b) => a.id - b.id);
    }),
    saveProduct: wrap(async (p) => {
      let id = p.id;
      const isNew = !id;
      if (isNew) {
        const snap = await getDocs(collection(db, "products"));
        id = Math.max(0, ...snap.docs.map((d) => Number(d.id) || 0)) + 1;
      }
      const data = clean({ ...p, id });
      if (isNew) {
        data.createdAt = Date.now();
        if (data.active === undefined) data.active = true;
      }
      const ref = doc(db, "products", String(id));
      await setDoc(ref, data, { merge: true });
      return toProduct(await getDoc(ref));
    }),
    deleteProduct: wrap(async (id) => {
      await deleteDoc(doc(db, "products", String(id)));
    }),
    importCatalog: wrap(async () => {
      const batch = writeBatch(db);
      seedProducts.forEach((p) => batch.set(doc(db, "products", String(p.id)), clean(p)));
      await batch.commit();
      return seedProducts;
    }),

    // ----- orders -----
    listOrders: wrap(async ({ uid, admin } = {}) => {
      if (!uid) return [];
      const q = admin
        ? collection(db, "orders")
        : query(collection(db, "orders"), where("userId", "==", uid));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data()).sort((a, b) => b.createdAt - a.createdAt);
    }),
    createOrder: wrap(async (o) => {
      await setDoc(doc(db, "orders", o.id), {
        id: o.id,
        userId: o.userId || null,
        status: "pending",
        customer: clean({
          name: o.customer.name,
          phone: o.customer.phone,
          method: o.customer.method,
          area: o.customer.area,
          address: o.customer.address,
          note: o.customer.note,
        }),
        items: o.items,
        subtotal: o.subtotal,
        createdAt: o.createdAt || Date.now(),
      });
    }),
    updateOrder: wrap(async (id, patch) => {
      await updateDoc(doc(db, "orders", id), { status: patch.status });
    }),
    deleteOrder: wrap(async (id) => {
      await deleteDoc(doc(db, "orders", id));
    }),

    // ----- custom requests -----
    listRequests: wrap(async ({ uid, admin } = {}) => {
      if (!uid) return [];
      const q = admin
        ? collection(db, "requests")
        : query(collection(db, "requests"), where("userId", "==", uid));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data()).sort((a, b) => b.createdAt - a.createdAt);
    }),
    createRequest: wrap(async (r) => {
      await setDoc(doc(db, "requests", r.id), {
        id: r.id,
        userId: r.userId || null,
        status: "new",
        type: r.type,
        occasion: r.occasion || "",
        size: r.size || "",
        colours: r.colours || [],
        quantity: r.quantity,
        budget: r.budget || "",
        neededBy: r.neededBy || "",
        details: r.details,
        photos: r.photos || [],
        contact: clean({ name: r.contact.name, phone: r.contact.phone, email: r.contact.email || "" }),
        createdAt: r.createdAt || Date.now(),
      });
    }),
    updateRequest: wrap(async (id, patch) => {
      await updateDoc(doc(db, "requests", id), clean({ status: patch.status, adminNote: patch.adminNote }));
    }),
    deleteRequest: wrap(async (id) => {
      await deleteDoc(doc(db, "requests", id));
    }),

    // ----- settings -----
    getSettings: wrap(async () => {
      const snap = await getDoc(doc(db, "settings", "store"));
      return snap.exists() ? snap.data() : {};
    }),
    saveSettings: wrap(async (s) => {
      await setDoc(
        doc(db, "settings", "store"),
        { whatsapp: s.whatsapp || "", announcement: s.announcement || "", deliveryNote: s.deliveryNote || "" },
        { merge: true }
      );
    }),

    // ----- auth -----
    // Resolves (once) with the error from a Google sign-in redirect, if any.
    async takeAuthError() {
      await redirectDone;
      const e = redirectError;
      redirectError = "";
      return e;
    },
    async getUser() {
      await redirectDone;
      await auth.authStateReady();
      return toUser(auth.currentUser);
    },
    onAuthChange(cb) {
      return onAuthStateChanged(auth, (u) => cb(toUser(u)));
    },
    getProfile: wrap(async (user) => {
      const fbUser = auth.currentUser;
      const data = fbUser && fbUser.uid === user.id ? await ensureProfile(fbUser) : {};
      return {
        id: user.id,
        email: data.email || user.email,
        name: data.name || user.displayName || "",
        phone: data.phone || "",
        role: data.role || "customer",
        adminPrefs: data.adminPrefs || null,
      };
    }),
    signUp: wrap(async ({ name, email, phone, password }) => {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await fbUpdateProfile(cred.user, { displayName: name });
      await ensureProfile(cred.user);
      await updateDoc(doc(db, "profiles", cred.user.uid), {
        name: (name || "").slice(0, 80),
        phone: (phone || "").slice(0, 30),
      });
      return { needsConfirm: false };
    }),
    signIn: wrap(async ({ email, password }) => {
      await signInWithEmailAndPassword(auth, email, password);
    }),
    // Start loading Google's sign-in script early (when a Google button appears),
    // so the click can open Google's window straight away.
    prepareGoogle() {
      if (googleClientId) loadGis().catch(() => {});
    },
    signInWithGoogleToken: wrap(async (token) => {
      await signInWithCredential(auth, GoogleAuthProvider.credential(null, token));
    }),
    signInWithGoogle: wrap(async (next) => {
      if (googleClientId) {
        // Google's script didn't load (e.g. blocked): go to Google in this tab instead.
        if (!gisReady()) {
          startGoogleRedirect(googleClientId, next);
          return new Promise(() => {});
        }
        // Preferred: Google's own pop-up → access token → Firebase credential.
        let token;
        try {
          token = await googleAccessToken(googleClientId);
        } catch (e) {
          // Pop-up blocked by the browser or an extension: same, but in this tab.
          if (e?.code === "gis/popup_failed_to_open") {
            startGoogleRedirect(googleClientId, next);
            return new Promise(() => {});
          }
          throw e;
        }
        await signInWithCredential(auth, GoogleAuthProvider.credential(null, token));
        return;
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      // On the live site sign-in runs through our own address, so a full-page
      // redirect is the most reliable option (pop-ups can lose touch with the
      // page in some browsers and installed apps). Local http testing uses the pop-up.
      if (config.authDomain === window.location.host) {
        try {
          sessionStorage.setItem(REDIRECT_FLAG, "1");
        } catch {
          /* private mode: the result is still picked up by the auth state listener */
        }
        await signInWithRedirect(auth, provider, resolver);
        return;
      }
      try {
        await signInWithPopup(auth, provider, resolver);
      } catch (e) {
        // Some phones block pop-ups — fall back to a full-page redirect.
        if (e?.code === "auth/popup-blocked" || e?.code === "auth/operation-not-supported-in-this-environment") {
          try {
            sessionStorage.setItem(REDIRECT_FLAG, "1");
          } catch {
            /* ignore */
          }
          await signInWithRedirect(auth, provider, resolver);
          return;
        }
        throw e;
      }
    }),
    async signOut() {
      await fbSignOut(auth);
    },
    resetPassword: wrap(async (email) => {
      await sendPasswordResetEmail(auth, email);
    }),
    async updatePassword() {
      throw new Error("Use the link in the password-reset email to choose a new password.");
    },
    updateProfile: wrap(async (uid, { name, phone }) => {
      await updateDoc(doc(db, "profiles", uid), {
        name: (name || "").slice(0, 80),
        phone: (phone || "").slice(0, 30),
      });
    }),
  };
};
