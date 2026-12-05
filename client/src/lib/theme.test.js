import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useTheme } from './theme';

describe('useTheme', () => {
  it('persists an explicit choice and toggles the dark class', () => {
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const { result } = renderHook(() => useTheme());
    expect(result.current[0]).toBe('system');
    act(() => result.current[1]('dark'));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    act(() => result.current[1]('system'));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem('theme')).toBeNull();
  });
});
