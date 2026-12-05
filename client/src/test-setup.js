import '@testing-library/jest-dom/vitest';

// jsdom lacks matchMedia (used by the theme hook).
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
