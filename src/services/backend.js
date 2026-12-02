import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as fbSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from './firebaseClient';
import { buildSearchCorpus, buildVacancySearchCorpus } from './searchEngine';
import { SEED_BUSINESSES } from '../data/seedBusinesses';

const STORAGE_KEYS = {
  BUSINESSES: 'bbg_businesses_v1',
  SETTINGS: 'bbg_settings_v1',
  USER: 'bbg_demo_user_v1',
  VETTING: 'bbg_vetting_private_v1',
  PUBLIC_CACHE: 'bbg_public_dir_cache_v1',
  VACANCIES: 'bbg_vacancies_v1',
  VACANCIES_CACHE: 'bbg_vacancies_cache_v1',
  SUPPORT: 'bbg_support_tickets_v1',
};

export function isBusinessVacancyAccessActive(biz) {
  if (!biz?.vacanciesEnabled) return false;
  if (!biz.vacanciesExpiresAt) return true;
  return new Date(biz.vacanciesExpiresAt).getTime() > Date.now();
}

const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS || 'admin@bhudevbusiness.in')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

function toPublicSummary(biz) {
  return {
    id: biz.id,
    ownerUid: biz.ownerUid,
    ownerName: biz.ownerName,
    businessName: biz.businessName,
    tagline: biz.tagline || '',
    category: biz.category,
    services: Array.isArray(biz.services) ? biz.services : [],
    keywords: Array.isArray(biz.keywords) ? biz.keywords : [],
    description: biz.description || '',
    city: biz.city || '',
    area: biz.area || '',
    state: biz.state || '',
    pincode: biz.pincode || '',
    whatsapp: biz.whatsapp || '',
    phone: biz.phone || '',
    samajChapter: biz.samajChapter || '',
    establishedYear: biz.establishedYear || '',
    logoUrl: biz.logoUrl || '/images/brand-emblem.jpg',
    featured: Boolean(biz.featured),
    sponsored: Boolean(biz.sponsored),
    vacanciesEnabled: isBusinessVacancyAccessActive(biz),
    aadhaarVerified: Boolean(biz.aadhaarVerified),
    searchCorpus: buildSearchCorpus(biz),
    updatedAt: biz.updatedAt || new Date().toISOString(),
  };
}

// ============================================================
// LOCAL PREVIEW STORAGE HELPERS (When Firebase .env is empty)
// ============================================================

function loadLocalBusinesses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BUSINESSES);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  localStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify(SEED_BUSINESSES));
  return SEED_BUSINESSES;
}

function saveLocalBusinesses(list) {
  localStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify(list));
}

function loadLocalSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const initial = { approvalMode: 'auto', updatedAt: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initial));
  return initial;
}

function saveLocalSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

let localAuthListeners = new Set();

function getLocalUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setLocalUser(user) {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.USER);
  }
  localAuthListeners.forEach((cb) => cb(user));
}

// ============================================================
// AUTHENTICATION API
// ============================================================

export function subscribeToAuth(callback) {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        callback(null);
        return;
      }
      const isAdmin = await checkIsAdminFirebase(fbUser);
      callback({
        uid: fbUser.uid,
        email: fbUser.email || '',
        displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Member',
        isAdmin,
      });
    });
  }

  localAuthListeners.add(callback);
  callback(getLocalUser());
  return () => localAuthListeners.delete(callback);
}

