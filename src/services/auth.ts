import {
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AccountDirectoryEntry,
  OwnerPrivateInfo,
  UserProfile,
} from '../types/echoform';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  FIREBASE_PROJECT_ID,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';

export interface PasswordChecks {
  minLength: boolean;
  hasUppercase: boolean;
  hasSpecial: boolean;
}

export type AuthSuccess = {
  ok: true;
  profile: UserProfile;
  isAdmin: boolean;
};

export type AuthFailure = {
  ok: false;
  error: string;
  code?: string;
  needsProviderSetup?: boolean;
};

let manualAuthDepth = 0;

export function isManualAuthInProgress(): boolean {
  return manualAuthDepth > 0;
}

async function runExclusiveAuth<T>(fn: () => Promise<T>): Promise<T> {
  manualAuthDepth += 1;
  try {
    return await fn();
  } finally {
    manualAuthDepth = Math.max(0, manualAuthDepth - 1);
  }
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80';
const DEFAULT_BIO = 'Exploring and capturing living experiences on ZYVALIN ECHOFORM.';

export const USERNAME_REGEX = /^[a-z0-9._]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const username = normalizeUsername(raw);
  if (username.length < 3 || username.length > 24) {
    return 'Username must be 3 to 24 characters long.';
  }
  if (!USERNAME_REGEX.test(username)) {
    return 'Username can only use letters, numbers, dots, and underscores.';
  }
  return null;
}

