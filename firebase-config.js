/* DIIT CSE 26B Hub — Firebase 13.5.1 Auth, Real-time Sync & RBAC Bridge */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCinyPGp6dT52ZOQy5XOS6H-tgrHWqMVwE",
  authDomain: "diit-cse26-hub.firebaseapp.com",
  projectId: "diit-cse26-hub",
  storageBucket: "diit-cse26-hub.firebasestorage.app",
  messagingSenderId: "556161918750",
  appId: "1:556161918750:web:d2be3855b01a4bdab1cb0f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// Complete pending redirect sign-in silently (used if popup was blocked)
getRedirectResult(auth).catch((err) => {
  if (err && err.code) {
    console.warn("Redirect sign-in notice:", err.code);
  }
});

let unsubs = [];

function clearSubscriptions() {
  unsubs.forEach((fn) => {
    try { fn(); } catch {}
  });
  unsubs = [];
}

function mapAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/popup-closed-by-user") return "Sign-in popup was closed before completing.";
  if (code === "auth/cancelled-popup-request") return "Sign-in request was cancelled. Please try again.";
  if (code === "auth/popup-blocked") return "Popup was blocked by the browser. Redirecting or try Chrome/Safari.";
  if (code === "auth/unauthorized-domain") return "Domain not authorized in Firebase Authentication → Settings → Authorized domains (add junayedfardin.github.io).";
  if (code === "auth/operation-not-allowed") return "This sign-in method is not enabled in Firebase Authentication → Sign-in method.";
  if (code === "auth/invalid-email") return "Please enter a valid email address.";
  if (code === "auth/user-disabled") return "This account has been disabled.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Incorrect email or password.";
  }
  if (code === "auth/email-already-in-use") return "An account with this email already exists. Try signing in instead.";
  if (code === "auth/weak-password") return "Password should be at least 6 characters.";
  if (code === "auth/network-request-failed") return "Network error. Check your internet connection or continue offline.";
  if (code === "auth/too-many-requests") return "Too many attempts. Please wait a moment and try again.";
  if (code === "permission-denied") return "Permission denied by Firestore rules.";
  return err?.message || "Something went wrong. Please try again.";
}

function tsToMs(val) {
  if (!val) return 0;
  if (typeof val === "number") return val;
  if (typeof val.toMillis === "function") return val.toMillis();
  if (typeof val.seconds === "number") return val.seconds * 1000;
  return 0;
}