async function checkIsAdminFirebase(fbUser) {
  if (!fbUser) return false;
  if (fbUser.email && ADMIN_EMAILS.includes(fbUser.email.toLowerCase())) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function signInWithGoogle() {
  if (isFirebaseConfigured && auth) {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
  }
  const demoUser = {
    uid: 'demo-member-uid',
    email: 'member@bhudevbusiness.in',
    displayName: 'Bhudev Member',
    isAdmin: false,
  };
  setLocalUser(demoUser);
  return demoUser;
}

export async function signInWithEmail(email, password) {
  if (isFirebaseConfigured && auth) {
    const res = await signInWithEmailAndPassword(auth, email, password);
    return res.user;
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  const isAdmin = ADMIN_EMAILS.includes(cleanEmail) || cleanEmail.includes('admin');
  const demoUser = {
    uid: isAdmin ? 'demo-admin-uid' : `demo-${btoa(cleanEmail).slice(0, 10)}`,
    email: cleanEmail,
    displayName: isAdmin ? 'Bhudev Admin' : cleanEmail.split('@')[0],
    isAdmin,
  };
  setLocalUser(demoUser);
  return demoUser;
}

export async function registerWithEmail(name, email, password) {
  if (isFirebaseConfigured && auth) {
    const res = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(res.user, { displayName: name });
    }
    return res.user;
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  const isAdmin = ADMIN_EMAILS.includes(cleanEmail);
  const demoUser = {
    uid: isAdmin ? 'demo-admin-uid' : `demo-${Date.now().toString(36)}`,
    email: cleanEmail,
    displayName: name || cleanEmail.split('@')[0],
    isAdmin,
  };
  setLocalUser(demoUser);
  return demoUser;
}

export async function signInDemoAdmin() {
  const adminUser = {
    uid: 'demo-admin-uid',
    email: 'admin@bhudevbusiness.in',
    displayName: 'Bhudev Admin',
    isAdmin: true,
  };
  setLocalUser(adminUser);
  return adminUser;
}

export async function signOutUser() {
  if (isFirebaseConfigured && auth) {
    await fbSignOut(auth);
    return;
  }
  setLocalUser(null);
}

// ============================================================
// SITE SETTINGS (Auto-Approve vs Manual Approval Mode)
// ============================================================

export async function getApprovalMode() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'settings', 'config'));
      if (snap.exists() && snap.data().approvalMode) {
        return snap.data().approvalMode;
      }
      return 'auto';
    } catch {
      return 'auto';
    }
  }
  return loadLocalSettings().approvalMode || 'auto';
}

export async function setApprovalMode(mode, user) {
  const cleanMode = mode === 'manual' ? 'manual' : 'auto';
  const payload = {
    approvalMode: cleanMode,
    updatedAt: new Date().toISOString(),
    updatedBy: user?.email || 'admin',
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'settings', 'config'), payload, { merge: true });
    return cleanMode;
  }

  saveLocalSettings(payload);
  return cleanMode;
}

// ============================================================
// DIRECTORY & PROFILE QUERIES (Read-Optimized for Spark Plan)
// ============================================================

export async function fetchPublicDirectory(forceRefresh = false) {
  if (isFirebaseConfigured && db) {
    if (!forceRefresh) {
      try {
        const cached = sessionStorage.getItem(STORAGE_KEYS.PUBLIC_CACHE);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Date.now() - parsed.ts < 60 * 1000) {
            return parsed.items;
          }
        }
      } catch {
        // ignore cache errors
      }
    }

    const snap = await getDocs(collection(db, 'public_directory'));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    try {
      sessionStorage.setItem(
        STORAGE_KEYS.PUBLIC_CACHE,
        JSON.stringify({ ts: Date.now(), items })
      );
    } catch {
      // ignore
    }
    return items;
  }

  const all = loadLocalBusinesses();
  return all.filter((b) => b.status === 'approved').map(toPublicSummary);
}

export function invalidateDirectoryCache() {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.PUBLIC_CACHE);
  } catch {
    // ignore
  }
}

export async function fetchBusinessById(id) {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'businesses', id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() };
    }
    // Fallback to public_directory if needed
    const pubSnap = await getDoc(doc(db, 'public_directory', id));
    if (pubSnap.exists()) {
      return { id: pubSnap.id, ...pubSnap.data(), status: 'approved' };
    }
    return null;
  }

  const all = loadLocalBusinesses();
  return all.find((b) => b.id === id) || null;
}