export function validateEmail(raw: string): string | null {
  const email = normalizeEmail(raw);
  if (!email || email.length < 5 || email.length > 160 || !EMAIL_REGEX.test(email)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateRealName(raw: string): string | null {
  const realName = raw.trim();
  if (realName.length < 2 || realName.length > 80) {
    return 'Please enter your full name (2 to 80 characters, kept strictly private).';
  }
  return null;
}

export function checkPasswordStrength(password: string): PasswordChecks {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

export function validatePassword(password: string): string | null {
  const checks = checkPasswordStrength(password);
  if (!checks.minLength) {
    return 'Password must be at least 8 characters long.';
  }
  if (!checks.hasUppercase) {
    return 'Password must include at least one capital letter (A–Z).';
  }
  if (!checks.hasSpecial) {
    return 'Password must include at least one special character (e.g. !@#$%^&*).';
  }
  return null;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local[0]}${'*'.repeat(Math.min(4, local.length - 1))}${local[local.length - 1]}@${domain}`;
}

function extractFirebaseCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: unknown }).code || '');
  }
  return '';
}

function mapFirebaseAuthError(error: unknown): {
  error: string;
  code?: string;
  needsProviderSetup?: boolean;
} {
  const code = extractFirebaseCode(error);

  switch (code) {
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return {
        code,
        needsProviderSetup: true,
        error: `Email/Password sign-in is currently disabled in Firebase Console for project "${FIREBASE_PROJECT_ID}". Enable it under Authentication → Sign-in method → Email/Password, or use Continue with Google instead.`,
      };
    case 'auth/email-already-in-use':
      return {
        code,
        error: 'An account with this email address is already registered. Switch to Sign In or use Forgot password?.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        error: 'This email is already linked to a different sign-in method (such as Google). Please sign in using that method.',
      };
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        error: 'Invalid email, username, or password. Please double-check your details and try again.',
      };
    case 'auth/invalid-email':
      return {
        code,
        error: 'Please enter a valid email address.',
      };
    case 'auth/weak-password':
      return {
        code,
        error: 'Password is too weak. Use at least 8 characters with 1 capital letter and 1 special character.',
      };
    case 'auth/user-disabled':
      return {
        code,
        error: 'This account has been disabled. Please contact the administrator.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        error: 'Too many failed attempts. Please wait a few minutes and try again.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        error: 'Google Sign-In was cancelled before completing.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        error: 'The sign-in popup was blocked by your browser. Allow popups for this site and try again.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        error: `This domain is not authorized for Google Sign-In in Firebase Console (Project: ${FIREBASE_PROJECT_ID} → Authentication → Settings → Authorized domains).`,
      };
    case 'auth/network-request-failed':
      return {
        code,
        error: 'Network error. Please check your internet connection and try again.',
      };
    case 'permission-denied':
      return {
        code,
        error: 'Account access was denied by database rules. Please verify your session and try again.',
      };
    case 'unavailable':
      return {
        code,
        error: 'Cloud database is temporarily unreachable. Check your internet connection and retry.',
      };
    default: {
      if (error instanceof Error) {
        const msg = error.message || '';
        // Never surface raw Firestore JSON error dumps or stack traces to end users.
        if (msg.startsWith('{') && msg.includes('operationType')) {
          if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
            return { error: 'Account permission error. Please verify your session and try again.' };
          }
          if (msg.includes('offline') || msg.includes('unavailable')) {
            return { error: 'Network error while reaching the account database. Please try again.' };
          }
          return { error: 'Could not complete your account request right now. Please try again.' };
        }
        if (msg.toLowerCase().includes('network') || msg.toLowerCase().includes('offline')) {
          return { error: 'Network error. Please check your internet connection and try again.' };
        }
        if (msg.toLowerCase().includes('permission')) {
          return { error: 'Account permission error. Please verify your session and try again.' };
        }
        return { error: msg || 'Authentication failed. Please try again.' };
      }
      return { error: 'Authentication failed. Please try again.' };
    }
  }
}

function toSafeAvatar(url?: string | null): string {
  if (!url) return DEFAULT_AVATAR;
  const trimmed = url.trim().slice(0, 500);
  if (/^https?:\/\//.test(trimmed)) return trimmed;
  return DEFAULT_AVATAR;
}

function docToPublicProfile(data: Record<string, unknown>): UserProfile {
  return {
    uid: typeof data.uid === 'string' ? data.uid : undefined,
    username: String(data.username || ''),
    handle: String(data.handle || `@${String(data.username || '')}`),
    profileImage: toSafeAvatar(typeof data.profileImage === 'string' ? data.profileImage : undefined),
    bio: String(data.bio || DEFAULT_BIO),
    role: data.role === 'admin' ? 'admin' : 'user',
    privacySettings: {
      showProfileInExplore: Boolean(data.showProfileInExplore),
      allowDownloads: Boolean(data.allowDownloads),
    },
  };
}

export async function isCurrentUserAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && user.emailVerified) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    // Non-admin users may receive permission denied if checking missing doc; treat safely as false.
    return false;
  }
}

async function checkUsernameAvailable(username: string): Promise<boolean> {
  const path = `usernames/${username}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', username));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function writeNewAccountDocs(params: {
  user: User;
  realName: string;
  email: string;
  username: string;
  photoURL?: string | null;
}): Promise<UserProfile> {
  const { user, realName, email, username, photoURL } = params;
  const handle = `@${username}`;
  const avatar = toSafeAvatar(photoURL);

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');
  const usernameRef = doc(db, 'usernames', username);

  batch.set(userRef, {
    uid: user.uid,
    username,
    handle,
    profileImage: avatar,
    bio: DEFAULT_BIO,
    showProfileInExplore: true,
    allowDownloads: true,
    role: 'user',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(privateRef, {
    uid: user.uid,
    realName: realName.trim().slice(0, 80),
    email: normalizeEmail(email).slice(0, 160),
    username,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(usernameRef, {
    uid: user.uid,
    username,
    handle,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }

  return {
    uid: user.uid,
    username,
    handle,
    profileImage: avatar,
    bio: DEFAULT_BIO,
    role: 'user',
    privacySettings: {
      showProfileInExplore: true,
      allowDownloads: true,
    },
  };
}

export async function registerCloudAccount(input: {
  realName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword?: string;
}): Promise<AuthSuccess | AuthFailure> {
  const realNameErr = validateRealName(input.realName);
  if (realNameErr) return { ok: false, error: realNameErr };

  const emailErr = validateEmail(input.email);
  if (emailErr) return { ok: false, error: emailErr };

  const usernameErr = validateUsername(input.username);
  if (usernameErr) return { ok: false, error: usernameErr };

  const passwordErr = validatePassword(input.password);
  if (passwordErr) return { ok: false, error: passwordErr };

  if (input.confirmPassword !== undefined && input.password !== input.confirmPassword) {
    return { ok: false, error: 'Passwords do not match. Please re-enter the same password.' };
  }

  const realName = input.realName.trim();
  const email = normalizeEmail(input.email);
  const username = normalizeUsername(input.username);

  if (realName.toLowerCase() === username) {
    return {
      ok: false,
      error: 'Choose a username different from your real name so your real name stays hidden.',
    };
  }

  return runExclusiveAuth(async () => {
    try {
      const available = await checkUsernameAvailable(username);
      if (!available) {
        return { ok: false, error: 'That username is already taken. Please choose another.' };
      }
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }

    let createdUser: User | null = null;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, input.password);
      createdUser = cred.user;

      const profile = await writeNewAccountDocs({
        user: cred.user,
        realName,
        email,
        username,
        photoURL: cred.user.photoURL,
      });

      // Best-effort verification email so the user can verify their registered email address.
      sendEmailVerification(cred.user).catch(() => {});

      const admin = await isCurrentUserAdmin(cred.user);
      return { ok: true, profile, isAdmin: admin };
    } catch (error) {
      if (createdUser) {
        // Roll back the orphaned Firebase Auth user if Firestore batch failed (e.g., username collision).
        await deleteUser(createdUser).catch(() => signOut(auth).catch(() => {}));
      }
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  });
}

export async function signInCloudAccount(input: {
  username: string;
  email: string;
  password: string;
}): Promise<AuthSuccess | AuthFailure> {
  if (!input.username.trim()) {
    return { ok: false, error: 'Username is mandatory to sign in.' };
  }
  const usernameErr = validateUsername(input.username);
  if (usernameErr) {
    return { ok: false, error: usernameErr };
  }

  const emailErr = validateEmail(input.email);
  if (emailErr) return { ok: false, error: emailErr };

  if (!input.password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const username = normalizeUsername(input.username);
  const email = normalizeEmail(input.email);

  return runExclusiveAuth(async () => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, input.password);
      const userPath = `users/${cred.user.uid}`;
      let userSnap;
      try {
        userSnap = await getDoc(doc(db, 'users', cred.user.uid));
      } catch (error) {
        await signOut(auth).catch(() => {});
        handleFirestoreError(error, OperationType.GET, userPath);
      }

      if (!userSnap.exists()) {
        await signOut(auth).catch(() => {});
        return { ok: false, error: 'Account profile not found. Please create an account first.' };
      }

      const data = userSnap.data();
      const storedUsername = normalizeUsername(String(data.username || ''));
      if (storedUsername !== username) {
        await signOut(auth).catch(() => {});
        return { ok: false, error: 'The entered username does not match this account.' };
      }

      const admin = await isCurrentUserAdmin(cred.user);
      return { ok: true, profile: docToPublicProfile(data), isAdmin: admin };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  });
}

export async function signInWithGoogleAccount(): Promise<
  | (AuthSuccess & { needsProfileSetup: false })
  | {
      ok: true;
      needsProfileSetup: true;
      suggestedName: string;
      email: string;
      photoURL: string;
    }
  | AuthFailure
> {
  return runExclusiveAuth(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const userPath = `users/${cred.user.uid}`;
      let userSnap;
      try {
        userSnap = await getDoc(doc(db, 'users', cred.user.uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      }

      if (userSnap.exists()) {
        const admin = await isCurrentUserAdmin(cred.user);
        return {
          ok: true,
          needsProfileSetup: false,
          profile: docToPublicProfile(userSnap.data()),
          isAdmin: admin,
        };
      }

      return {
        ok: true,
        needsProfileSetup: true,
        suggestedName: cred.user.displayName || '',
        email: cred.user.email || '',
        photoURL: cred.user.photoURL || DEFAULT_AVATAR,
      };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  });
}

export async function completeGoogleAccountSetup(input: {
  realName: string;
  username: string;
}): Promise<AuthSuccess | AuthFailure> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    return { ok: false, error: 'No active Google sign-in session found. Please try again.' };
  }

  const email = user.email;
  const realNameErr = validateRealName(input.realName);
  if (realNameErr) return { ok: false, error: realNameErr };

  const usernameErr = validateUsername(input.username);
  if (usernameErr) return { ok: false, error: usernameErr };

  const realName = input.realName.trim();
  const username = normalizeUsername(input.username);

  if (realName.toLowerCase() === username) {
    return {
      ok: false,
      error: 'Choose a username different from your real name so your real name stays hidden.',
    };
  }

  return runExclusiveAuth(async () => {
    try {
      const available = await checkUsernameAvailable(username);
      if (!available) {
        return { ok: false, error: 'That username is already taken. Please choose another.' };
      }

      const profile = await writeNewAccountDocs({
        user,
        realName,
        email,
        username,
        photoURL: user.photoURL,
      });
      const admin = await isCurrentUserAdmin(user);
      return { ok: true, profile, isAdmin: admin };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  });
}

export async function requestPasswordReset(input: {
  username: string;
  email: string;
}): Promise<{ ok: true; maskedEmail: string } | AuthFailure> {
  if (!input.username.trim()) {
    return { ok: false, error: 'Please enter your username first.' };
  }
  const usernameErr = validateUsername(input.username);
  if (usernameErr) return { ok: false, error: usernameErr };

  const emailErr = validateEmail(input.email);
  if (emailErr) return { ok: false, error: emailErr };

  const username = normalizeUsername(input.username);
  const email = normalizeEmail(input.email);

  try {
    const claimSnap = await getDoc(doc(db, 'usernames', username));
    if (!claimSnap.exists()) {
      return { ok: false, error: 'No registered account was found with that username.' };
    }

    await sendPasswordResetEmail(auth, email);
    return { ok: true, maskedEmail: maskEmail(email) };
  } catch (error) {
    return { ok: false, ...mapFirebaseAuthError(error) };
  }
}

export async function sendPasswordResetToCurrentUser(): Promise<{ ok: true; maskedEmail: string } | AuthFailure> {
  const email = auth.currentUser?.email;
  if (!email) return { ok: false, error: 'No registered email found on your session.' };
  try {
    await sendPasswordResetEmail(auth, email);
    return { ok: true, maskedEmail: maskEmail(email) };
  } catch (error) {
    return { ok: false, ...mapFirebaseAuthError(error) };
  }
}

export async function sendVerificationEmailToCurrentUser(): Promise<{ ok: true } | AuthFailure> {
  if (!auth.currentUser) return { ok: false, error: 'Not signed in.' };
  try {
    await sendEmailVerification(auth.currentUser);
    return { ok: true };
  } catch (error) {
    return { ok: false, ...mapFirebaseAuthError(error) };
  }
}

export async function loadActiveSessionProfile(user: User): Promise<
  | { status: 'authenticated'; profile: UserProfile; isAdmin: boolean }
  | { status: 'needs_setup'; suggestedName: string; email: string; isGoogleUser: boolean }
  | { status: 'error' }
> {
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) {
      const isGoogleUser = user.providerData.some((p) => p.providerId === 'google.com');
      return {
        status: 'needs_setup',
        suggestedName: user.displayName || '',
        email: user.email || '',
        isGoogleUser,
      };
    }
    const admin = await isCurrentUserAdmin(user);
    return {
      status: 'authenticated',
      profile: docToPublicProfile(snap.data()),
      isAdmin: admin,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getOwnerPrivateAccountInfo(uid: string): Promise<OwnerPrivateInfo | null> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid) return null;
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      email: String(data.email || user.email || ''),
      emailVerified: Boolean(user.emailVerified),
      hasRealNameOnFile: typeof data.realName === 'string' && data.realName.trim().length >= 2,
      providerIds: user.providerData.map((p) => p.providerId),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateCloudPublicProfile(
  uid: string,
  currentUsername: string,
  nextProfile: UserProfile
): Promise<{ ok: true; profile: UserProfile } | { ok: false; error: string }> {
  const oldUsername = normalizeUsername(currentUsername);
  const newUsername = normalizeUsername(nextProfile.username);

  const usernameErr = validateUsername(newUsername);
  if (usernameErr) return { ok: false, error: usernameErr };

  const cleanBio = nextProfile.bio.trim().slice(0, 300);
  const cleanAvatar = toSafeAvatar(nextProfile.profileImage);

  try {
    const privateSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (privateSnap.exists()) {
      const privateRealName = String(privateSnap.data().realName || '').trim().toLowerCase();
      if (privateRealName && privateRealName === newUsername) {
        return { ok: false, error: 'Username cannot match your private real name.' };
      }
    }

    if (newUsername !== oldUsername) {
      const available = await checkUsernameAvailable(newUsername);
      if (!available) {
        return { ok: false, error: 'That username is already in use.' };
      }
    }

    const batch = writeBatch(db);
    const userRef = doc(db, 'users', uid);

    batch.update(userRef, {
      username: newUsername,
      handle: `@${newUsername}`,
      bio: cleanBio,
      profileImage: cleanAvatar,
      showProfileInExplore: Boolean(nextProfile.privacySettings.showProfileInExplore),
      allowDownloads: Boolean(nextProfile.privacySettings.allowDownloads),
      updatedAt: serverTimestamp(),
    });

    if (newUsername !== oldUsername) {
      const oldClaimRef = doc(db, 'usernames', oldUsername);
      const newClaimRef = doc(db, 'usernames', newUsername);
      const privateRef = doc(db, 'users', uid, 'private', 'info');

      batch.delete(oldClaimRef);
      batch.set(newClaimRef, {
        uid,
        username: newUsername,
        handle: `@${newUsername}`,
        createdAt: serverTimestamp(),
      });
      batch.update(privateRef, {
        username: newUsername,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      ok: true,
      profile: {
        ...nextProfile,
        uid,
        username: newUsername,
        handle: `@${newUsername}`,
        bio: cleanBio,
        profileImage: cleanAvatar,
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Failed to update profile.' };
  }
}

export async function listAllAccountsForAdmin(): Promise<AccountDirectoryEntry[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const entries: AccountDirectoryEntry[] = await Promise.all(
      snap.docs.map(async (userDoc) => {
        const d = userDoc.data();
        const uid = String(d.uid || userDoc.id);
        let realName = '—';
        let email = '—';

        try {
          const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
          if (privSnap.exists()) {
            const p = privSnap.data();
            realName = String(p.realName || '—');
            email = String(p.email || '—');
          }
        } catch {
          // Skip individual read error if missing
        }

        const created = d.createdAt instanceof Timestamp
          ? d.createdAt.toDate().toISOString()
          : '';

        return {
          uid,
          username: String(d.username || ''),
          handle: String(d.handle || `@${String(d.username || '')}`),
          profileImage: toSafeAvatar(typeof d.profileImage === 'string' ? d.profileImage : undefined),
          role: d.role === 'admin' ? 'admin' : 'user',
          showProfileInExplore: Boolean(d.showProfileInExplore),
          createdAt: created,
          realName,
          email,
        };
      })
    );

    entries.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return entries;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateAccountExploreVisibility(
  targetUid: string,
  showProfileInExplore: boolean
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      showProfileInExplore,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function signOutCloudAccount(): Promise<void> {
  await signOut(auth);
}
