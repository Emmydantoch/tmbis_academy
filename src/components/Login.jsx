import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { EKSU_LOGO_URL } from '../constants/branding';

export default function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeoutNotice, setTimeoutNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    try {
      const msg = sessionStorage.getItem('session_timeout_message');
      if (msg) {
        setTimeoutNotice(msg);
        sessionStorage.removeItem('session_timeout_message');
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const header = document.querySelector('header');

    const handleScroll = () => {
      if (!header) return;
      if (window.scrollY > 20) {
        header.classList.add('bg-surface/90', 'backdrop-blur-md', 'shadow-xl');
      } else {
        header.classList.remove('bg-surface/90', 'backdrop-blur-md', 'shadow-xl');
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await api.post('auth/login/', {
        email: formData.email,
        password: formData.password,
      });

      // Store tokens + user info
      localStorage.setItem('access_token', response.data.access);
      localStorage.setItem('refresh_token', response.data.refresh);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('tmbis_last_active', String(Date.now()));

      // Check for saved post-login redirect path
      let savedRedirect = null;
      try {
        savedRedirect = sessionStorage.getItem('tmbis_post_login_redirect');
        sessionStorage.removeItem('tmbis_post_login_redirect');
      } catch {
        // ignore
      }

      // Redirect based on role
      const user = response.data.user;
      const justActivated = response.data.just_activated;

      if (user.is_staff || user.is_superuser || user.role === 'admin') {
        if (savedRedirect && savedRedirect.startsWith('/admin')) {
          navigate(savedRedirect);
        } else {
          navigate('/admin/dashboard');   // Admin Dashboard
        }
      } else if (justActivated || user.must_change_password) {
        navigate('/dashboard/change-password');  // First login — set password
      } else if (user.intake_access_only) {
        navigate('/dashboard/intake-information');
      } else {
        if (savedRedirect && (savedRedirect.startsWith('/dashboard') || savedRedirect.startsWith('/resources') || savedRedirect.startsWith('/library'))) {
          navigate(savedRedirect);
        } else {
          navigate('/dashboard');         // Student or lecturer dashboard
        }
      }

    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Invalid email or password. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-outline-variant/10 bg-surface transition-all duration-200 ease-in-out">
        <nav className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between gap-2 px-margin-mobile md:px-margin-desktop">
          <div className="flex min-w-0 items-center gap-2 sm:gap-base">
            <img
              src={EKSU_LOGO_URL}
              alt="EKSU Part Time logo"
              className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full object-cover"
            />
            <span className="truncate font-headline-lg text-lg sm:text-2xl md:text-headline-lg font-bold text-primary">
              EKSU Part Time
            </span>
          </div>

          <div className="hidden items-center gap-xl md:flex">
            <Link to="/" className="font-body-md text-body-md text-on-surface-variant transition-colors hover:text-primary">
              Home
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-md">
            <Link to="/" className="font-body-md text-sm text-on-surface-variant transition-colors hover:text-primary md:hidden">
              Home
            </Link>
            <Link to="/login" className="hidden font-body-md text-body-md text-on-surface-variant transition-colors hover:text-primary md:block">
              Login
            </Link>
            <Link to="/apply" className="rounded-lg bg-primary-fixed px-3 py-2 sm:px-md sm:py-sm text-sm sm:text-base font-bold text-on-primary transition-all hover:brightness-110">
              Enroll Now
            </Link>
          </div>
        </nav>
      </header>

      {/* Login Content */}
      <main className="flex min-h-[calc(100dvh-5rem)] items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-md">
          <div className="bg-surface-container-low rounded-2xl border border-outline-variant/30 p-5 sm:p-8 md:p-10 shadow-xl backdrop-blur-sm">
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
                <span className="material-symbols-outlined text-5xl text-primary">school</span>
              </div>
              <h1 className="font-headline-lg text-headline-lg font-bold text-primary">
                Welcome Back
              </h1>
              <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                Sign in with your email and password. First-time intake students should use “Set up your account” below with their roster email and JAMB number to receive a password setup link. Your JAMB number is not your password.
              </p>
            </div>

            {timeoutNotice && (
              <div className="mb-6 rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-sm text-amber-600 dark:text-amber-400 flex items-start gap-3 animate-in fade-in">
                <span className="material-symbols-outlined text-amber-500 shrink-0 text-xl">schedule</span>
                <span className="leading-snug">{timeoutNotice}</span>
              </div>
            )}

            {error && (
              <div className="mb-6 rounded-xl bg-error/10 border border-error/30 px-4 py-3 text-sm text-error">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="email">
                  Email Address or Matric Number
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    mail
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="text"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Email address or matric number"
                    required
                    className="w-full rounded-xl border border-outline bg-surface-container pl-11 py-4 text-on-surface placeholder-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-label-md text-label-md text-on-surface" htmlFor="password">
                  Password or Activation Token
                  </label>
                  <Link to="/forgot-password" className="font-label-md text-primary hover:underline transition-all">
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    lock
                  </span>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Password or activation token"
                    required
                    className="w-full rounded-xl border border-outline bg-surface-container pl-11 pr-12 py-4 text-on-surface placeholder-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <span className="material-symbols-outlined text-xl">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="mt-4 w-full rounded-xl bg-primary py-4 font-bold text-on-primary transition-all hover:brightness-110 active:scale-[0.985] disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <span className="material-symbols-outlined animate-spin">progress_activity</span>
                    Logging in...
                  </>
                ) : (
                  'Log In'
                )}
              </button>
            </form>

            {/* <div className="my-8 flex items-center gap-4">
              <div className="flex-1 border-t border-outline-variant"></div>
              <span className="font-body-sm text-on-surface-variant">OR</span>
              <div className="flex-1 border-t border-outline-variant"></div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button className="flex items-center justify-center gap-2 rounded-xl border border-outline py-3 hover:bg-surface-container transition-colors">
                <span className="material-symbols-outlined">g_mobiledata</span>
                <span className="font-body-md">Google</span>
              </button>
              <button className="flex items-center justify-center gap-2 rounded-xl border border-outline py-3 hover:bg-surface-container transition-colors">
                <span className="material-symbols-outlined">apple</span>
                <span className="font-body-md">Apple</span>
              </button>
            </div> */}

            <p className="mt-8 text-center font-body-md text-body-md text-on-surface-variant">
            New to EKSU Portal?{' '}
            <Link to="/apply" className="text-primary hover:underline font-medium">
              Enroll Now
            </Link>
            </p>
            <p className="mt-3 text-center text-sm text-on-surface-variant">
            Already on an approved EKSU Part-time intake roster?{' '}
            <Link to="/register/intake" className="font-medium text-primary hover:underline">
              Set up your account
            </Link>
            </p>
          </div>

          <p className="mt-8 text-center text-sm text-on-surface-variant/70">
            © 2026 EKSU Part Time Research Powered by TMBIS. All rights reserved. For enquires (+234) 816-376-5059.
          </p>
        </div>
      </main>
    </div>
  );
}