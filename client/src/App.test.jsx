import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from './lib/auth';
import { AppRoutes } from './App';

function mockFetch(routes) {
  globalThis.fetch = vi.fn(async (url, init = {}) => {
    const key = `${init.method || 'GET'} ${url}`;
    const [status, body] = routes[key] || [404, { message: 'Not found' }];
    return { ok: status < 400, status, json: async () => body };
  });
}

function renderAt(path) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  );
}

afterEach(cleanup);

describe('routing & auth', () => {
  it('redirects anonymous users from the dashboard to sign in', async () => {
    mockFetch({ 'POST /api/auth/refresh': [401, { message: 'No session' }], 'GET /api/health': [200, { features: {} }] });
    renderAt('/dashboard');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.queryByText('Forgot password?')).not.toBeInTheDocument();
  });

  it('shows the server error message when sign-in fails', async () => {
    mockFetch({
      'POST /api/auth/refresh': [401, {}],
      'GET /api/health': [200, { features: { passwordReset: true } }],
      'POST /api/auth/login': [401, { message: 'Invalid email, password or authentication code' }],
    });
    renderAt('/login');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'a@b.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.type(screen.getByLabelText('Authentication code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email, password or authentication code');
    expect(screen.getByText('Forgot password?')).toBeInTheDocument();
  });

  it('validates matching passwords on registration', async () => {
    mockFetch({ 'POST /api/auth/refresh': [401, {}], 'GET /api/health': [200, { features: {} }] });
    renderAt('/register');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'a@b.com');
    await user.type(screen.getByLabelText('Password'), 'Correct-Horse-Battery-9');
    await user.type(screen.getByLabelText('Confirm password'), 'different-one-123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith('/api/auth/register', expect.anything());
  });
});
