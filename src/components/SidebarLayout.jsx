import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import NavigationIcon from './NavigationIcon';
import ProfileAvatarMenu from './ProfileAvatarMenu';
import { EKSU_LOGO_URL } from '../constants/branding';

export default function SidebarLayout({
    title = 'EKSU Part Time',
    subtitle = 'Learning Portal',
    navItems = [],
    footerItems = [],
    headerTitle = 'Dashboard',
    logo = localStorage.getItem('tmbis-institution-logo') || EKSU_LOGO_URL,
    children,
    headerActions = null,
    showSearch = false,
    searchPlaceholder = 'Search...',
}) {
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [profile, setProfile] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            return null;
        }
    });
    const displayTitle = localStorage.getItem('tmbis-platform-name') || title;

    useEffect(() => {
        const handleProfileUpdated = (event) => {
            setProfile((currentProfile) => ({ ...currentProfile, ...event.detail }));
        };
        window.addEventListener('profile-updated', handleProfileUpdated);
        return () => window.removeEventListener('profile-updated', handleProfileUpdated);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
    <div className="min-h-screen bg-background text-on-surface flex">
        {mobileMenuOpen && (
            <div
                className="fixed inset-0 z-30 bg-black/50 md:hidden"
                onClick={() => setMobileMenuOpen(false)}
            />
        )}

        <nav className={`${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed left-0 top-0 z-40 flex w-64 max-w-[85vw] flex-col h-dvh bg-surface-container-low border-r border-outline-variant p-4 transition-transform duration-300`}>
        <div className="mb-8 px-2">
            <div className="flex items-center gap-3">
                {logo && (
                    <img src={logo} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-surface object-contain p-1" />
                )}
                <h1 className="font-headline-lg text-lg sm:text-xl font-bold text-primary truncate">{displayTitle}</h1>
            </div>
            <p className="text-on-surface-variant text-sm">{subtitle}</p>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto">
            {navItems.filter((item) => item.to).map((item) => {
            const isActive = item.active || (item.to && location.pathname === item.to);
            return (
                <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition-all ${
                    isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
                >
                <NavigationIcon name={item.icon} />
                <span className="font-medium">{item.label}</span>
                </Link>
            );
            })}
        </div>

        <div className="mt-auto space-y-1 border-t border-outline-variant pt-6">
            {footerItems.filter((item) => item.to).map((item) => (
                <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-on-surface-variant transition-all hover:bg-surface-container hover:text-on-surface"
                >
                <NavigationIcon name={item.icon} />
                <span className="font-medium">{item.label}</span>
                </Link>
            ))}
            <button
                type="button"
                onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-on-surface-variant transition-all hover:bg-surface-container hover:text-on-surface"
            >
                <NavigationIcon name="logout" />
                <span className="font-medium">Logout</span>
            </button>
        </div>
        </nav>

        <div className="flex-1 min-w-0 md:ml-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-2 sm:gap-4 border-b border-outline-variant bg-surface px-3 sm:px-6">
            <div className="flex flex-1 min-w-0 items-center gap-2 sm:gap-4">
            <button
                type="button"
                aria-label="Open navigation menu"
                className="shrink-0 rounded-full p-2 hover:bg-surface-container md:hidden"
                onClick={() => setMobileMenuOpen(true)}
            >
                <span className="material-symbols-outlined">menu</span>
            </button>
            <h1 className="truncate font-headline-md text-base sm:text-xl md:text-headline-md font-bold text-primary">{headerTitle}</h1>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            {showSearch && (
                <div className="relative hidden lg:block">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    search
                </span>
                <input
                    type="text"
                    placeholder={searchPlaceholder}
                    className="w-56 xl:w-72 rounded-full border border-outline-variant bg-surface-container-lowest py-2 pl-10 pr-4 focus:border-primary focus:outline-none"
                />
                </div>
            )}

            {headerActions}

            <NotificationBell />

            <ProfileAvatarMenu profile={profile} onProfileUpdate={setProfile} />
            </div>
        </header>

        <main>{children}</main>
        </div>
    </div>
    );
}
