import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · SecureMERN` : 'SecureMERN · Secure sign-in with two-factor authentication';
  }, [title]);
}
