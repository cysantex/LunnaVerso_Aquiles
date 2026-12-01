import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  clampString,
  createAuthorAuthAccountOnly,
  db,
  formatAuthError,
  generateSafeDocId,
  handleFirestoreError,
  LIMITS,
  OperationType,
  PATTERNS,
  requestPasswordReset,
} from './firebase';
import { DEFAULT_PORTAL_CONFIG, STARTER_CHRONICLES, STARTER_SECTIONS } from './starterData';
import type { Chronicle, PortalConfig, PortalSection, ThemePresetId } from '../types/portal';

const VALID_THEMES: ThemePresetId[] = [
  'asfalto-carmesim',
  'veludo-ouro',
  'aco-meia-noite',
  'editorial-claro',
];

export async function checkIsAuthorizedAdmin(user: {
  uid: string;
  email: string | null | undefined;
  emailVerified: boolean;
}): Promise<{
  isAdmin: boolean;
  isBootstrapped: boolean;
  isDeactivated: boolean;
  mustChangePassword: boolean;
}> {
  const normalized = user.email?.trim().toLowerCase() ?? '';
  if (normalized === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified) {
    return {
      isAdmin: true,
      isBootstrapped: true,
      isDeactivated: false,
      mustChangePassword: false,
    };
  }

  if (!PATTERNS.docId.test(user.uid)) {
    return {
      isAdmin: false,
      isBootstrapped: false,
      isDeactivated: false,
      mustChangePassword: false,
    };
  }

  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) {
      return {
        isAdmin: false,
        isBootstrapped: false,
        isDeactivated: false,
        mustChangePassword: false,
      };
    }
    const isActive = snap.data().active !== false;
    if (!isActive) {
      return {
        isAdmin: false,
        isBootstrapped: false,
        isDeactivated: true,
        mustChangePassword: false,
      };
    }
    return {
      isAdmin: true,
      isBootstrapped: false,
      isDeactivated: false,
      mustChangePassword: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes('permission')) {
      return {
        isAdmin: false,
        isBootstrapped: false,
        isDeactivated: false,
        mustChangePassword: false,
      };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePortalConfig(
  input: PortalConfig,
  userUid: string
): Promise<void> {
  const path = 'portalConfig/main';
  const safeTheme: ThemePresetId = VALID_THEMES.includes(input.themePreset)
    ? input.themePreset
    : 'asfalto-carmesim';
  const rawHex = clampString(input.customAccentHex || '', LIMITS.customAccentHex);
  const safeAccentHex = PATTERNS.accentHex.test(rawHex) ? rawHex : '';

  const payload = {
    siteTitle: clampString(input.siteTitle, LIMITS.siteTitle) || DEFAULT_PORTAL_CONFIG.siteTitle,
    siteSubtitle: clampString(input.siteSubtitle, LIMITS.siteSubtitle),
    authorName: clampString(input.authorName, LIMITS.authorName),
    instagramHandle: clampString(input.instagramHandle, LIMITS.instagramHandle),
    instagramUrl: clampString(input.instagramUrl, LIMITS.instagramUrl),
    partOneTitle: clampString(input.partOneTitle, LIMITS.partOneTitle),
    partTwoTitle: clampString(input.partTwoTitle, LIMITS.partTwoTitle),
    heroNote: clampString(input.heroNote, LIMITS.heroNote),
    heroImageUrl: clampString(input.heroImageUrl, LIMITS.heroImageUrl),
    groupingLabel: clampString(input.groupingLabel, LIMITS.groupingLabel) || 'Épocas',
    themePreset: safeTheme,
    customAccentHex: safeAccentHex,
    updatedBy: userUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'portalConfig', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SectionInput {
  name: string;
  timeframeLabel: string;
  description: string;
  orderIndex: number;
  visible: boolean;
}

export async function createSection(
  input: SectionInput,
  authorUid: string
): Promise<string> {
  const id = generateSafeDocId('sec');
  const path = `sections/${id}`;
  const safeName = clampString(input.name, LIMITS.sectionName);
  if (!safeName) {
    throw new Error('Informe um nome para a divisão.');
  }

  const payload = {
    name: safeName,
    timeframeLabel: clampString(input.timeframeLabel, LIMITS.sectionTimeframe),
    description: clampString(input.description, LIMITS.sectionDescription),
    orderIndex: Math.max(0, Math.min(100000, Math.round(input.orderIndex || 0))),
    visible: Boolean(input.visible),
    authorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'sections', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSection(
  sectionId: string,
  input: SectionInput
): Promise<void> {
  const path = `sections/${sectionId}`;
  const safeName = clampString(input.name, LIMITS.sectionName);
  if (!safeName) {
    throw new Error('Informe um nome para a divisão.');
  }

  const payload = {
    name: safeName,
    timeframeLabel: clampString(input.timeframeLabel, LIMITS.sectionTimeframe),
    description: clampString(input.description, LIMITS.sectionDescription),
    orderIndex: Math.max(0, Math.min(100000, Math.round(input.orderIndex || 0))),
    visible: Boolean(input.visible),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'sections', sectionId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSectionSafely(
  sectionId: string,
  chroniclesInSection: Chronicle[]
): Promise<void> {
  const path = `sections/${sectionId}`;
  try {
    // First clear sectionId on any chronicle referencing this section
    for (const item of chroniclesInSection) {
      if (item.sectionId === sectionId) {
        await updateDoc(doc(db, 'chronicles', item.id), {
          sectionId: '',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await deleteDoc(doc(db, 'sections', sectionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface ChronicleInput {
  title: string;
  description: string;
  fictionalDate: string;
  illustrationUrl: string;
  illustrationDriveFileId: string;
  illustrationCaption: string;
  content: string;
  sectionId: string;
  featured: boolean;
  published: boolean;
  orderIndex: number;
}

export async function createChronicle(
  input: ChronicleInput,
  authorUid: string
): Promise<string> {
  const id = generateSafeDocId('chr');
  const path = `chronicles/${id}`;
  const safeSectionId =
    input.sectionId && PATTERNS.docId.test(input.sectionId) ? input.sectionId : '';

  const payload = {
    title: clampString(input.title, LIMITS.chronicleTitle),
    description: clampString(input.description, LIMITS.chronicleDescription),
    fictionalDate: clampString(input.fictionalDate, LIMITS.chronicleFictionalDate),
    illustrationUrl: clampString(input.illustrationUrl, LIMITS.chronicleIllustrationUrl),
    illustrationDriveFileId: clampString(
      input.illustrationDriveFileId,
      LIMITS.chronicleDriveFileId
    ),
    illustrationCaption: clampString(
      input.illustrationCaption,
      LIMITS.chronicleIllustrationCaption
    ),
    content: input.content.trim().slice(0, LIMITS.chronicleContent),
    sectionId: safeSectionId,
    featured: Boolean(input.featured),
    published: Boolean(input.published),
    orderIndex: Math.max(0, Math.min(100000, Math.round(input.orderIndex || 0))),
    authorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'chronicles', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChronicle(
  chronicleId: string,
  input: ChronicleInput
): Promise<void> {
  const path = `chronicles/${chronicleId}`;
  const safeSectionId =
    input.sectionId && PATTERNS.docId.test(input.sectionId) ? input.sectionId : '';

  const payload = {
    title: clampString(input.title, LIMITS.chronicleTitle),
    description: clampString(input.description, LIMITS.chronicleDescription),
    fictionalDate: clampString(input.fictionalDate, LIMITS.chronicleFictionalDate),
    illustrationUrl: clampString(input.illustrationUrl, LIMITS.chronicleIllustrationUrl),
    illustrationDriveFileId: clampString(
      input.illustrationDriveFileId,
      LIMITS.chronicleDriveFileId
    ),
    illustrationCaption: clampString(
      input.illustrationCaption,
      LIMITS.chronicleIllustrationCaption
    ),
    content: input.content.trim().slice(0, LIMITS.chronicleContent),
    sectionId: safeSectionId,
    featured: Boolean(input.featured),
    published: Boolean(input.published),
    orderIndex: Math.max(0, Math.min(100000, Math.round(input.orderIndex || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'chronicles', chronicleId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteChronicle(chronicleId: string): Promise<void> {
  const path = `chronicles/${chronicleId}`;
  try {
    await deleteDoc(doc(db, 'chronicles', chronicleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface AuthorInviteResult {
  uid: string;
  email: string;
  label: string;
  emailSent: boolean;
  emailError?: string;
  continueUrlApplied: boolean;
}

export async function addAdminMember(
  email: string,
  label: string,
  addedByUid: string
): Promise<AuthorInviteResult> {
  const normalized = clampString(email.toLowerCase(), LIMITS.adminEmail);
  if (!PATTERNS.email.test(normalized)) {
    throw new Error('Informe um endereço de e-mail válido.');
  }
  const safeLabel = clampString(label, LIMITS.adminLabel) || 'Autora';

  // 1. Create the Firebase Auth Email/Password user
  let newUid: string;
  try {
    newUid = await createAuthorAuthAccountOnly(normalized);
  } catch (error) {
    throw new Error(formatAuthError(error));
  }

  // 2. Persist the admin authorization record in Firestore immediately
  const path = `admins/${newUid}`;
  try {
    await setDoc(doc(db, 'admins', newUid), {
      uid: newUid,
      email: normalized,
      label: safeLabel,
      addedByUid,
      active: true,
      mustChangePassword: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // 3. Send the password-setup email pointing to the public portal
  try {
    const { continueUrlApplied } = await requestPasswordReset(normalized);
    return {
      uid: newUid,
      email: normalized,
      label: safeLabel,
      emailSent: true,
      continueUrlApplied,
    };
  } catch (error) {
    return {
      uid: newUid,
      email: normalized,
      label: safeLabel,
      emailSent: false,
      emailError: formatAuthError(error),
      continueUrlApplied: false,
    };
  }
}

export async function completeInitialPasswordChange(adminUid: string): Promise<void> {
  const path = `admins/${adminUid}`;
  try {
    await updateDoc(doc(db, 'admins', adminUid), {
      mustChangePassword: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setAdminMemberActive(
  adminUid: string,
  active: boolean
): Promise<void> {
  const path = `admins/${adminUid}`;
  try {
    await updateDoc(doc(db, 'admins', adminUid), {
      active: Boolean(active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedStarterPortalData(userUid: string): Promise<void> {
  try {
    // 1. Create starter sections first so chronicle sectionId references satisfy exists()
    const sectionBatch = writeBatch(db);
    for (const sec of STARTER_SECTIONS) {
      sectionBatch.set(doc(db, 'sections', sec.id), {
        name: sec.name,
        timeframeLabel: sec.timeframeLabel,
        description: sec.description,
        orderIndex: sec.orderIndex,
        visible: sec.visible,
        authorUid: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    sectionBatch.set(doc(db, 'portalConfig', 'main'), {
      ...DEFAULT_PORTAL_CONFIG,
      updatedBy: userUid,
      updatedAt: serverTimestamp(),
    });
    await sectionBatch.commit();

    // 2. Create starter chronicles after sections exist
    const chronicleBatch = writeBatch(db);
    for (const chr of STARTER_CHRONICLES) {
      chronicleBatch.set(doc(db, 'chronicles', chr.id), {
        title: chr.title,
        description: chr.description,
        fictionalDate: chr.fictionalDate,
        illustrationUrl: chr.illustrationUrl,
        illustrationDriveFileId: chr.illustrationDriveFileId,
        illustrationCaption: chr.illustrationCaption,
        content: chr.content,
        sectionId: chr.sectionId,
        featured: chr.featured,
        published: chr.published,
        orderIndex: chr.orderIndex,
        authorUid: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await chronicleBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_starter_data');
  }
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'object' && ts !== null) {
    const record = ts as { toMillis?: () => number; seconds?: number };
    if (typeof record.toMillis === 'function') {
      return record.toMillis();
    }
    if (typeof record.seconds === 'number') {
      return record.seconds * 1000;
    }
  }
  return 0;
}

export function sortSections(items: PortalSection[]): PortalSection[] {
  return [...items].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
}

export function sortChronicles(items: Chronicle[]): Chronicle[] {
  return [...items].sort((a, b) => {
    const orderDiff = (a.orderIndex ?? 0) - (b.orderIndex ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return getTimestampMillis(a.createdAt) - getTimestampMillis(b.createdAt);
  });
}

export function getCollectionRef(name: 'sections' | 'chronicles' | 'admins') {
  return collection(db, name);
}