export async function fetchMyBusinesses(uid) {
  if (!uid) return [];
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'businesses'), where('ownerUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  const all = loadLocalBusinesses();
  return all
    .filter((b) => b.ownerUid === uid)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

// ============================================================
// BUSINESS REGISTRATION & EDITING
// ============================================================

function sanitizeBusinessInput(data) {
  const services = (
    Array.isArray(data.services)
      ? data.services
      : String(data.services || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
  )
    .slice(0, 20)
    .map((s) => String(s).slice(0, 120));

  const keywords = (
    Array.isArray(data.keywords)
      ? data.keywords
      : String(data.keywords || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
  )
    .slice(0, 25)
    .map((k) => String(k).slice(0, 80));

  return {
    ownerName: String(data.ownerName || '').trim().slice(0, 120),
    businessName: String(data.businessName || '').trim().slice(0, 150),
    tagline: String(data.tagline || '').trim().slice(0, 250),
    category: String(data.category || 'Other Services').trim().slice(0, 100),
    services,
    keywords,
    description: String(data.description || '').trim().slice(0, 5000),
    city: String(data.city || '').trim().slice(0, 100),
    area: String(data.area || '').trim().slice(0, 100),
    state: String(data.state || '').trim().slice(0, 100),
    pincode: String(data.pincode || '').trim().slice(0, 20),
    address: String(data.address || '').trim().slice(0, 500),
    whatsapp: String(data.whatsapp || '').replace(/[^\d]/g, '').slice(0, 30),
    phone: String(data.phone || '').trim().slice(0, 30),
    email: String(data.email || '').trim().slice(0, 200),
    website: String(data.website || '').trim().slice(0, 300),
    establishedYear: String(data.establishedYear || '').trim().slice(0, 20),
    samajChapter: String(data.samajChapter || '').trim().slice(0, 120),
    logoUrl: data.logoUrl || '/images/brand-emblem.jpg',
    galleryUrls: Array.isArray(data.galleryUrls) ? data.galleryUrls.slice(0, 3) : [],
  };
}

export async function submitNewBusiness(rawFormData, aadhaarResult, user, manualFallbackImage = '') {
  if (!user?.uid) {
    throw new Error('Please sign in first to register your business.');
  }

  const approvalMode = await getApprovalMode();
  const isVerified = Boolean(aadhaarResult?.verified);

  if (approvalMode === 'auto' && !isVerified) {
    throw new Error(
      'In Auto-Approve mode, your Owner Name must match the uploaded Aadhaar card before publishing.'
    );
  }

  const cleaned = sanitizeBusinessInput(rawFormData);
  const now = new Date().toISOString();
  const id = `biz-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const status = approvalMode === 'auto' && isVerified ? 'approved' : 'pending';

  const record = {
    id,
    ownerUid: user.uid,
    ownerEmail: String(user.email || '').slice(0, 200),
    ...cleaned,
    status,
    featured: false,
    sponsored: false,
    vacanciesEnabled: false,
    vacanciesDurationDays: 0,
    vacanciesExpiresAt: null,
    hasPendingEdit: false,
    pendingDraft: null,
    adminFeedback: '',
    aadhaarVerified: isVerified,
    aadhaarVerification: {
      verified: isVerified,
      matchedName: isVerified ? cleaned.ownerName : '',
      confidence: Math.min(100, Math.max(0, Number(aadhaarResult?.confidence) || 0)),
      last4Digits: String(aadhaarResult?.last4Digits || '').slice(0, 4),
      reason: String(aadhaarResult?.reason || '').slice(0, 450),
      method: isVerified ? 'client-ocr' : 'manual-review',
      verifiedAt: isVerified ? now : null,
    },
    searchCorpus: buildSearchCorpus(cleaned).slice(0, 10000),
    createdAt: now,
    updatedAt: now,
    approvedAt: status === 'approved' ? now : null,
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'businesses', id), record);
    } catch (err) {
      throw new Error(`Could not save business record (${err.code || err.message})`);
    }

    if (!isVerified && manualFallbackImage) {
      try {
        await setDoc(doc(db, 'vetting_private', id), {
          ownerUid: user.uid,
          ownerName: cleaned.ownerName,
          reason: String(aadhaarResult?.reason || 'OCR could not verify automatically').slice(0, 450),
          submittedImage: manualFallbackImage,
          createdAt: now,
        });
      } catch (err) {
        throw new Error(`Could not save verification image (${err.code || err.message})`);
      }
    }

    if (status === 'approved') {
      try {
        await setDoc(doc(db, 'public_directory', id), toPublicSummary(record));
        invalidateDirectoryCache();
      } catch (err) {
        throw new Error(`Business saved, but could not publish to directory (${err.code || err.message})`);
      }
    }

    return record;
  }

  const all = loadLocalBusinesses();
  all.unshift(record);
  saveLocalBusinesses(all);

  if (!isVerified && manualFallbackImage) {
    const vettingMap = JSON.parse(localStorage.getItem(STORAGE_KEYS.VETTING) || '{}');
    vettingMap[id] = {
      ownerUid: user.uid,
      ownerName: cleaned.ownerName,
      reason: aadhaarResult?.reason || 'Manual review requested',
      submittedImage: manualFallbackImage,
      createdAt: now,
    };
    localStorage.setItem(STORAGE_KEYS.VETTING, JSON.stringify(vettingMap));
  }

  return record;
}

export async function updateExistingBusiness(id, rawFormData, user, newAadhaarResult = null) {
  if (!user?.uid) throw new Error('Authentication required.');

  const existing = await fetchBusinessById(id);
  if (!existing) throw new Error('Business not found.');
  if (existing.ownerUid !== user.uid && !user.isAdmin) {
    throw new Error('You do not have permission to edit this business.');
  }

  const approvalMode = await getApprovalMode();
  const cleaned = sanitizeBusinessInput(rawFormData);
  const now = new Date().toISOString();

  // If owner changed their ownerName, re-require Aadhaar verification unless admin
  const ownerNameChanged =
    cleaned.ownerName.toLowerCase() !== (existing.ownerName || '').toLowerCase();

  let aadhaarVerified = existing.aadhaarVerified;
  let aadhaarVerification = existing.aadhaarVerification;

  if (ownerNameChanged && !user.isAdmin) {
    if (!newAadhaarResult?.verified) {
      throw new Error(
        'Because you changed the Owner Name, please re-verify the new name with your Aadhaar card.'
      );
    }
    aadhaarVerified = true;
    aadhaarVerification = {
      verified: true,
      matchedName: cleaned.ownerName,
      confidence: newAadhaarResult.confidence || 0,
      last4Digits: newAadhaarResult.last4Digits || '',
      method: 'client-ocr',
      verifiedAt: now,
    };
  }

  // Case 1: Auto-Approve Mode (or Admin editing) -> Unlimited instant live edits
  if (approvalMode === 'auto' || user.isAdmin) {
    const updated = {
      ...existing,
      ...cleaned,
      aadhaarVerified,
      aadhaarVerification,
      status: existing.status === 'rejected' && !user.isAdmin ? existing.status : 'approved',
      hasPendingEdit: false,
      pendingDraft: null,
      adminFeedback: '',
      searchCorpus: buildSearchCorpus(cleaned),
      updatedAt: now,
      approvedAt: existing.approvedAt || now,
    };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'businesses', id), updated, { merge: true });
      if (updated.status === 'approved') {
        await setDoc(doc(db, 'public_directory', id), toPublicSummary(updated));
        invalidateDirectoryCache();
      }
      return { record: updated, modeApplied: 'auto' };
    }

    const all = loadLocalBusinesses();
    const idx = all.findIndex((b) => b.id === id);
    if (idx !== -1) all[idx] = updated;
    saveLocalBusinesses(all);
    return { record: updated, modeApplied: 'auto' };
  }

  // Case 2: Manual Approval Mode -> If already live, keep live copy untouched & store edits in pendingDraft
  if (existing.status === 'approved') {
    const draftPayload = {
      ...cleaned,
      aadhaarVerified,
      aadhaarVerification,
      searchCorpus: buildSearchCorpus(cleaned),
      submittedAt: now,
    };

    const updated = {
      ...existing,
      hasPendingEdit: true,
      pendingDraft: draftPayload,
      updatedAt: now,
    };

    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'businesses', id), {
        hasPendingEdit: true,
        pendingDraft: draftPayload,
        updatedAt: now,
      });
      return { record: updated, modeApplied: 'manual_draft' };
    }

    const all = loadLocalBusinesses();
    const idx = all.findIndex((b) => b.id === id);
    if (idx !== -1) all[idx] = updated;
    saveLocalBusinesses(all);
    return { record: updated, modeApplied: 'manual_draft' };
  }

  // Case 3: Manual Approval Mode on a non-live (pending/changes_requested) business
  const updated = {
    ...existing,
    ...cleaned,
    aadhaarVerified,
    aadhaarVerification,
    status: 'pending',
    adminFeedback: '',
    searchCorpus: buildSearchCorpus(cleaned),
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'businesses', id), updated, { merge: true });
    return { record: updated, modeApplied: 'manual_pending' };
  }

  const all = loadLocalBusinesses();
  const idx = all.findIndex((b) => b.id === id);
  if (idx !== -1) all[idx] = updated;
  saveLocalBusinesses(all);
  return { record: updated, modeApplied: 'manual_pending' };
}

// ============================================================
// ADMIN VETTING PORTAL ACTIONS
// ============================================================

export async function fetchAllBusinessesForAdmin() {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'businesses'), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return loadLocalBusinesses().sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  );
}

export async function fetchPrivateVettingRecord(id) {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'vetting_private', id));
      return snap.exists() ? snap.data() : null;
    } catch {
      return null;
    }
  }
  const vettingMap = JSON.parse(localStorage.getItem(STORAGE_KEYS.VETTING) || '{}');
  return vettingMap[id] || null;
}

export async function approveBusiness(id) {
  const existing = await fetchBusinessById(id);
  if (!existing) throw new Error('Business not found.');
  const now = new Date().toISOString();

  // Merge pendingDraft if this is an edit approval
  const mergedFields = existing.hasPendingEdit && existing.pendingDraft ? existing.pendingDraft : {};
  const approvedRecord = {
    ...existing,
    ...mergedFields,
    status: 'approved',
    aadhaarVerified: true,
    hasPendingEdit: false,
    pendingDraft: null,
    adminFeedback: '',
    updatedAt: now,
    approvedAt: now,
  };
  approvedRecord.searchCorpus = buildSearchCorpus(approvedRecord);

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'businesses', id), approvedRecord);
    await setDoc(doc(db, 'public_directory', id), toPublicSummary(approvedRecord));
    try {
      await deleteDoc(doc(db, 'vetting_private', id));
    } catch {
      // ignore if none existed
    }
    invalidateDirectoryCache();
    return approvedRecord;
  }

  const all = loadLocalBusinesses();
  const idx = all.findIndex((b) => b.id === id);
  if (idx !== -1) all[idx] = approvedRecord;
  saveLocalBusinesses(all);
  return approvedRecord;
}

export async function requestBusinessChanges(id, feedback) {
  const existing = await fetchBusinessById(id);
  if (!existing) throw new Error('Business not found.');
  const now = new Date().toISOString();

  // If rejecting a pending edit on an already-live business, keep live copy and notify owner
  const isEditDraft = Boolean(existing.hasPendingEdit && existing.status === 'approved');
  const updated = {
    ...existing,
    status: isEditDraft ? 'approved' : 'changes_requested',
    hasPendingEdit: false,
    pendingDraft: null,
    adminFeedback: String(feedback || 'Please update the requested details and resubmit.'),
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'businesses', id), {
      status: updated.status,
      hasPendingEdit: false,
      pendingDraft: null,
      adminFeedback: updated.adminFeedback,
      updatedAt: now,
    });
    return updated;
  }

  const all = loadLocalBusinesses();
  const idx = all.findIndex((b) => b.id === id);
  if (idx !== -1) all[idx] = updated;
  saveLocalBusinesses(all);
  return updated;
}

export async function rejectOrSuspendBusiness(id, reason) {
  const existing = await fetchBusinessById(id);
  if (!existing) throw new Error('Business not found.');
  const now = new Date().toISOString();

  const updated = {
    ...existing,
    status: 'rejected',
    hasPendingEdit: false,
    pendingDraft: null,
    adminFeedback: String(reason || 'Listing removed by admin.'),
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'businesses', id), {
      status: 'rejected',
      hasPendingEdit: false,
      pendingDraft: null,
      adminFeedback: updated.adminFeedback,
      updatedAt: now,
    });
    try {
      await deleteDoc(doc(db, 'public_directory', id));
    } catch {
      // ignore
    }
    invalidateDirectoryCache();
    return updated;
  }

  const all = loadLocalBusinesses();
  const idx = all.findIndex((b) => b.id === id);
  if (idx !== -1) all[idx] = updated;
  saveLocalBusinesses(all);
  return updated;
}

export async function toggleFeaturedBusiness(id, featured) {
  const existing = await fetchBusinessById(id);
  if (!existing) throw new Error('Business not found.');
  const now = new Date().toISOString();

  const updated = { ...existing, featured: Boolean(featured), updatedAt: now };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'businesses', id), { featured: Boolean(featured), updatedAt: now });
    if (existing.status === 'approved') {
      await updateDoc(doc(db, 'public_directory', id), {
        featured: Boolean(featured),
        updatedAt: now,
      });
      invalidateDirectoryCache();
    }
    return updated;
  }

  const all = loadLocalBusinesses();
  const idx = all.findIndex((b) => b.id === id);
  if (idx !== -1) all[idx] = updated;
  saveLocalBusinesses(all);
  return updated;
}

export async function toggleSponsoredBusiness(id, sponsored, user) {
  if (!user?.isAdmin) {
    throw new Error('Only admins can change Sponsored Listing status.');
  }
  const existing = await fetchBusinessById(id);
  if (!existing) throw new Error('Business not found.');
  const now = new Date().toISOString();
  const nextSponsored = Boolean(sponsored);

  const updated = { ...existing, sponsored: nextSponsored, updatedAt: now };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'businesses', id), {
      sponsored: nextSponsored,
      updatedAt: now,
    });
    if (existing.status === 'approved') {
      await setDoc(doc(db, 'public_directory', id), toPublicSummary(updated), { merge: true });
      invalidateDirectoryCache();
    }
    return updated;
  }

  const all = loadLocalBusinesses();
  const idx = all.findIndex((b) => b.id === id);
  if (idx !== -1) all[idx] = updated;
  saveLocalBusinesses(all);
  return updated;
}

export async function seedSampleDataToFirebase(user) {
  if (!isFirebaseConfigured || !db || !user?.isAdmin) return 0;
  let count = 0;
  for (const seed of SEED_BUSINESSES) {
    const rec = { ...seed, ownerUid: user.uid };
    await setDoc(doc(db, 'businesses', rec.id), rec);
    await setDoc(doc(db, 'public_directory', rec.id), toPublicSummary(rec));
    count += 1;
  }
  invalidateDirectoryCache();
  return count;
}

export async function restoreBusinessesFromBackup(records, user) {
  if (!user?.isAdmin) {
    throw new Error('Only admins can restore businesses from backup.');
  }
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error('No valid business records found in backup.');
  }

  let restoredCount = 0;

  if (isFirebaseConfigured && db) {
    for (const rec of records) {
      await setDoc(doc(db, 'businesses', rec.id), rec);
      if (rec.status === 'approved') {
        await setDoc(doc(db, 'public_directory', rec.id), toPublicSummary(rec));
      } else {
        try {
          await deleteDoc(doc(db, 'public_directory', rec.id));
        } catch {
          // ignore if absent
        }
      }
      restoredCount += 1;
    }
    invalidateDirectoryCache();
    return restoredCount;
  }

  const existing = loadLocalBusinesses();
  const byId = new Map(existing.map((b) => [b.id, b]));
  for (const rec of records) {
    byId.set(rec.id, rec);
    restoredCount += 1;
  }
  saveLocalBusinesses([...byId.values()]);
  return restoredCount;
}

// ============================================================
// VACANCIES MANAGEMENT (Admin-Unlocked Window + Approval + Close)
// ============================================================

function loadLocalVacancies() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.VACANCIES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalVacancies(list) {
  localStorage.setItem(STORAGE_KEYS.VACANCIES, JSON.stringify(list));
}

export function invalidateVacanciesCache() {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.VACANCIES_CACHE);
  } catch {
    // ignore
  }
}

function isVacancyLive(vac) {
  if (!vac || vac.status !== 'approved') return false;
  if (!vac.expiresAt) return true;
  return new Date(vac.expiresAt).getTime() > Date.now();
}

export async function setBusinessVacancyAccess(businessId, enabled, durationDays = 30, user) {
  if (!user?.isAdmin) {
    throw new Error('Only admins can configure Vacancy Listing access.');
  }
  const existing = await fetchBusinessById(businessId);
  if (!existing) throw new Error('Business not found.');

  const now = new Date();
  const nowIso = now.toISOString();
  const cleanDays = enabled ? Math.min(3650, Math.max(1, Number(durationDays) || 30)) : 0;
  const expiresAt = enabled
    ? new Date(now.getTime() + cleanDays * 86400000).toISOString()
    : null;

  const updated = {
    ...existing,
    vacanciesEnabled: Boolean(enabled),
    vacanciesDurationDays: cleanDays,
    vacanciesExpiresAt: expiresAt,
    updatedAt: nowIso,
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'businesses', businessId), {
      vacanciesEnabled: Boolean(enabled),
      vacanciesDurationDays: cleanDays,
      vacanciesExpiresAt: expiresAt,
      updatedAt: nowIso,
    });
    if (existing.status === 'approved') {
      await setDoc(doc(db, 'public_directory', businessId), toPublicSummary(updated), {
        merge: true,
      });
      invalidateDirectoryCache();
    }
    return updated;
  }

  const all = loadLocalBusinesses();
  const idx = all.findIndex((b) => b.id === businessId);
  if (idx !== -1) all[idx] = updated;
  saveLocalBusinesses(all);
  return updated;
}

export async function fetchPublicVacancies(forceRefresh = false) {
  if (isFirebaseConfigured && db) {
    if (!forceRefresh) {
      try {
        const cached = sessionStorage.getItem(STORAGE_KEYS.VACANCIES_CACHE);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Date.now() - parsed.ts < 60 * 1000) {
            return parsed.items.filter(isVacancyLive);
          }
        }
      } catch {
        // ignore
      }
    }

    const q = query(collection(db, 'vacancies'), where('status', '==', 'approved'));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(isVacancyLive);
    try {
      sessionStorage.setItem(
        STORAGE_KEYS.VACANCIES_CACHE,
        JSON.stringify({ ts: Date.now(), items })
      );
    } catch {
      // ignore
    }
    return items;
  }

  return loadLocalVacancies().filter(isVacancyLive);
}

export async function fetchVacanciesForBusiness(businessId) {
  if (!businessId) return [];
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'vacancies'),
      where('businessId', '==', businessId),
      where('status', '==', 'approved')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(isVacancyLive);
  }
  return loadLocalVacancies().filter(
    (v) => v.businessId === businessId && isVacancyLive(v)
  );
}

export async function fetchMyVacancies(uid) {
  if (!uid) return [];
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'vacancies'), where('ownerUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
  return loadLocalVacancies()
    .filter((v) => v.ownerUid === uid)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function submitNewVacancy(rawForm, business, user) {
  if (!user?.uid) throw new Error('Please sign in first.');
  if (!business || business.ownerUid !== user.uid) {
    throw new Error('You can only post vacancies for your own approved business.');
  }
  if (business.status !== 'approved') {
    throw new Error('Your business must be approved before posting vacancies.');
  }
  if (!isBusinessVacancyAccessActive(business)) {
    throw new Error(
      'Vacancy posting is not currently unlocked for this business. Please contact support to enable it.'
    );
  }

  const skills = (
    Array.isArray(rawForm.skills)
      ? rawForm.skills
      : String(rawForm.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
  )
    .slice(0, 20)
    .map((s) => String(s).slice(0, 80));

  const now = new Date().toISOString();
  const id = `vac-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const cleaned = {
    title: String(rawForm.title || '').trim().slice(0, 140),
    jobType: String(rawForm.jobType || 'Full-time').trim().slice(0, 50),
    workMode: String(rawForm.workMode || 'On-site').trim().slice(0, 50),
    city: String(rawForm.city || business.city || '').trim().slice(0, 100),
    area: String(rawForm.area || business.area || '').trim().slice(0, 100),
    experience: String(rawForm.experience || '').trim().slice(0, 80),
    salary: String(rawForm.salary || '').trim().slice(0, 80),
    skills,
    description: String(rawForm.description || '').trim().slice(0, 4000),
    applyWhatsapp: String(rawForm.applyWhatsapp || business.whatsapp || '')
      .replace(/[^\d]/g, '')
      .slice(0, 30),
    applyEmail: String(rawForm.applyEmail || business.email || '').trim().slice(0, 200),
  };

  const record = {
    id,
    businessId: business.id,
    businessName: business.businessName,
    businessLogoUrl: business.logoUrl || '/images/brand-emblem.jpg',
    businessCategory: business.category || 'Other Services',
    businessSponsored: Boolean(business.sponsored),
    ownerUid: user.uid,
    ...cleaned,
    status: 'approved',
    durationDays: business.vacanciesDurationDays || 30,
    expiresAt: business.vacanciesExpiresAt || null,
    approvedAt: now,
    adminFeedback: '',
    searchCorpus: buildVacancySearchCorpus({
      ...cleaned,
      businessName: business.businessName,
      businessCategory: business.category,
    }).slice(0, 8000),
    createdAt: now,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'vacancies', id), record);
    invalidateVacanciesCache();
    return record;
  }

  const all = loadLocalVacancies();
  all.unshift(record);
  saveLocalVacancies(all);
  return record;
}

export async function closeVacancyByOwner(vacancyId, user) {
  if (!user?.uid) throw new Error('Authentication required.');
  const now = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'vacancies', vacancyId), {
      status: 'closed',
      updatedAt: now,
    });
    invalidateVacanciesCache();
    return;
  }

  const all = loadLocalVacancies();
  const idx = all.findIndex((v) => v.id === vacancyId);
  if (idx !== -1) {
    all[idx] = { ...all[idx], status: 'closed', updatedAt: now };
    saveLocalVacancies(all);
  }
}

