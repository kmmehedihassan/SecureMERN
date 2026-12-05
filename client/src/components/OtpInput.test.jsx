import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import OtpInput from './OtpInput';

function Harness({ onComplete }) {
  const [value, setValue] = useState('');
  return <OtpInput value={value} onChange={setValue} onComplete={onComplete} />;
}

describe('OtpInput', () => {
  it('advances focus while typing, ignores letters and supports backspace', async () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    const u = userEvent.setup();
    await u.click(screen.getByLabelText('Digit 1 of 6'));
    await u.keyboard('12a3');
    expect(screen.getByLabelText('Digit 4 of 6')).toHaveFocus();
    await u.keyboard('{Backspace}');
    expect(screen.getByLabelText('Digit 3 of 6')).toHaveValue('');
    await u.keyboard('3456');
    expect(onComplete).toHaveBeenCalledWith('123456');
  });
});
