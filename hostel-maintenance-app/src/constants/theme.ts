export const Colors = {
  light: {
    text: "#1A253C",
    background: "#F5F8FC",
    tint: "#0A2A66",
    icon: "#6B7B9A",
    tabIconDefault: "#6B7B9A",
    tabIconSelected: "#0A2A66",
  },
  dark: {
    text: "#ECEDEE",
    background: "#151718",
    tint: "#fff",
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: "#fff",
  },
};

export const Theme = {
  colors: {
    primary: "#0A2A66",      // Deep Navy Blue
    secondary: "#1E88E5",    // Professional Blue
    accent: "#00B4D8",       // Light Blue
    success: "#4CAF50",      // Green
    warning: "#FF9800",      // Orange
    emergency: "#DC2626",    // Red
    background: "#F5F8FC",   // Soft Gray
    surface: "#FFFFFF",      // Pure White
    text: "#1A253C",         // Dark Navy
    textLight: "#6B7B9A",    // Muted Gray
    border: "#E1E8F5",       // Soft border grey
    cardShadow: "#0C1A30",
    
    // Status colors mapped to design system
    pending: "#FF9800",      // Warning / Orange
    in_progress: "#1E88E5",  // Secondary / Blue
    resolved: "#4CAF50",     // Success / Green
    
    // Severity colors
    low: "#4CAF50",          // Success
    medium: "#FF9800",       // Warning
    high: "#DC2626"          // Emergency
  },
  spacing: {
    xs: 8,
    sm: 16,
    md: 24,
    lg: 32,
    xl: 48,
    xxl: 64,
  },
  roundness: {
    sm: 8,
    md: 12,
    lg: 20,
    xl: 30,
    full: 9999
  },
  typography: {
    display: {
      fontSize: 32,
      fontWeight: "900" as const,
      lineHeight: 40
    },
    h1: { // Page Title
      fontSize: 28,
      fontWeight: "800" as const,
      lineHeight: 34
    },
    h2: { // Section Title
      fontSize: 22,
      fontWeight: "700" as const,
      lineHeight: 28
    },
    h3: { // Card Title
      fontSize: 18,
      fontWeight: "600" as const,
      lineHeight: 24
    },
    body: { // Body Text
      fontSize: 15,
      fontWeight: "400" as const,
      lineHeight: 22
    },
    caption: { // Caption
      fontSize: 13,
      fontWeight: "500" as const,
      lineHeight: 18
    },
    badge: { // Badge Text
      fontSize: 11,
      fontWeight: "700" as const,
      letterSpacing: 0.5,
      textTransform: "uppercase" as const
    },
    button: {
      fontSize: 16,
      fontWeight: "700" as const,
      letterSpacing: 0.5
    }
  },
  layout: {
    maxWidth: 1024,
    screenPadding: 24
  }
};
