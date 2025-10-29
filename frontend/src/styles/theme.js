export const lightTheme = {
  colors: {
    primary: '#BF2D42',
    primaryLight: '#D4596A',
    primaryDark: '#8C212F',
    background: '#FFFFFF',
    surface: '#F8F9FA',
    text: '#2A2A2A',
    textSecondary: '#6C757D',
    border: '#DEE2E6',
    success: '#28A745',
    warning: '#FFC107',
    error: '#DC3545'
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px'
  },
  typography: {
    h1: {
      fontSize: '2.5rem',
      fontWeight: 600,
      lineHeight: 1.2
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 600,
      lineHeight: 1.3
    },
    body: {
      fontSize: '1rem',
      lineHeight: 1.5
    },
    small: {
      fontSize: '0.875rem',
      lineHeight: 1.4
    }
  },
  shadows: {
    card: '0 2px 4px rgba(0,0,0,0.1)',
    elevated: '0 4px 6px rgba(0,0,0,0.1)'
  },
  breakpoints: {
    sm: '576px',
    md: '768px',
    lg: '992px',
    xl: '1200px'
  },
  auth: {
    gradient: `linear-gradient(135deg, #BF2D42 0%, #8C212F 100%)`,
    cardBg: 'rgba(255, 255, 255, 0.95)',
    shadow: '0 8px 32px rgba(0, 0, 0, 0.12)'
  },
  components: {
    sidebar: {
      width: '280px',
      background: '#FFFFFF',
      borderColor: '#DEE2E6'
    },
    topBar: {
      height: '64px',
      background: '#FFFFFF',
      borderColor: '#DEE2E6'
    },
    card: {
      borderRadius: '12px',
      padding: '24px',
      headerHeight: '48px'
    },
    transition: {
      default: 'all 0.2s ease-in-out'
    }
  },
  grid: {
    columns: 12,
    gutter: '24px',
    container: {
      padding: '24px',
      maxWidth: '1440px'
    }
  }
};

export const darkTheme = {
  ...lightTheme,
  colors: {
    ...lightTheme.colors,
    background: '#1A1A1A',
    surface: '#2A2A2A',
    text: '#FFFFFF',
    textSecondary: '#B0B0B0',
    border: '#404040'
  },
  auth: {
    gradient: `linear-gradient(135deg, #BF2D42 0%, #8C212F 100%)`,
    cardBg: 'rgba(42, 42, 42, 0.95)',
    shadow: '0 8px 32px rgba(0, 0, 0, 0.24)'
  },
  components: {
    ...lightTheme.components,
    sidebar: {
      ...lightTheme.components.sidebar,
      background: '#1A1A1A',
      borderColor: '#404040'
    },
    topBar: {
      ...lightTheme.components.topBar,
      background: '#1A1A1A',
      borderColor: '#404040'
    }
  }
};
