export interface ThemePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  dark: boolean;
  vars: Record<string, string>;
}

const lightVars = (p: Partial<Record<string, string>>): Record<string, string> => ({
  '--background': '#f7f9fc',
  '--foreground': '#16213a',
  '--card': '#ffffff',
  '--card-foreground': '#16213a',
  '--popover': '#ffffff',
  '--popover-foreground': '#16213a',
  '--primary': '#3b5bdb',
  '--primary-foreground': '#ffffff',
  '--secondary': '#eef2f7',
  '--secondary-foreground': '#334155',
  '--muted': '#eef2f7',
  '--muted-foreground': '#64748b',
  '--accent': '#eef2f7',
  '--accent-foreground': '#334155',
  '--border': '#dde5ef',
  '--input': '#dde5ef',
  '--ring': '#3b5bdb',
  '--sidebar': '#ffffff',
  '--sidebar-foreground': '#16213a',
  '--sidebar-primary': '#3b5bdb',
  '--sidebar-primary-foreground': '#ffffff',
  '--sidebar-accent': '#eef2f7',
  '--sidebar-accent-foreground': '#334155',
  '--sidebar-border': '#dde5ef',
  '--sidebar-ring': '#3b5bdb',
  ...p,
});

const darkVars = (p: Partial<Record<string, string>>): Record<string, string> => ({
  '--background': '#17191f',
  '--foreground': '#e8eaf0',
  '--card': '#21252e',
  '--card-foreground': '#e8eaf0',
  '--popover': '#21252e',
  '--popover-foreground': '#e8eaf0',
  '--primary': '#f0b23e',
  '--primary-foreground': '#1a1205',
  '--secondary': '#2a2f3a',
  '--secondary-foreground': '#e8eaf0',
  '--muted': '#2a2f3a',
  '--muted-foreground': '#9aa3b2',
  '--accent': '#2a2f3a',
  '--accent-foreground': '#e8eaf0',
  '--border': '#ffffff1f',
  '--input': '#ffffff26',
  '--ring': '#f0b23e',
  '--sidebar': '#1b1e26',
  '--sidebar-foreground': '#e8eaf0',
  '--sidebar-primary': '#f0b23e',
  '--sidebar-primary-foreground': '#1a1205',
  '--sidebar-accent': '#2a2f3a',
  '--sidebar-accent-foreground': '#e8eaf0',
  '--sidebar-border': '#ffffff1f',
  '--sidebar-ring': '#f0b23e',
  ...p,
});

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'tech-blue',
    nameAr: 'الأزرق التقني',
    nameEn: 'Tech Blue',
    dark: false,
    vars: lightVars({ '--primary': '#3b5bdb', '--ring': '#3b5bdb', '--sidebar-primary': '#3b5bdb', '--sidebar-ring': '#3b5bdb' }),
  },
  {
    id: 'charcoal',
    nameAr: 'الأسود الفحمي',
    nameEn: 'Charcoal Black',
    dark: true,
    vars: darkVars({}),
  },
  {
    id: 'emerald',
    nameAr: 'الأخضر الزمردي',
    nameEn: 'Emerald Green',
    dark: false,
    vars: lightVars({
      '--background': '#f1fbf5',
      '--primary': '#0d9668', '--ring': '#0d9668',
      '--sidebar-primary': '#0d9668', '--sidebar-ring': '#0d9668',
      '--border': '#d7ecdf', '--input': '#d7ecdf',
    }),
  },
  {
    id: 'purple',
    nameAr: 'البنفسجي الداكن',
    nameEn: 'Dark Purple',
    dark: true,
    vars: darkVars({
      '--background': '#181028',
      '--card': '#211739',
      '--popover': '#211739',
      '--primary': '#8b5cf6', '--primary-foreground': '#ffffff',
      '--ring': '#8b5cf6',
      '--sidebar': '#1a1130',
      '--sidebar-primary': '#8b5cf6', '--sidebar-primary-foreground': '#ffffff',
      '--sidebar-ring': '#8b5cf6',
    }),
  },
  {
    id: 'light-gray',
    nameAr: 'الرمادي الفاتح',
    nameEn: 'Light Gray',
    dark: false,
    vars: lightVars({
      '--background': '#eceff3',
      '--primary': '#475569', '--ring': '#475569',
      '--sidebar-primary': '#475569', '--sidebar-ring': '#475569',
    }),
  },
  {
    id: 'classic-white',
    nameAr: 'الأبيض الكلاسيكي',
    nameEn: 'Classic White',
    dark: false,
    vars: lightVars({
      '--background': '#ffffff',
      '--primary': '#111827', '--ring': '#111827',
      '--sidebar-primary': '#111827', '--sidebar-ring': '#111827',
      '--border': '#e5e7eb', '--input': '#e5e7eb',
    }),
  },
];

export const DEFAULT_THEME_PRESET = 'tech-blue';

export function getThemePreset(id?: string | null): ThemePreset {
  return THEME_PRESETS.find((p) => p.id === id) || THEME_PRESETS.find((p) => p.id === DEFAULT_THEME_PRESET)!;
}

/** Applies a preset (plus optional custom overrides) as inline CSS variables on <html>. */
export function applyThemeVars(presetId?: string | null, customBackground?: string | null, customAccent?: string | null) {
  if (typeof document === 'undefined') return;
  const preset = getThemePreset(presetId);
  const root = document.documentElement;
  const vars: Record<string, string> = { ...preset.vars };

  if (customBackground) {
    vars['--background'] = customBackground;
    vars['--card'] = customBackground;
  }
  if (customAccent) {
    vars['--primary'] = customAccent;
    vars['--ring'] = customAccent;
    vars['--sidebar-primary'] = customAccent;
    vars['--sidebar-ring'] = customAccent;
  }

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
  root.classList.toggle('dark', preset.dark);
}
