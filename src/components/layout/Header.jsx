import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Heart, MapPin, MessageCircle, Plus, Store } from 'lucide-react';
import { OPEN_LOCATION_PICKER } from '@/lib/locationPickerEvent';
import useFavorites from '@/hooks/useFavorites';
import useOwnerOverview from '@/hooks/useOwnerOverview';
import { useAuth } from '@/lib/AuthContext';
import { useTheme } from '@/lib/ThemeContext';

export default function Header() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // the picker lives on the home page: open it there, or go there and open it
  const openLocationPicker = () => {
    if (pathname === '/') window.dispatchEvent(new Event(OPEN_LOCATION_PICKER));
    else navigate('/?picker=1');
  };
  const { isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const { favorites } = useFavorites();
  const favoritesCount = Object.keys(favorites).length;
  const { hasApproved, unseen } = useOwnerOverview();

  return (
    <div className="sticky top-0 bg-card border-border border-b z-30 py-2">
      <div className="px-4 max-w-6xl mx-auto flex items-center justify-between">
        {/* Logo - Clickable to go home */}
        <button
          onClick={() => navigate('/')}
          className="whitespace-nowrap text-right font-bold text-xl text-primary sm:text-2xl hover:opacity-80 transition-opacity cursor-pointer"
          title="חזור לבית"
          aria-label="מה יש פה - חזור לבית"
        >
          מה יש פה?
        </button>

        {/* Action Buttons */}
        <div className="flex items-center gap-0.5 sm:gap-1">
          {/* Business owners: the landing page, or their own page once approved */}
          <button
            onClick={() => navigate(hasApproved ? '/my-business' : '/for-business')}
            className={`relative min-h-11 items-center gap-1.5 justify-center rounded-full border border-border text-sm font-medium text-foreground hover:bg-secondary transition-colors ${hasApproved ? 'flex w-11 sm:w-auto sm:px-4' : 'hidden px-4 sm:flex'}`}
            title={hasApproved ? 'העסקים שלי' : 'בעל עסק?'}
            aria-label={hasApproved ? 'העסקים שלי' : 'בעל עסק'}
          >
            <Store size={16} />
            <span className={hasApproved ? 'hidden sm:inline' : ''}>{hasApproved ? 'העסקים שלי' : 'בעל עסק'}</span>
            {unseen > 0 && (
              <span className="absolute -top-1 -left-1 h-3 w-3 rounded-full bg-amber-500 ring-2 ring-card" aria-label={`${unseen} עדכונים חדשים`} />
            )}
          </button>
          <button
            onClick={openLocationPicker}
            className="flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
            title="בחר מיקום ומרחק"
            aria-label="בחר מיקום ומרחק"
          >
            <MapPin size={22} />
          </button>
          <button
            onClick={() => navigate('/community-chat')}
            className="flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
            title="צ׳אט קהילה"
            aria-label="צ׳אט קהילה"
            aria-current={pathname === '/community-chat' ? 'page' : undefined}
          >
            <MessageCircle size={22} />
          </button>
          <button
            onClick={() => navigate(isAuthenticated ? '/contribute' : '/login')}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90"
            title="הוסף מקום"
            aria-label="הוסף מקום"
          >
            <Plus size={22} />
          </button>
          <button
            onClick={() => navigate('/favorites')}
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
            title="מועדפים"
            aria-label={favoritesCount > 0 ? `מועדפים (${favoritesCount})` : 'מועדפים'}
            aria-current={pathname === '/favorites' ? 'page' : undefined}
          >
            <Heart size={22} />
            {favoritesCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">
                {favoritesCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
