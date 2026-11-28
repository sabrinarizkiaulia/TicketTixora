// constants/colors.ts
export const colors = {
  // Brand
  primary: '#7C3AED',
  primaryDark: '#5B21B6',
  primaryLight: '#A78BFA',
  accent: '#EC4899',

  // Background
  background: '#0F0A1E',
  surface: '#1A1230',
  card: '#241A3D',

  // Text
  text: '#FFFFFF',
  textMuted: '#A89BC2',

  // Border
  border: '#3A2D5C',

  // Status
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',

  // Base
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
};

export const gradients = {
  primary: ['#7C3AED', '#EC4899'] as const,
  card: ['#241A3D', '#1A1230'] as const,
  purple: ['#7C3AED', '#5B21B6'] as const,
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };
export const radius = { sm: 8, md: 12, lg: 20, xl: 28, full: 999 };