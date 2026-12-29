import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  User,
  RefreshCw,
  ShieldCheck,
  Settings,
  Info,
  LogOut,
  ChevronDown,
  Home,
  BarChart3,
  Users,
  ArrowLeftRight,
  ShoppingCart,
  Milk,
  X,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { APP_INFO } from '../config/appInfo';
import type { AppTab } from '../types/models';
import type { UpdateCheckResult } from '../services/appUpdate';
import { SyncStatusButton } from './SyncStatusButton';

interface CowMilkHeaderProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
  updateResult: UpdateCheckResult | null;
  onOpenProfile: () => void;
  onOpenAppUpdate: () => void;
  onOpenSecurity: () => void;
  onRequestLogout: () => void;
  isDashboard: boolean;
}

const PRIMARY_NAV: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'হোম', icon: Home },
  { id: 'reports', label: 'রিপোর্ট', icon: BarChart3 },
  { id: 'customers', label: 'গ্রাহক', icon: Users },
  { id: 'transactions', label: 'লেনদেন', icon: ArrowLeftRight },
  { id: 'info', label: 'তথ্য', icon: Info },
];

export const CowMilkHeader: React.FC<CowMilkHeaderProps> = ({
  activeTab,
  onNavigate,
  updateResult,
  onOpenProfile,
  onOpenAppUpdate,
  onOpenSecurity,
  onRequestLogout,
  isDashboard,
}) => {
  const { user, settings } = useBusiness();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const hasUpdate = Boolean(updateResult?.hasUpdate);
  const initials = (user?.displayName || settings.ownerName || 'PS').trim().slice(0, 2).toUpperCase();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const navigateFromDrawer = (tab: AppTab) => {
    setDrawerOpen(false);
    onNavigate(tab);
  };

  return (
    <>
      <header className="relative z-30 w-full bg-[#0B2C5D] text-white shadow-sm">
        {/* Top Blue Cow & Milk Banner — background art strictly scoped here */}
        <div className="relative bg-gradient-to-r from-[#0073E6] via-[#0B5EC7] to-[#08469F] dark:from-[#072B59] dark:via-[#0A3A78] dark:to-[#051E40]">
          {/* Background Cow & Milk Art Layer */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img
              src="/assets/cow_header_crop.png"
              alt=""
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[92%] sm:h-[96%] md:h-full w-auto max-w-[38%] sm:max-w-[30%] md:max-w-[28%] object-cover object-right opacity-90 sm:opacity-95 select-none"
              style={{
                WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,1) 42%, rgba(0,0,0,0) 100%)',
                maskImage: 'linear-gradient(to right, rgba(0,0,0,1) 42%, rgba(0,0,0,0) 100%)',
              }}
            />
            {/* Soft readability gradient so center brand text & hamburger pop crisply */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#004A99]/25 via-[#0B5EC7]/55 to-[#042859]/30 sm:via-[#0B5EC7]/20" />
            {/* Crisp SVG milk splash accent on bottom-right */}
            <svg
              viewBox="0 0 280 90"
              className="absolute right-0 bottom-0 h-14 sm:h-20 md:h-24 w-auto opacity-80"
              aria-hidden="true"
            >
              <path
                d="M40 90 C90 78, 120 55, 165 50 C195 46, 215 24, 240 16 C250 13, 258 30, 248 42 C258 38, 272 28, 280 22 L280 90 Z"
                fill="rgba(255,255,255,0.22)"
              />
              <path
                d="M95 90 C135 80, 170 66, 210 56 C235 50, 260 36, 280 28 L280 90 Z"
                fill="rgba(255,255,255,0.34)"
              />
              <circle cx="212" cy="22" r="4" fill="rgba(255,255,255,0.75)" />
              <circle cx="192" cy="36" r="2.5" fill="rgba(255,255,255,0.6)" />
              <circle cx="228" cy="10" r="2.5" fill="rgba(255,255,255,0.65)" />
            </svg>
          </div>

          {/* Main Header Content */}
          <div
            className={`relative max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2 ${
              isDashboard ? 'pt-3 pb-8 sm:pt-4 sm:pb-9 md:py-5' : 'py-3 md:py-3.5'
            }`}
          >
            {/* Left Zone: Hamburger Menu */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="মেনু খুলুন"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-black/20 hover:bg-black/30 backdrop-blur-[2px] text-white transition-colors shrink-0"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Center Zone: App Brand Title */}
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex flex-col items-center text-center min-w-0 px-2 py-0.5 rounded-xl bg-[#07489E]/35 sm:bg-transparent focus:outline-none"
            >
              <span className="text-[17px] sm:text-2xl md:text-[26px] font-bold tracking-tight leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)] whitespace-nowrap">
                {APP_INFO.appName}
              </span>
              <span className="flex items-center gap-1.5 sm:gap-2 mt-0.5">
                <span className="w-5 sm:w-10 h-[1.5px] bg-[#FFD644]/95 rounded-full" />
                <span className="text-[11px] sm:text-xs font-bold tracking-wide text-[#FFD644] drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] whitespace-nowrap">
                  {APP_INFO.developerName}
                </span>
                <span className="w-5 sm:w-10 h-[1.5px] bg-[#FFD644]/95 rounded-full" />
              </span>
              {isDashboard && (
                <span className="text-[11px] sm:text-xs text-white/95 font-medium mt-0.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)] whitespace-nowrap">
                  {APP_INFO.tagline}
                </span>
              )}
            </button>

            {/* Right Zone: Google Avatar + Profile Menu */}
            <div ref={menuRef} className="relative flex items-center gap-2 shrink-0">
            <div className="hidden lg:block">
              <SyncStatusButton compactOnHeader />
            </div>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              aria-label="প্রোফাইল মেনু খুলুন"
              className="relative flex items-center gap-1 rounded-full p-0.5 focus:outline-none focus:ring-2 focus:ring-[#FFD644]"
            >
              <span className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-white bg-[#0E4A8C] flex items-center justify-center overflow-hidden shadow-md">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-bold text-white tracking-wide">{initials}</span>
                )}
              </span>

              {/* Tiny Google G badge ONLY when signed in via Google */}
              {user && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-4 w-5 h-5 rounded-full bg-white shadow flex items-center justify-center text-[11px] font-extrabold text-[#4285F4] border border-[#E2E8F0]"
                >
                  G
                </span>
              )}

              {/* Red dot indicator on avatar ONLY when a genuine newer APK release exists */}
              {hasUpdate && (
                <span
                  aria-label="নতুন অ্যাপ আপডেট পাওয়া গেছে"
                  className="absolute top-0 right-3.5 w-3 h-3 rounded-full bg-[#EF4444] ring-2 ring-white"
                />
              )}

              <ChevronDown
                className={`w-4 h-4 text-white drop-shadow transition-transform ${
                  profileMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Profile Dropdown Menu */}
            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl bg-white dark:bg-[#111E2E] text-[#10253F] dark:text-[#EAF2FC] shadow-2xl border border-[#DCE7F5] dark:border-[#233954] py-1.5 overflow-hidden"
              >
                <div className="px-4 py-2.5 border-b border-[#EBF2FA] dark:border-[#1E334D]">
                  <p className="text-sm font-bold truncate">
                    {user?.displayName || settings.ownerName || 'লোকাল ব্যবহারকারী'}
                  </p>
                  <p className="text-[11px] text-[#56708E] dark:text-[#93ADC9] truncate">
                    {user?.email || 'অফলাইন (লোকাল মোড)'}
                  </p>
                </div>

                <MenuRow
                  icon={User}
                  label="আমার প্রোফাইল"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenProfile();
                  }}
                />
                <MenuRow
                  icon={RefreshCw}
                  label="অ্যাপ আপডেট"
                  badge={hasUpdate ? '1' : undefined}
                  highlighted={hasUpdate}
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenAppUpdate();
                  }}
                />
                <MenuRow
                  icon={ShieldCheck}
                  label="নিরাপত্তা ও গোপনীয়তা"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenSecurity();
                  }}
                />
                <MenuRow
                  icon={Settings}
                  label="সেটিংস"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onNavigate('settings');
                  }}
                />
                <MenuRow
                  icon={Info}
                  label="About App"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onNavigate('info');
                  }}
                />

                <div className="my-1 border-t border-[#EBF2FA] dark:border-[#1E334D]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onRequestLogout();
                  }}
                  className="w-full min-h-[44px] px-4 flex items-center gap-3 text-sm font-semibold text-[#D92D20] dark:text-[#FF7B72] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1919] transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>লগআউট</span>
                </button>
              </div>
            )}
            </div>
          </div>
        </div>

        {/* Desktop Sub-Nav Bar (Deep Navy Matching Reference Bottom Nav) */}
        <nav
          aria-label="প্রধান মেনু"
          className="hidden md:block relative z-10 bg-[#0B2C5D] dark:bg-[#071B3B] border-t border-white/10"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id || (item.id === 'customers' && activeTab === 'sales');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative px-4 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                      active
                        ? 'text-[#FFD644]'
                        : 'text-white/85 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {item.id === 'info' && hasUpdate && (
                      <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                    )}
                    {active && (
                      <span className="absolute inset-x-2 bottom-0 h-[3px] bg-[#FFD644] rounded-t-full" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 py-1.5">
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'expenses'
                    ? 'bg-white/20 text-[#FFD644]'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                বাজার খরচ
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'settings'
                    ? 'bg-white/20 text-[#FFD644]'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                সেটিংস
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Slide-Over Quick Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="মেনু বন্ধ করুন"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/45"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#0E1928] text-[#10253F] dark:text-[#EAF2FC] h-full shadow-2xl flex flex-col">
            <div className="bg-gradient-to-br from-[#0A6ED1] to-[#083B80] text-white p-5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg font-bold leading-tight">{APP_INFO.appName}</p>
                <p className="text-xs text-[#FFD644] font-semibold mt-0.5">{APP_INFO.developerName}</p>
                <p className="text-[11px] text-white/80 mt-2 truncate">
                  {user?.email || 'অফলাইন (লোকাল মোড)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="বন্ধ করুন"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-b border-[#EBF2FA] dark:border-[#1E334D] lg:hidden">
              <SyncStatusButton />
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              <DrawerLink icon={Home} label="হোম ড্যাশবোর্ড" active={activeTab === 'dashboard'} onClick={() => navigateFromDrawer('dashboard')} />
              <DrawerLink icon={Milk} label="দুধ বিক্রি ও গ্রাহক" active={activeTab === 'customers' || activeTab === 'sales'} onClick={() => navigateFromDrawer('customers')} />
              <DrawerLink icon={ShoppingCart} label="বাজার খরচ" active={activeTab === 'expenses'} onClick={() => navigateFromDrawer('expenses')} />
              <DrawerLink icon={BarChart3} label="রিপোর্ট" active={activeTab === 'reports'} onClick={() => navigateFromDrawer('reports')} />
              <DrawerLink icon={ArrowLeftRight} label="সকল লেনদেন" active={activeTab === 'transactions'} onClick={() => navigateFromDrawer('transactions')} />
              <DrawerLink icon={Settings} label="সেটিংস" active={activeTab === 'settings'} onClick={() => navigateFromDrawer('settings')} />
              <DrawerLink
                icon={Info}
                label="তথ্য ও About App"
                active={activeTab === 'info'}
                onClick={() => navigateFromDrawer('info')}
              />
              <DrawerLink
                icon={RefreshCw}
                label="অ্যাপ আপডেট"
                badge={hasUpdate ? '1' : undefined}
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenAppUpdate();
                }}
              />
              <DrawerLink
                icon={ShieldCheck}
                label="নিরাপত্তা ও গোপনীয়তা"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenSecurity();
                }}
              />
            </div>

            <div className="p-3 border-t border-[#EBF2FA] dark:border-[#1E334D] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onRequestLogout();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold text-[#D92D20] dark:text-[#FF7B72] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1919]"
              >
                <LogOut className="w-4 h-4" />
                লগআউট
              </button>
              <p className="text-[11px] text-center text-[#5E7692] dark:text-[#86A1BE]">
                Version {APP_INFO.version} (Build {APP_INFO.buildNumber})
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

interface MenuRowProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: string;
  highlighted?: boolean;
  onClick: () => void;
}

const MenuRow: React.FC<MenuRowProps> = ({ icon: Icon, label, badge, highlighted, onClick }) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={`w-full min-h-[44px] px-4 flex items-center justify-between gap-3 text-sm font-medium transition-colors ${
      highlighted
        ? 'bg-[#EAF3FF] dark:bg-[#193352] text-[#0A5EC7] dark:text-[#7FB8FF] font-semibold'
        : 'text-[#1A3350] dark:text-[#DCE8F6] hover:bg-[#F1F6FC] dark:hover:bg-[#182B42]'
    }`}
  >
    <span className="flex items-center gap-3">
      <Icon className="w-4 h-4 text-[#0A5EC7] dark:text-[#66AEFF] shrink-0" />
      <span>{label}</span>
    </span>
    {badge && (
      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#EF4444] text-white text-[11px] font-bold flex items-center justify-center">
        {badge}
      </span>
    )}
  </button>
);

const DrawerLink: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  badge?: string;
  onClick: () => void;
}> = ({ icon: Icon, label, active, badge, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
      active
        ? 'bg-[#E6F1FF] dark:bg-[#16304E] text-[#0A5EC7] dark:text-[#7FB8FF] font-semibold'
        : 'text-[#1E354F] dark:text-[#CFE0F4] hover:bg-[#F2F6FC] dark:hover:bg-[#16273B]'
    }`}
  >
    <span className="flex items-center gap-3">
      <Icon className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </span>
    {badge && (
      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#EF4444] text-white text-[11px] font-bold flex items-center justify-center">
        {badge}
      </span>
    )}
  </button>
);
