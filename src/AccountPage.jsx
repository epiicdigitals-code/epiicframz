import { useEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';

async function accountRequest(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `The account service returned ${response.status}.`);
  }
  return payload;
}

function AccountPage() {
  const googleButton = useRef(null);
  const [user, setUser] = useState(null);
  const [googleClientId, setGoogleClientId] = useState('');
  const [authChecked, setAuthChecked] = useState(false);
  const [googleConfigChecked, setGoogleConfigChecked] = useState(false);
  const [googleConfigError, setGoogleConfigError] = useState('');
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    accountRequest('/api/auth/session')
      .then((session) => {
        if (active && session.authenticated) setUser(session.user);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    accountRequest('/api/auth/config')
      .then((config) => {
        if (active) setGoogleClientId(config.clientId);
      })
      .catch((requestError) => {
        if (active) setGoogleConfigError(requestError.message);
      })
      .finally(() => {
        if (active) setGoogleConfigChecked(true);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authChecked || !googleConfigChecked || user) return undefined;
    if (!googleClientId) {
      setError(googleConfigError || 'Google sign-in is not configured. Set GOOGLE_CLIENT_ID on the API server.');
      return undefined;
    }

    let active = true;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (!active) return;
      if (!window.google?.accounts?.id || !googleButton.current) {
        setError('Google sign-in could not be loaded. Please refresh and try again.');
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (credentialResponse) => {
          if (!credentialResponse.credential) {
            setError('Google did not return a sign-in credential. Please try again.');
            return;
          }
          setError('');
          try {
            const session = await accountRequest('/api/auth/google', {
              method: 'POST',
              body: JSON.stringify({ credential: credentialResponse.credential }),
            });
            if (active) setUser(session.user);
          } catch (requestError) {
            if (active) setError(requestError.message);
          }
        },
      });
      window.google.accounts.id.renderButton(googleButton.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: 320,
      });
    };
    script.onerror = () => {
      if (active) setError('Google sign-in could not be loaded. Check your connection and try again.');
    };
    document.head.appendChild(script);

    return () => {
      active = false;
      script.remove();
    };
  }, [authChecked, googleConfigChecked, googleClientId, googleConfigError, user]);

  async function signOut() {
    setSigningOut(true);
    setError('');
    try {
      await accountRequest('/api/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main className="customer-account-page">
      <section className="customer-account-card">
        <a className="admin-login-logo" href="/" aria-label="EpicFramez home">
          <img src="/epicframe-logo.webp" alt="EpicFramez" />
        </a>
        {user ? (
          <>
            <p className="admin-eyebrow">YOUR ACCOUNT</p>
            <h1>Welcome</h1>
            <div className="customer-account-profile">
              {user.picture && <img src={user.picture} alt="" referrerPolicy="no-referrer" />}
              <div><strong>{user.name}</strong><span>{user.email}</span></div>
            </div>
            <button className="admin-primary-button customer-sign-out" type="button" onClick={signOut} disabled={signingOut}>
              <LogOut size={15} /> {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </>
        ) : (
          <>
            <p className="admin-eyebrow">EPICFRAMEZ ACCOUNT</p>
            <h1>Sign in</h1>
            <p className="admin-login-copy">Sign in with your Google account to continue to EpicFramez.</p>
            {!authChecked || !googleConfigChecked ? (
              <p className="customer-account-status" role="status">Checking your sign-in…</p>
            ) : (
              <div className="customer-google-button" ref={googleButton} />
            )}
          </>
        )}
        {error && <p className="admin-form-error customer-account-error" role="alert">{error}</p>}
        <a className="admin-back-link" href="/">← Back to store</a>
      </section>
    </main>
  );
}

export default AccountPage;
