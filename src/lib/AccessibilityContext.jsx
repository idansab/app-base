import React, { createContext, useContext, useState, useEffect } from 'react';

const AccessibilityContext = createContext();

const readSaved = () => {
  try {
    return JSON.parse(localStorage.getItem('accessibility-settings')) || {};
  } catch {
    return {};
  }
};

export function AccessibilityProvider({ children }) {
  const [saved] = useState(readSaved);
  const [textSize, setTextSize] = useState(saved.textSize || 'normal');
  const [highContrast, setHighContrast] = useState(saved.highContrast || false);
  const [showFocusOutline, setShowFocusOutline] = useState(saved.showFocusOutline || false);
  // the floating button is there unless the visitor turned it off in the settings page
  const [showButton, setShowButton] = useState(saved.showButton !== false);

  useEffect(() => {
    const settings = { textSize, highContrast, showFocusOutline, showButton };
    localStorage.setItem('accessibility-settings', JSON.stringify(settings));

    const root = document.documentElement;
    root.setAttribute('data-text-size', textSize);
    root.setAttribute('data-high-contrast', highContrast);
    root.setAttribute('data-focus-outline', showFocusOutline);

    if (textSize === 'small') {
      root.style.fontSize = '14px';
    } else if (textSize === 'large') {
      root.style.fontSize = '18px';
    } else {
      root.style.fontSize = '16px';
    }
  }, [textSize, highContrast, showFocusOutline, showButton]);

  return (
    <AccessibilityContext.Provider
      value={{
        textSize,
        setTextSize,
        highContrast,
        setHighContrast,
        showFocusOutline,
        setShowFocusOutline,
        showButton,
        setShowButton,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return context;
}
