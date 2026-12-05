import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './lib/toast';
import { AppRoutes } from './App';

function mockFetch(routes) {
  globalThis.fetch = vi.fn(async (url, init = {}) => {
    const key = `${init.method || 'GET'} ${url}`;
    const handler = routes[key] || [404, { message: 'Not found' }];
    const [status, body] = typeof handler === 'function' ? handler(JSON.parse(init.body || 'null')) : handler;
    return { ok: status < 400, status, json: async () => body };
  });
}

const anonymous = {
  'POST /api/auth/refresh': [401, { message: 'No session' }],
  'GET /api/health': [200, { features: { passwordReset: true } }],
};

function renderAt(path) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>,
  );
}

afterEach(cleanup);

describe('routing', () => {
  it('shows the landing page to visitors', async () => {
    mockFetch(anonymous);
    renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: /Authentication done right/ })).toBeInTheDocument();
  });

  it('redirects anonymous users from the dashboard to sign in', async () => {
    mockFetch(anonymous);
    renderAt('/dashboard');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });
});

describe('two-step sign-in', () => {
  it('asks for the password first, then the code, and auto-submits 6 digits', async () => {
    const user = { id: '1', email: 'a@b.com', createdAt: new Date().toISOString(), passwordChangedAt: new Date().toISOString(), recoveryCodesRemaining: 8 };
    const verify = vi.fn(() => [200, { accessToken: 'tok', user }]);
    mockFetch({
      ...anonymous,
      'POST /api/auth/login': (body) => (body.password === 'right-password'
        ? [200, { mfaRequired: true, mfaToken: 'mfa-token-value-xxxxxxxx' }]
        : [401, { message: 'Incorrect email or password.' }]),
      'POST /api/auth/login/mfa': (body) => verify(body),
      'GET /api/account/activity?limit=100': [200, []],
      'GET /api/account/sessions': [200, []],
    });
    renderAt('/login');
    const u = userEvent.setup();

    await u.type(await screen.findByLabelText('Email'), 'a@b.com');
    await u.type(screen.getByLabelText('Password'), 'wrong');
    await u.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Incorrect email or password.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toBeInTheDocument();

    await u.clear(screen.getByLabelText('Password'));
    await u.type(screen.getByLabelText('Password'), 'right-password');
    await u.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('heading', { name: 'Two-factor authentication' })).toBeInTheDocument();

    // Pasting a full code fills all boxes and submits automatically.
    fireEvent.paste(screen.getByLabelText('Digit 1 of 6'), { clipboardData: { getData: () => '123 456' } });
    expect(await screen.findByRole('heading', { name: /Good (morning|afternoon|evening)/ })).toBeInTheDocument();
    expect(verify).toHaveBeenCalledWith({ mfaToken: 'mfa-token-value-xxxxxxxx', code: '123456' });
  });

  it('can switch to a recovery code', async () => {
    mockFetch({ ...anonymous, 'POST /api/auth/login': [200, { mfaRequired: true, mfaToken: 'x'.repeat(30) }] });
    renderAt('/login');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Email'), 'a@b.com');
    await u.type(screen.getByLabelText('Password'), 'pw');
    await u.click(screen.getByRole('button', { name: 'Continue' }));
    await u.click(await screen.findByRole('button', { name: /Use a recovery code/ }));
    expect(screen.getByLabelText('Recovery code')).toBeInTheDocument();
  });
});

describe('registration', () => {
  it('validates matching passwords and shows the password checklist', async () => {
    mockFetch(anonymous);
    renderAt('/register');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Email'), 'carol@b.com');
    await u.type(screen.getByLabelText('Password'), 'carol-pass');
    expect(screen.getByText("Doesn't contain your email")).toBeInTheDocument();
    await u.type(screen.getByLabelText('Confirm password'), 'different');
    await u.click(screen.getByRole('button', { name: /Continue/ }));
    expect(await screen.findByText("Passwords don't match")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith('/api/auth/register', expect.anything());
  });
});
