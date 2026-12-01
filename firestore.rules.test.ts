/**
 * Security Rules Verification Suite (Phase 0 TDD)
 * Verifies that all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 * Designed for execution against the Firebase Firestore Rules Emulator via @firebase/rules-unit-testing.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  collection: 'portalConfig' | 'sections' | 'chronicles' | 'admins';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: {
    uid: string;
    email: string;
    email_verified: boolean;
  } | null;
  documentId: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated chronicle creation',
    collection: 'chronicles',
    operation: 'create',
    auth: null,
    documentId: 'hack-1',
    payload: { title: 'Unauthorized' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-admin authenticated chronicle write',
    collection: 'chronicles',
    operation: 'create',
    auth: { uid: 'reader-1', email: 'reader@example.com', email_verified: true },
    documentId: 'c-reader',
    payload: { title: 'Injected', published: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified bootstrapped owner email spoofing',
    collection: 'sections',
    operation: 'create',
    auth: { uid: 'spoof-1', email: 'cy.santex@gmail.com', email_verified: false },
    documentId: 'sec-spoof',
    payload: { name: 'Spoofed Era', visible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection on chronicle create',
    collection: 'chronicles',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cy.santex@gmail.com', email_verified: true },
    documentId: 'c-ghost',
    payload: {
      title: 'Valid',
      description: '',
      fictionalDate: '',
      illustrationUrl: '',
      illustrationDriveFileId: '',
      illustrationCaption: '',
      content: '',
      sectionId: '',
      featured: false,
      published: true,
      orderIndex: 1,
      authorUid: 'admin-1',
      ghostPrivilegeFlag: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client-forged timestamp on create',
    collection: 'chronicles',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cy.santex@gmail.com', email_verified: true },
    documentId: 'c-forged-time',
    payload: {
      title: 'Backdated',
      createdAt: '1999-01-01T00:00:00Z',
      updatedAt: '1999-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable authorUid tampering on update',
    collection: 'chronicles',
    operation: 'update',
    auth: { uid: 'admin-1', email: 'cy.santex@gmail.com', email_verified: true },
    documentId: 'c-existing',
    payload: { authorUid: 'hijacked-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID poisoning with invalid characters',
    collection: 'sections',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cy.santex@gmail.com', email_verified: true },
    documentId: 'bad$id!with*symbols',
    payload: { name: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Value poisoning via oversized title field',
    collection: 'chronicles',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cy.santex@gmail.com', email_verified: true },
    documentId: 'c-oversized',
    payload: { title: 'A'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Orphaned sectionId reference on chronicle create',
    collection: 'chronicles',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cy.santex@gmail.com', email_verified: true },
    documentId: 'c-orphan',
    payload: { sectionId: 'nonexistent-section-999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'PII scraping attempt on /admins collection',
    collection: 'admins',
    operation: 'list',
    auth: { uid: 'reader-1', email: 'reader@example.com', email_verified: true },
    documentId: 'author-uid-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Self-assigned admin privilege escalation & self-reactivation attempt',
    collection: 'admins',
    operation: 'update',
    auth: { uid: 'disabled-author-1', email: 'author@example.com', email_verified: false },
    documentId: 'disabled-author-1',
    payload: {
      uid: 'disabled-author-1',
      email: 'author@example.com',
      label: 'Autora',
      addedByUid: 'owner-1',
      active: true,
      mustChangePassword: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthenticated scraping of unpublished drafts',
    collection: 'chronicles',
    operation: 'get',
    auth: null,
    documentId: 'c-private-draft',
    expected: 'PERMISSION_DENIED',
  },
];
