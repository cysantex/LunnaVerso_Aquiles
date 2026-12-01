import { getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'cy.santex@gmail.com';
export const FIREBASE_CONSOLE_AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const AUTHOR_PROVISIONING_APP_NAME = 'author-account-provisioning';

function getSecondaryProvisioningAuth() {
  const existing = getApps().find((a) => a.name === AUTHOR_PROVISIONING_APP_NAME);
  const secondaryApp =
    existing ?? initializeApp(firebaseConfig, AUTHOR_PROVISIONING_APP_NAME);
  return getAuth(secondaryApp);
}

const adminAuthProvider = new GoogleAuthProvider();
adminAuthProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, adminAuthProvider);
  return result.user;
}

export async function signInAdminWithEmail(
  email: string,
  password: string
): Promise<User> {
  const normalized = email.trim().toLowerCase();
  const result = await signInWithEmailAndPassword(auth, normalized, password);
  return result.user;
}

/**
 * Generates a high-entropy 12-character temporary password (formatted XXXX-XXXX-XXXX)
 * using Web Crypto without ambiguous characters (0/O/1/l/I). Never stored in Firestore.
 */
export function generateTemporaryPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const all = upper + lower + digits;

  const pick = (alphabet: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return alphabet[arr[0] % alphabet.length];
  };

  // Guarantee character class diversity
  const chars: string[] = [pick(upper), pick(lower), pick(digits)];
  while (chars.length < 12) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle with Web Crypto
  const rand = new Uint32Array(chars.length);
  crypto.getRandomValues(rand);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars
    .slice(8, 12)
    .join('')}`;
}

/**
 * Creates a Firebase Auth Email/Password user on an isolated secondary app instance
 * so the currently signed-in portal owner is never signed out.
 */
export async function createAuthorAuthAccount(
  email: string,
  initialPassword: string
): Promise<string> {
  const secondaryAuth = getSecondaryProvisioningAuth();
  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim().toLowerCase(),
      initialPassword
    );
    return credential.user.uid;
  } finally {
    try {
      await signOut(secondaryAuth);
    } catch {
      // Ignore cleanup sign-out failures
    }
  }
}

export async function changeCurrentUserPassword(newPassword: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sessão expirada. Entre novamente para definir sua senha.');
  }
  await updatePassword(currentUser, newPassword);
}

export async function changePasswordWithCurrentPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('Sessão expirada. Entre novamente para alterar sua senha.');
  }
  const cred = EmailAuthProvider.credential(currentUser.email, currentPassword);
  await reauthenticateWithCredential(currentUser, cred);
  await updatePassword(currentUser, newPassword);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!PATTERNS.email.test(normalized)) {
    throw new Error('Informe um e-mail válido.');
  }
  await sendPasswordResetEmail(auth, normalized);
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found' ||
    msg.includes('operation-not-allowed') ||
    msg.includes('CONFIGURATION_NOT_FOUND')
  ) {
    return 'O login por E-mail e Senha ainda precisa ser ativado no Firebase Console (Authentication → Sign-in method → E-mail/senha).';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return 'E-mail ou senha incorretos. Confira os dados e tente novamente.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Este e-mail já possui uma conta criada. Caso precise recuperar a senha, use a opção “Esqueci minha senha” na tela de entrada.';
  }
  if (code === 'auth/weak-password') {
    return 'A senha escolhida é muito fraca. Use pelo menos 8 caracteres.';
  }
  if (code === 'auth/invalid-email') {
    return 'Informe um endereço de e-mail válido.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'Por segurança, saia e entre novamente antes de trocar sua senha.';
  }
  return msg || 'Não foi possível concluir a autenticação.';
}

// Validate Firestore connection on startup
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Blueprint-synchronized validation & sanitization helpers
export const LIMITS = {
  siteTitle: 120,
  siteSubtitle: 240,
  authorName: 100,
  instagramHandle: 80,
  instagramUrl: 300,
  partOneTitle: 120,
  partTwoTitle: 120,
  heroNote: 600,
  heroImageUrl: 1200,
  groupingLabel: 60,
  customAccentHex: 16,
  sectionName: 100,
  sectionTimeframe: 80,
  sectionDescription: 400,
  chronicleTitle: 180,
  chronicleDescription: 600,
  chronicleFictionalDate: 100,
  chronicleIllustrationUrl: 1500,
  chronicleDriveFileId: 160,
  chronicleIllustrationCaption: 240,
  chronicleContent: 50000,
  adminEmail: 128,
  adminLabel: 80,
} as const;

export const PATTERNS = {
  docId: /^[a-zA-Z0-9_-]{1,128}$/,
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  accentHex: /^(#[0-9a-fA-F]{6})?$/,
} as const;

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function generateSafeDocId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`.slice(0, 64);
}
