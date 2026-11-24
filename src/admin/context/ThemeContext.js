// ThemeContext.jsx
import React, { 
  createContext, 
  useState, 
  useContext, 
  useEffect, 
  useMemo, 
  useCallback 
} from 'react';

// ============================================
// 1. Constants & Configuration
// ============================================
const THEME_STORAGE_KEY = 'app-theme-preference';

const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system'
};

// Color schemes
const THEME_COLORS = {
  light: {
    background: '#f8f9fa',
    text: '#1e293b',
    primary: '#3b82f6',
    secondary: '#64748b',
    surface: '#ffffff',
    border: '#e2e8f0',
    hover: '#f1f5f9',
    shadow: 'rgba(0,0,0,0.1)',
    success: '#22c55e',
    error: '#ef4444',
    warning: '#f59e0b',
  },
  dark: {
    background: '#0f172a',
    text: '#e2e8f0',
    primary: '#60a5fa',
    secondary: '#94a3b8',
    surface: '#1e293b',
    border: '#334155',
    hover: '#2d3748',
    shadow: 'rgba(0,0,0,0.3)',
    success: '#4ade80',
    error: '#f87171',
    warning: '#fbbf24',
  }
};

// ============================================
// 2. Context Creation
// ============================================
const ThemeContext = createContext();

// ============================================
// 3. Provider Component
// ============================================
export const ThemeProvider = ({ children }) => {
  // --- State ---
  const [theme, setThemeState] = useState(() => {
    return getInitialTheme();
  });

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return getInitialDarkMode();
  });

  // --- Derived Values ---
  const colors = useMemo(() => {
    return isDarkMode ? THEME_COLORS.dark : THEME_COLORS.light;
  }, [isDarkMode]);

  // --- Handlers ---
  const handleSetTheme = useCallback((newTheme) => {
    setThemeState(newTheme);
    saveThemePreference(newTheme);
    
    if (newTheme === THEMES.SYSTEM) {
      const systemIsDark = getSystemPreference();
      setIsDarkMode(systemIsDark);
    } else {
      setIsDarkMode(newTheme === THEMES.DARK);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = isDarkMode ? THEMES.LIGHT : THEMES.DARK;
    handleSetTheme(nextTheme);
  }, [isDarkMode, handleSetTheme]);

  const setDarkMode = useCallback((isDark) => {
    handleSetTheme(isDark ? THEMES.DARK : THEMES.LIGHT);
  }, [handleSetTheme]);

  const resetToSystem = useCallback(() => {
    handleSetTheme(THEMES.SYSTEM);
  }, [handleSetTheme]);

  // --- Effects ---
  // Apply theme to DOM with inline styles
  useEffect(() => {
    applyThemeToDOM(isDarkMode, colors);
    
    return () => {
      document.body.style.backgroundColor = '';
      document.body.style.color = '';
      document.documentElement.removeAttribute('data-theme');
    };
  }, [isDarkMode, colors]);

  // Listen for system theme changes
  useEffect(() => {
    if (theme !== THEMES.SYSTEM) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleSystemChange = (e) => {
      setIsDarkMode(e.matches);
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    
    return () => {
      mediaQuery.removeEventListener('change', handleSystemChange);
    };
  }, [theme]);

  // --- Context Value ---
  const contextValue = useMemo(() => ({
    theme,
    isDarkMode,
    colors,
    setTheme: handleSetTheme,
    toggleTheme,
    setDarkMode,
    resetToSystem,
  }), [theme, isDarkMode, colors, handleSetTheme, toggleTheme, setDarkMode, resetToSystem]);

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

// ============================================
// 4. Custom Hook
// ============================================
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// ============================================
// 5. Utility Functions
// ============================================
function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && Object.values(THEMES).includes(saved)) {
      return saved;
    }
  } catch (error) {
    console.error('Error reading theme preference:', error);
  }
  return THEMES.SYSTEM;
}

function getInitialDarkMode() {
  const savedTheme = getInitialTheme();
  
  if (savedTheme === THEMES.DARK) return true;
  if (savedTheme === THEMES.LIGHT) return false;
  
  return getSystemPreference();
}

function getSystemPreference() {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

function saveThemePreference(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.error('Error saving theme preference:', error);
  }
}

function applyThemeToDOM(isDark, colors) {
  const root = document.documentElement;
  
  // Set data attribute
  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  
  // Apply inline styles to body
  Object.entries(colors).forEach(([key, value]) => {
    document.body.style.setProperty(`--color-${key}`, value);
  });
  
  // Apply body styles directly
  document.body.style.backgroundColor = colors.background;
  document.body.style.color = colors.text;
  document.body.style.transition = 'background-color 0.3s ease, color 0.3s ease';
}