export async function deleteVacancy(vacancyId) {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'vacancies', vacancyId));
    invalidateVacanciesCache();
    return;
  }
  const all = loadLocalVacancies().filter((v) => v.id !== vacancyId);
  saveLocalVacancies(all);
}

export async function fetchAllVacanciesForAdmin() {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'vacancies'), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return loadLocalVacancies().sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  );
}

export async function approveVacancy(vacancyId, durationDays, user) {
  if (!user?.isAdmin) throw new Error('Admin access required.');
  const now = new Date();
  const nowIso = now.toISOString();
  const cleanDays = Math.min(3650, Math.max(1, Number(durationDays) || 30));
  const expiresAt = new Date(now.getTime() + cleanDays * 86400000).toISOString();

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'vacancies', vacancyId), {
      status: 'approved',
      durationDays: cleanDays,
      expiresAt,
      approvedAt: nowIso,
      adminFeedback: '',
      updatedAt: nowIso,
    });
    invalidateVacanciesCache();
    return;
  }

  const all = loadLocalVacancies();
  const idx = all.findIndex((v) => v.id === vacancyId);
  if (idx !== -1) {
    all[idx] = {
      ...all[idx],
      status: 'approved',
      durationDays: cleanDays,
      expiresAt,
      approvedAt: nowIso,
      adminFeedback: '',
      updatedAt: nowIso,
    };
    saveLocalVacancies(all);
  }
}

