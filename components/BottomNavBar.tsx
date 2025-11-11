
import React, { useContext } from 'react';
import { DataContext } from '../App';
import { ShieldIcon, UsersIcon, AlertTriangleIcon, CalendarIcon } from './icons';

export const BottomNavBar: React.FC = () => {
    const { navigate, reviewItems } = useContext(DataContext);
    const reviewCount = reviewItems.length;

    const NavLink: React.FC<{ path: string; icon: React.ReactNode; text: string; isBadge?: boolean }> = ({ path, icon, text, isBadge }) => {
        const currentHash = window.location.hash || '#/';
        let isActive = false;

        if (path === '#/') {
            // Aktiv für Teams, Team-Detail und Match-Detail
            isActive = currentHash === '#/' || currentHash === '' || currentHash.startsWith('#/teams') || currentHash.startsWith('#/matches');
        } else {
            // Aktiv für Spieler/Review und deren Unterseiten
            isActive = currentHash.startsWith(path);
        }

        return (
            <button
                onClick={() => navigate(path)}
                className={`flex flex-col items-center justify-center w-full h-full pt-2 pb-1 text-xs font-medium transition-colors ${isActive ? 'text-primary-400' : 'text-slate-400 hover:text-primary-300'}`}
                aria-current={isActive ? 'page' : undefined}
            >
                <div className="relative">
                    {icon}
                    {isBadge && reviewCount > 0 && (
                         <span className="absolute -top-1 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-xs text-white ring-1 ring-slate-800">
                            {reviewCount}
                        </span>
                    )}
                </div>
                <span className="mt-1">{text}</span>
            </button>
        );
    }

    return (
        <footer className="fixed bottom-0 left-0 right-0 z-40 bg-slate-800/90 backdrop-blur-sm border-t border-slate-700 md:hidden">
            <div className="flex justify-around items-center h-16">
                 <NavLink path="#/" icon={<ShieldIcon className="h-6 w-6" />} text="Teams" />
                 <NavLink path="#/players" icon={<UsersIcon className="h-6 w-6" />} text="Players" />
                 <NavLink path="#/upcoming" icon={<CalendarIcon className="h-6 w-6" />} text="Fixtures" />
                 <NavLink path="#/review" icon={<AlertTriangleIcon className="h-6 w-6" />} text="Review" isBadge />
            </div>
        </footer>
    );
};