/**
 * RemoteOrder Ecosystem Brand Palette
 * Principle: "One Core — Adaptive Shell"
 *
 * Rule #1: RO sync-box geometry & RemoteOrder wordmark never change.
 * Rule #2: Semantic colors (success/warning/error/info) are strictly for UI statuses,
 *          never for recoloring logos (except the controlled Client teal-emerald accent).
 * Rule #3: Unified neutral pill-badge (CORE / ERP / MOBILE / CLIENT) next to the base logo.
 */

export type EcosystemProduct = 'core' | 'mobile' | 'client' | 'monochrome';

export const BRAND_PALETTE = {
  /** 1. RemoteOrder Core / Web (ERP & Office) */
  core: {
    primary: '#2E3192',
    primaryMid: '#3730A3',
    primaryLight: '#4F46E5',
    primaryDarkMode: '#818CF8',
    syncAccent: '#06B6D4',
    syncAccentLight: '#22D3EE',
    ink: '#0F172A',
    badgeLabel: 'CORE',
  },

  /** 2. RemoteOrder Mobile (Field Sales / Offline-First) */
  mobile: {
    primary: '#0EA5E9',
    accent: '#06B6D4',
    markIndigo: '#2E3192',
    markContrast: '#FFFFFF',
    badgeLabel: 'MOBILE',
  },

  /** 3. RemoteOrder Client (B2B Self-Service Portal) */
  client: {
    primary: '#0D9488',
    accent: '#10B981',
    markIndigo: '#2E3192',
    markContrast: '#FFFFFF',
    badgeLabel: 'CLIENT',
  },

  /** 4. Monochrome Print (Invoices, Reconciliation Acts, Price Lists, Thermal) */
  print: {
    ink: '#000000',
    paper: '#FFFFFF',
  },

  /** Neutral UI Surfaces */
  surfaces: {
    light: {
      background: '#F1F5F9',
      card: '#FFFFFF',
      border: '#E2E8F0',
      text: '#0F172A',
      textMuted: '#475569',
    },
    dark: {
      background: '#0F172A',
      card: '#1E293B',
      border: '#334155',
      text: '#F8FAFC',
      textMuted: '#94A3B8',
    },
  },

  /** Semantic Status Colors — strictly for UI alerts & sync indicators */
  semantic: {
    success: '#16A34A', // Synced / Posted
    warning: '#D97706', // Offline Queue / Draft
    error: '#DC2626',   // Sync Failed / Debt
    info: '#0EA5E9',    // Syncing / Informational
  },
} as const;
