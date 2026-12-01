import type { CSSProperties } from 'react';
import type { ThemePresetId } from '../types/portal';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  isLight: boolean;
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  borderStrong: string;
  text: string;
  muted: string;
  accent: string;
  accentFg: string;
  scrim: string;
  swatches: [string, string, string];
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  'asfalto-carmesim': {
    id: 'asfalto-carmesim',
    name: 'Aquiles · Asfalto & Sangue',
    subtitle: 'Identidade oficial do Instagram: asfalto rachado, vermelho arterial e branco osso',
    isLight: false,
    bg: '#0A0909',
    surface: '#131111',
    surface2: '#1C1918',
    border: 'rgba(237, 230, 216, 0.12)',
    borderStrong: 'rgba(237, 230, 216, 0.25)',
    text: '#EDE6D8',
    muted: '#A89D91',
    accent: '#D61A1F',
    accentFg: '#F7F3EC',
    scrim: 'rgba(10, 9, 9, 0.85)',
    swatches: ['#0A0909', '#D61A1F', '#EDE6D8'],
  },
  'veludo-ouro': {
    id: 'veludo-ouro',
    name: 'Lautner · Garagem & Bronze',
    subtitle: 'Correntes oxidadas, oficina Lautner, fuligem escura e bronze envelhecido',
    isLight: false,
    bg: '#0C0A09',
    surface: '#151210',
    surface2: '#1F1A17',
    border: 'rgba(239, 232, 220, 0.12)',
    borderStrong: 'rgba(239, 232, 220, 0.24)',
    text: '#EFE8DC',
    muted: '#ACA092',
    accent: '#B8874D',
    accentFg: '#110E0C',
    scrim: 'rgba(12, 10, 9, 0.85)',
    swatches: ['#0C0A09', '#B8874D', '#EFE8DC'],
  },
  'aco-meia-noite': {
    id: 'aco-meia-noite',
    name: 'Herói & Princesa · Noir',
    subtitle: 'Preto e branco cinematográfico, contraste dramático e prata metálica',
    isLight: false,
    bg: '#09090A',
    surface: '#121214',
    surface2: '#1B1B1F',
    border: 'rgba(242, 240, 236, 0.12)',
    borderStrong: 'rgba(242, 240, 236, 0.26)',
    text: '#F2F0EC',
    muted: '#9D9B98',
    accent: '#C9C5BE',
    accentFg: '#09090A',
    scrim: 'rgba(9, 9, 10, 0.86)',
    swatches: ['#09090A', '#C9C5BE', '#F2F0EC'],
  },
  'editorial-claro': {
    id: 'editorial-claro',
    name: 'Edição Impressa · Claro',
    subtitle: 'Papel marfim envelhecido, tinta preta profunda e carmesim intenso',
    isLight: true,
    bg: '#F4EFE6',
    surface: '#FBF8F3',
    surface2: '#E9E1D3',
    border: 'rgba(18, 16, 15, 0.12)',
    borderStrong: 'rgba(18, 16, 15, 0.26)',
    text: '#141211',
    muted: '#5D564E',
    accent: '#B9161C',
    accentFg: '#FBF8F3',
    scrim: 'rgba(18, 16, 15, 0.76)',
    swatches: ['#F4EFE6', '#B9161C', '#141211'],
  },
};

function getContrastForeground(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#F7F3EC';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#111010' : '#F7F3EC';
}

export function buildThemeStyleVars(
  presetId: ThemePresetId,
  customAccentHex?: string
): CSSProperties {
  const preset = THEME_PRESETS[presetId] ?? THEME_PRESETS['asfalto-carmesim'];
  const validCustom =
    customAccentHex && /^#[0-9a-fA-F]{6}$/.test(customAccentHex.trim())
      ? customAccentHex.trim()
      : '';
  const accent = validCustom || preset.accent;
  const accentFg = validCustom ? getContrastForeground(validCustom) : preset.accentFg;

  return {
    '--portal-bg': preset.bg,
    '--portal-surface': preset.surface,
    '--portal-surface-2': preset.surface2,
    '--portal-border': preset.border,
    '--portal-border-strong': preset.borderStrong,
    '--portal-text': preset.text,
    '--portal-muted': preset.muted,
    '--portal-accent': accent,
    '--portal-accent-fg': accentFg,
    '--portal-scrim': preset.scrim,
  } as CSSProperties;
}
