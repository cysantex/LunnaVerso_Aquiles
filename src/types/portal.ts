export type ThemePresetId =
  | 'asfalto-carmesim'
  | 'veludo-ouro'
  | 'aco-meia-noite'
  | 'editorial-claro';

export interface PortalConfig {
  siteTitle: string;
  siteSubtitle: string;
  authorName: string;
  instagramHandle: string;
  instagramUrl: string;
  partOneTitle: string;
  partTwoTitle: string;
  heroNote: string;
  heroImageUrl: string;
  groupingLabel: string;
  themePreset: ThemePresetId;
  customAccentHex: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface PortalSection {
  id: string;
  name: string;
  timeframeLabel: string;
  description: string;
  orderIndex: number;
  visible: boolean;
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Chronicle {
  id: string;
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
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminMember {
  uid: string;
  email: string;
  label: string;
  addedByUid: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReaderViewMode = 'home' | 'chronicles' | 'timeline' | 'gallery';
