import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import NavigationIcon from './NavigationIcon';
import ProfileAvatarMenu from './ProfileAvatarMenu';
import api from '../api/axios';

export default function DashboardLayout() {
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
  const accountEmail = profile?.email?.toLowerCase().endsWith('@students.tmbis.invalid')
    ? ''
    : profile?.email;
  const userName = profile?.full_name || fullName || accountEmail?.split('@')[0] || 'Student';
  const studentDetails = [profile?.department, profile?.level].filter(Boolean).join(' · ');
  const avatarUrl = profile?.avatar || profile?.profile_picture || profile?.avatar_url || null;
  const isAdmin =
    profile?.is_admin === true ||
    profile?.is_staff === true ||
    profile?.role === 'admin' ||
    profile?.role === 'superuser';
  const userRole =
    profile?.role === 'lecturer' || profile?.role === 'teacher' || profile?.role === 'instructor'
      ? 'lecturer'
      : 'student';
  const isPaymentRestricted = paymentStatus?.restricted === true;
  const isIntakeInformationOnly = typeof paymentStatus?.intake_access_only === 'boolean'
    ? paymentStatus.intake_access_only
    : profile?.intake_access_only === true;
  const mustChangePassword = Boolean(profile?.must_change_password);
  const allowedRestrictedPaths = [
    '/dashboard/intake-information',
    '/dashboard/payment',
    '/dashboard/receipts',
    '/dashboard/profile',
    '/dashboard/change-password',
  ];
  const showIntakeRestriction =
    isIntakeInformationOnly && !allowedRestrictedPaths.includes(location.pathname);
  const showPaymentRestriction =
    isPaymentRestricted && !allowedRestrictedPaths.includes(location.pathname);

  useEffect(() => {
    if (mustChangePassword && location.pathname !== '/dashboard/change-password') {
      navigate('/dashboard/change-password', { replace: true });
    }
  }, [mustChangePassword, location.pathname, navigate]);

  useEffect(() => {
    // ── Auth Guard: redirect to login if no valid session exists ──
    const accessToken = localStorage.getItem('access_token');
    const raw = localStorage.getItem('user');

    if (!accessToken || accessToken === 'null' || accessToken === 'undefined' || !raw) {
      navigate('/login');
      return;
    }

    try {
      JSON.parse(raw);
    } catch {
      // Corrupted user data → force re-login
      navigate('/login');
    }
  }, [navigate]);

  useEffect(() => {
    if (
      userRole !== 'student' ||
      isAdmin ||
      !localStorage.getItem('access_token')
    ) {
      return undefined;
    }

    let active = true;
    const refreshPaymentStatus = () => {
      api.get('payments/status/')
        .then(({ data }) => {
          if (active) setPaymentStatus(data);
        })
        .catch((requestError) => {
          console.error('Failed to refresh semester payment status:', requestError);
        });
    };

    const initialFetch = window.setTimeout(refreshPaymentStatus, 0);
    const intervalId = window.setInterval(refreshPaymentStatus, 60000);
    return () => {
      active = false;
      window.clearTimeout(initialFetch);
      window.clearInterval(intervalId);
    };
  }, [isAdmin, userRole]);

  useEffect(() => {
    const handleProfileUpdated = (event) => {
      setProfile((currentProfile) => ({ ...currentProfile, ...event.detail }));
    };
    window.addEventListener('profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('profile-updated', handleProfileUpdated);
  }, []);

  const handleLogout = () => {
    // ── Clear all auth keys (matching exactly what Login.jsx saves) ──
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Student navigation items
  const studentNavItems = [
    { to: '/dashboard', icon: 'dashboard', label: 'Dashboard', exact: true },
    { to: '/', icon: 'home', label: 'Home' },
    { to: '/dashboard/faculty', icon: 'group', label: 'Faculty' },
    { to: '/dashboard/library', icon: 'library_books', label: 'Library' },
    { to: '/dashboard/registration', icon: 'assignment_add', label: 'Course Registration' },
    { to: '/dashboard/live-session', icon: 'videocam', label: 'Live Sessions' },
    { to: '/dashboard/exams', icon: 'quiz', label: 'Exams & Tests' },
    { to: '/dashboard/payment', icon: 'account_balance_wallet', label: 'Payments' },
    { to: '/dashboard/receipts', icon: 'receipt_long', label: 'Receipts' },
    { to: '/dashboard/resources', icon: 'article', label: 'Resources' },
    { to: '/dashboard/journals', icon: 'menu_book', label: 'Open Journals' },
    { to: '/dashboard/study-studio', icon: 'auto_awesome', label: 'Study Studio' },
  ];

  // Lecturer navigation items
  const lecturerNavItems = [
    { to: '/dashboard', icon: 'dashboard', label: 'Dashboard', exact: true },
    { to: '/dashboard/my-courses', icon: 'school', label: 'My Courses' },
    { to: '/dashboard/schedule', icon: 'calendar_month', label: 'Schedule' },
    { to: '/dashboard/exams', icon: 'quiz', label: 'Exams & Tests' },
    { to: '/dashboard/grades', icon: 'grade', label: 'Grades' },
    { to: '/dashboard/live-session', icon: 'videocam', label: 'Live Sessions' },
    { to: '/dashboard/library', icon: 'library_books', label: 'Library' },
    { to: '/dashboard/journals', icon: 'menu_book', label: 'Open Journals' },
    { to: '/dashboard/study-studio', icon: 'auto_awesome', label: 'Study Studio' },
  ];

  const intakeNavItems = [
    { to: '/dashboard/intake-information', icon: 'campaign', label: 'Intake Information' },
    { to: '/dashboard/payment', icon: 'account_balance_wallet', label: 'Payments' },
    { to: '/dashboard/receipts', icon: 'receipt_long', label: 'Receipts' },
    { to: '/dashboard/profile', icon: 'account_circle', label: 'Profile' },
  ];

  const navItems = userRole === 'lecturer' ? lecturerNavItems : studentNavItems;
  const visibleNavItems = mustChangePassword
    ? [{ to: '/dashboard/change-password', icon: 'lock_reset', label: 'Set Password', exact: true }]
    : isIntakeInformationOnly
    ? intakeNavItems
    : isPaymentRestricted
    ? studentNavItems.filter(
        (item) =>
          item.exact ||
          item.to === '/dashboard/payment' ||
          item.to === '/dashboard/receipts'
      )
    : navItems;

  const isActive = (item) => {
    if (item.exact) {
      return location.pathname === item.to;
    }
    return location.pathname.startsWith(item.to) && item.to !== '/';
  };

  return (
    <div className="min-h-screen bg-background text-on-surface flex">
      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <nav
        className={`${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 fixed left-0 top-0 z-40 md:z-20 flex flex-col h-dvh w-64 max-w-[85vw] bg-surface-container-low border-r border-outline-variant p-4 transition-transform duration-300`}
      >
        {/* User Profile Section */}
        <div className="mb-8 mt-6 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-primary mb-4 flex items-center justify-center bg-surface-container-low">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl font-bold text-primary">
                {userName.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </span>
            )}
          </div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-primary">
            Welcome, {userName}
          </h2>
          <p className="text-on-surface-variant text-sm mt-1">
            {studentDetails || (userRole === 'lecturer' ? 'Lecturer' : 'Student')}
          </p>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 flex flex-col gap-1 overflow-y-auto">
          {visibleNavItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive(item)
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <NavigationIcon name={item.icon} />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}

          {/* Admin Settings — only for admins */}
          {isAdmin && (
            <Link
              to="/admin/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <NavigationIcon name="admin_panel_settings" />
              <span className="font-medium">Admin Panel</span>
            </Link>
          )}
        </div>

        {/* Footer Links */}
        <div className="mt-auto pt-6 border-t border-outline-variant space-y-1">
          <Link
            to="/dashboard/change-password"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              location.pathname === '/dashboard/change-password'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <NavigationIcon name="lock_reset" />
            <span className="font-medium">Change Password</span>
          </Link>
          {!isIntakeInformationOnly && (
            <Link
              to="/dashboard/contact"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                location.pathname === '/dashboard/contact'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <NavigationIcon name="contact_support" />
              <span className="font-medium">Support</span>
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-on-surface-variant hover:bg-surface-container hover:text-on-surface w-full text-left"
          >
            <NavigationIcon name="logout" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 md:ml-64">
        {/* Top Header */}
        <header className="h-16 bg-surface-container-low border-b border-outline-variant sticky top-0 z-10 flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6">
          <div className="flex-1 min-w-0 flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              aria-label="Toggle navigation menu"
              className="md:hidden shrink-0 p-2 rounded-full hover:bg-surface-container"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <h1 className="truncate font-headline-md text-base sm:text-xl md:text-headline-md font-bold text-primary">
              EKSU  Part Time Dashboard
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            {!isIntakeInformationOnly && (
            <div className="relative hidden md:block">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
                search
              </span>
              <input
                type="text"
                placeholder="Search courses..."
                className="pl-10 pr-4 py-2 w-48 lg:w-72 bg-surface-container-lowest border border-outline-variant rounded-full focus:outline-none focus:border-primary"
              />
            </div>
            )}

            <NotificationBell />

            <ProfileAvatarMenu
              profile={profile}
              onProfileUpdate={setProfile}
              avatarClassName="h-8 w-8"
            />
          </div>
        </header>

        {/* Child Page Content */}
        <main>
          {showIntakeRestriction ? (
            <section className="mx-auto my-10 max-w-3xl rounded-3xl border border-primary/30 bg-primary/5 p-6 sm:p-10">
              <div className="mb-4 flex items-center gap-3 text-primary">
                <span className="material-symbols-outlined text-3xl">campaign</span>
                <h2 className="text-2xl font-bold">Intake information access</h2>
              </div>
              <p className="mb-6 text-on-surface">
                Before completing the required payments, this account is limited to
                intake notices, profile and password settings, and payment information.
              </p>
              <Link
                to="/dashboard/intake-information"
                className="inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary hover:opacity-90"
              >
                View intake information
              </Link>
            </section>
          ) : showPaymentRestriction ? (
            <section className="mx-auto my-10 max-w-3xl rounded-3xl border border-error/40 bg-error/10 p-6 sm:p-10">
              <div className="mb-4 flex items-center gap-3 text-error">
                <span className="material-symbols-outlined text-3xl">lock</span>
                <h2 className="text-2xl font-bold">Semester access restricted</h2>
              </div>
              <p className="mb-5 text-on-surface">
                Complete both tuition installments and pay the semester exam fee
                to restore your dashboard access.
              </p>
              {paymentStatus && (
                <ul className="mb-6 space-y-2 text-on-surface-variant">
                  <li>
                    Tuition remaining:{' '}
                    {`₦${Math.max(
                      0,
                      Number(paymentStatus.tuition_fee) -
                        Number(paymentStatus.tuition_paid)
                    ).toLocaleString('en-NG')}`}
                  </li>
                  <li>
                    Exam fee: {paymentStatus.exam_fee_paid ? 'Paid' : '₦15,000 unpaid'}
                  </li>
                  {paymentStatus.first_exam_at && (
                    <li>
                      First exam: {paymentStatus.first_exam} —{' '}
                      {new Date(paymentStatus.first_exam_at).toLocaleString()}
                    </li>
                  )}
                </ul>
              )}
              <Link
                to="/dashboard/payment"
                className="inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary hover:opacity-90"
              >
                Make a payment
              </Link>
            </section>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
