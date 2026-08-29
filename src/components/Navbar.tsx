import React from 'react';
import { Sparkles, LogOut, PlusCircle, ShieldCheck, Database } from 'lucide-react';
import { User } from 'firebase/auth';

interface NavbarProps {
  user: User | null;
  onSignOut: () => void;
  onNewEntry: () => void;
  isSaving?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  onSignOut,
  onNewEntry,
  isSaving,
}) => {
  return (
    <header
      id="main-navbar"
      className="w-full bg-[#0D0D0D] border-b border-[#262626] text-[#E5E5E5] px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-30 select-none shadow-md backdrop-blur-md"
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#C5A059] via-[#E8D8A6] to-[#8C6D32] flex items-center justify-center text-[#0D0D0D] font-bold shadow-[0_0_12px_rgba(197,160,89,0.25)] border border-[#C5A059]/40">
          <Sparkles className="w-5 h-5 text-[#0D0D0D]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-cinzel font-bold text-base tracking-wider text-[#E8D8A6]">
              ReflectAI
            </span>
            <span className="text-[10px] uppercase font-semibold tracking-wider bg-[#1A1A1A] text-[#C5A059] px-1.5 py-0.5 rounded border border-[#333333]">
              Gemini 3.6
            </span>
          </div>
          <p className="text-[11px] text-[#888888] hidden sm:block font-serif-display italic tracking-wide">
            Private Journal &amp; Reflection Assistant
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {user ? (
          <>
            <div className="hidden md:flex items-center gap-2 text-xs text-[#A3A3A3] border border-[#262626] rounded-full px-3 py-1 bg-[#141414]">
              <Database className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Firestore Isolated</span>
              {isSaving && (
                <span className="w-2 h-2 rounded-full bg-[#C5A059] animate-pulse ml-1" />
              )}
            </div>

            <button
              id="new-entry-btn"
              onClick={onNewEntry}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold bg-[#C5A059] hover:bg-[#D4AF37] text-[#0D0D0D] rounded-lg transition-all shadow-[0_0_15px_rgba(197,160,89,0.2)] border border-[#C5A059] cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#0D0D0D]" />
              <span className="hidden sm:inline">New Reflection</span>
              <span className="sm:hidden">New</span>
            </button>

            <div className="flex items-center gap-2 pl-2 border-l border-[#262626]">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User Avatar'}
                  className="w-8 h-8 rounded-full border border-[#C5A059]/40 object-cover shadow-xs"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#1A1A1A] border border-[#C5A059]/40 flex items-center justify-center text-xs font-semibold text-[#C5A059]">
                  {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                </div>
              )}
              <div className="hidden lg:block text-left">
                <p className="text-xs font-medium text-[#E5E5E5] truncate max-w-[140px]">
                  {user.displayName || 'User'}
                </p>
                <p className="text-[10px] text-[#777777] truncate max-w-[140px]">
                  {user.email}
                </p>
              </div>
              <button
                id="sign-out-btn"
                onClick={onSignOut}
                title="Sign Out"
                className="p-1.5 text-[#888888] hover:text-rose-400 hover:bg-[#1A1A1A] rounded-lg transition-colors ml-1 cursor-pointer border border-transparent hover:border-[#333333]"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#A3A3A3] bg-[#141414] px-3 py-1.5 rounded-full border border-[#262626]">
            <ShieldCheck className="w-4 h-4 text-[#C5A059]" />
            <span>Secure Google Sign-In</span>
          </div>
        )}
      </div>
    </header>
  );
};