export async function rejectOrDisableVacancy(vacancyId, feedback, user) {
  if (!user?.isAdmin) throw new Error('Admin access required.');
  const nowIso = new Date().toISOString();
  const note = String(feedback || 'Disabled by admin.').slice(0, 1000);

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'vacancies', vacancyId), {
      status: 'rejected',
      adminFeedback: note,
      updatedAt: nowIso,
    });
    invalidateVacanciesCache();
    return;
  }

  const all = loadLocalVacancies();
  const idx = all.findIndex((v) => v.id === vacancyId);
  if (idx !== -1) {
    all[idx] = {
      ...all[idx],
      status: 'rejected',
      adminFeedback: note,
      updatedAt: nowIso,
    };
    saveLocalVacancies(all);
  }
}

// ============================================================
// SUPPORT TICKETS (Registered Businesses <-> Admin)
// ============================================================

function loadLocalSupportTickets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUPPORT);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalSupportTickets(list) {
  localStorage.setItem(STORAGE_KEYS.SUPPORT, JSON.stringify(list));
}

export async function submitSupportTicket({ business, topic, message }, user) {
  if (!user?.uid) throw new Error('Please sign in first.');
  if (!business || business.ownerUid !== user.uid) {
    throw new Error('Only registered business owners can submit support requests.');
  }
  const cleanMsg = String(message || '').trim().slice(0, 3000);
  if (!cleanMsg) throw new Error('Please describe your request.');

  const now = new Date().toISOString();
  const id = `sup-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const record = {
    id,
    businessId: business.id,
    businessName: business.businessName,
    ownerUid: user.uid,
    ownerName: business.ownerName || user.displayName || 'Business Owner',
    ownerEmail: String(user.email || business.email || '').slice(0, 200),
    topic: String(topic || 'General Support').trim().slice(0, 150),
    message: cleanMsg,
    status: 'open',
    adminReply: '',
    repliedAt: null,
    repliedBy: '',
    createdAt: now,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'support_tickets', id), record);
    return record;
  }

  const all = loadLocalSupportTickets();
  all.unshift(record);
  saveLocalSupportTickets(all);
  return record;
}

export async function fetchMySupportTickets(uid) {
  if (!uid) return [];
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'support_tickets'), where('ownerUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
  return loadLocalSupportTickets()
    .filter((t) => t.ownerUid === uid)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function fetchAllSupportTicketsForAdmin() {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'support_tickets'), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return loadLocalSupportTickets().sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  );
}

export async function replyToSupportTicket(ticketId, replyText, nextStatus = 'replied', user) {
  if (!user?.isAdmin) throw new Error('Admin access required.');
  const cleanReply = String(replyText || '').trim().slice(0, 3000);
  if (!cleanReply) throw new Error('Please write a reply message.');

  const now = new Date().toISOString();
  const payload = {
    adminReply: cleanReply,
    repliedAt: now,
    repliedBy: String(user.email || 'admin').slice(0, 200),
    status: nextStatus === 'resolved' ? 'resolved' : 'replied',
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'support_tickets', ticketId), payload);
    return payload;
  }

  const all = loadLocalSupportTickets();
  const idx = all.findIndex((t) => t.id === ticketId);
  if (idx !== -1) {
    all[idx] = { ...all[idx], ...payload };
    saveLocalSupportTickets(all);
  }
  return payload;
}

export async function markTicketResolvedByOwner(ticketId) {
  const now = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'support_tickets', ticketId), {
      status: 'resolved',
      updatedAt: now,
    });
    return;
  }
  const all = loadLocalSupportTickets();
  const idx = all.findIndex((t) => t.id === ticketId);
  if (idx !== -1) {
    all[idx] = { ...all[idx], status: 'resolved', updatedAt: now };
    saveLocalSupportTickets(all);
  }
}