const api = {
  ready: true,
  isInAppBrowser() {
    return /FBAN|FBAV|Instagram|WhatsApp|Messenger|Line\//i.test(navigator.userAgent || "");
  },
  getCurrentUser() {
    return auth.currentUser;
  },
  mapError: mapAuthError,
  onAuthChange(cb) {
    return onAuthStateChanged(auth, cb);
  },
  async signInGoogle() {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      return res.user;
    } catch (err) {
      if (err?.code === "auth/popup-blocked") {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
    }
  },
  async signInEmail(email, password) {
    const res = await signInWithEmailAndPassword(auth, email.trim(), password);
    return res.user;
  },
  async signUpEmail(email, password) {
    const res = await createUserWithEmailAndPassword(auth, email.trim(), password);
    try {
      await sendEmailVerification(res.user);
    } catch {}
    return res.user;
  },
  async resendVerification() {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  },
  async resetPassword(email) {
    await sendPasswordResetEmail(auth, email.trim());
  },
  async signOutUser() {
    clearSubscriptions();
    await signOut(auth);
  },

  // --- Personal User Document ---
  async getUserDocOnce(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? snap.data() : null;
  },
  async saveUserDoc(uid, payload) {
    await setDoc(doc(db, "users", uid), {
      ...payload,
      serverUpdatedAt: serverTimestamp()
    });
  },

  // --- Real-time Subscriptions (Low Quota) ---
  subscribeAll(uid, handlers) {
    clearSubscriptions();
    const safeErr = (label) => (err) => {
      console.warn(`[Firestore:${label}]`, err?.code || err?.message);
      handlers.onError?.(label, err);
    };

    // 1. Personal user doc
    unsubs.push(
      onSnapshot(
        doc(db, "users", uid),
        (snap) => {
          if (snap.metadata.hasPendingWrites) return;
          handlers.onUserDoc?.(snap.exists() ? snap.data() : null, snap.exists());
        },
        safeErr("user")
      )
    );

    // 2. Roles config (adminUid + crEmails)
    unsubs.push(
      onSnapshot(
        doc(db, "config", "roles"),
        (snap) => {
          handlers.onRoles?.(snap.exists() ? snap.data() : { adminUid: "", crEmails: [] });
        },
        safeErr("roles")
      )
    );

    // 3. Shared meta (total classes held baseline)
    unsubs.push(
      onSnapshot(
        doc(db, "config", "meta"),
        (snap) => {
          handlers.onMeta?.(snap.exists() ? snap.data() : {});
        },
        safeErr("meta")
      )
    );

    // 4. Editable routine
    unsubs.push(
      onSnapshot(
        doc(db, "config", "routine"),
        (snap) => {
          handlers.onRoutine?.(snap.exists() ? snap.data() : null);
        },
        safeErr("routine")
      )
    );

    // 5. Editable faculty directory
    unsubs.push(
      onSnapshot(
        doc(db, "config", "faculty"),
        (snap) => {
          handlers.onFaculty?.(snap.exists() ? snap.data() : null);
        },
        safeErr("faculty")
      )
    );

    // 6. Notices (latest 40)
    unsubs.push(
      onSnapshot(
        query(collection(db, "notices"), orderBy("createdAt", "desc"), limit(40)),
        (qs) => {
          const items = qs.docs.map((d) => {
            const data = d.data();
            return { id: d.id, ...data, createdAtMs: tsToMs(data.createdAt) || data.createdAtMs || 0 };
          });
          handlers.onNotices?.(items);
        },
        safeErr("notices")
      )
    );

    // 7. Resources (latest 60)
    unsubs.push(
      onSnapshot(
        query(collection(db, "resources"), orderBy("createdAt", "desc"), limit(60)),
        (qs) => {
          const items = qs.docs.map((d) => {
            const data = d.data();
            return { id: d.id, ...data, createdAtMs: tsToMs(data.createdAt) || data.createdAtMs || 0 };
          });
          handlers.onResources?.(items);
        },
        safeErr("resources")
      )
    );

    // 8. Routine Overrides (latest 30 by date)
    unsubs.push(
      onSnapshot(
        query(collection(db, "routineOverrides"), orderBy("date", "desc"), limit(30)),
        (qs) => {
          const items = qs.docs.map((d) => ({ id: d.id, ...d.data() }));
          handlers.onOverrides?.(items);
        },
        safeErr("overrides")
      )
    );

    // 9. Polls (latest 20)
    unsubs.push(
      onSnapshot(
        query(collection(db, "polls"), orderBy("createdAt", "desc"), limit(20)),
        (qs) => {
          const items = qs.docs.map((d) => {
            const data = d.data();
            return { id: d.id, ...data, createdAtMs: tsToMs(data.createdAt) || data.createdAtMs || 0 };
          });
          handlers.onPolls?.(items);
        },
        safeErr("polls")
      )
    );
  },
  clearSubscriptions,

  // --- Admin-only Role Management ---
  async claimAdmin(uid, existingCrEmails = []) {
    await setDoc(
      doc(db, "config", "roles"),
      {
        adminUid: uid,
        crEmails: Array.isArray(existingCrEmails) ? existingCrEmails : [],
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  },
  async saveCrEmails(uid, crEmails) {
    const clean = [...new Set(crEmails.map((e) => e.trim().toLowerCase()).filter(Boolean))];
    await setDoc(
      doc(db, "config", "roles"),
      { adminUid: uid, crEmails: clean, updatedAt: serverTimestamp() },
      { merge: true }
    );
  },

  // --- Staff (Admin / CR) Actions ---
  async saveMetaBaseline(attBaseline, updatedByName) {
    await setDoc(
      doc(db, "config", "meta"),
      { attBaseline, updatedBy: updatedByName || "CR", updatedAt: serverTimestamp() },
      { merge: true }
    );
  },
  async saveSharedRoutine(daysObj, updatedByName) {
    await setDoc(doc(db, "config", "routine"), {
      days: daysObj,
      verified: true,
      updatedBy: updatedByName || "CR/Admin",
      updatedAt: serverTimestamp()
    });
  },
  async saveSharedFaculty(listObj, updatedByName) {
    await setDoc(doc(db, "config", "faculty"), {
      entries: listObj,
      updatedBy: updatedByName || "CR/Admin",
      updatedAt: serverTimestamp()
    });
  },
  async addNotice(data) {
    await addDoc(collection(db, "notices"), {
      ...data,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp()
    });
  },
  async updateNotice(id, data) {
    await updateDoc(doc(db, "notices", id), { ...data, updatedAt: serverTimestamp() });
  },
  async deleteNotice(id) {
    await deleteDoc(doc(db, "notices", id));
  },
  async addResource(data) {
    await addDoc(collection(db, "resources"), {
      ...data,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp()
    });
  },
  async deleteResource(id) {
    await deleteDoc(doc(db, "resources", id));
  },
  async addOverride(data) {
    await addDoc(collection(db, "routineOverrides"), {
      ...data,
      createdAt: serverTimestamp()
    });
  },
  async deleteOverride(id) {
    await deleteDoc(doc(db, "routineOverrides", id));
  },
  async addPoll(question, options, createdBy, createdByUid) {
    await addDoc(collection(db, "polls"), {
      question,
      options,
      votes: {},
      closed: false,
      createdBy,
      createdByUid,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp()
    });
  },
  async togglePollClosed(id, closed) {
    await updateDoc(doc(db, "polls", id), { closed });
  },
  async deletePoll(id) {
    await deleteDoc(doc(db, "polls", id));
  },
  async votePoll(pollId, uid, optionIndex) {
    await updateDoc(doc(db, "polls", pollId), {
      [`votes.${uid}`]: optionIndex
    });
  }
};

window.FB = api;
if (typeof window.onFirebaseReady === "function") {
  window.onFirebaseReady(api);
}
