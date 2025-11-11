import React, { useContext, useState, useRef, useEffect } from 'react';
import { DataContext } from '../App';
import { UploadIcon, UsersIcon, ShieldIcon, AlertTriangleIcon, TableIcon, DatabaseIcon, DownloadIcon, SearchIcon, CalendarIcon, MoreVerticalIcon, DartsIcon } from './icons';

interface HeaderProps {
    onUploadMatchesClick: () => void;
    onUpdateTableClick: () => void;
    onUploadFixturesClick: () => void;
    reviewCount: number;
    onImport: () => void;
    onExport: () => void;
    onSearchClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onUploadMatchesClick, onUpdateTableClick, reviewCount, onImport, onExport, onSearchClick, onUploadFixturesClick }) => {
    const { navigate } = useContext(DataContext);
    const [isUploadMenuOpen, setIsUploadMenuOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const uploadMenuRef = useRef<HTMLDivElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (uploadMenuRef.current && !uploadMenuRef.current.contains(event.target as Node)) {
                setIsUploadMenuOpen(false);
            }
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
                setIsMobileMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);


    const NavLink: React.FC<{ path: string; icon: React.ReactNode; text: string; isBadge?: boolean }> = ({ path, icon, text, isBadge }) => {
        const currentHash = window.location.hash || '#/';
        const isActive = currentHash.startsWith(path);
        if (path === '#/' && (currentHash.startsWith('#/teams') || currentHash.startsWith('#/matches'))) {
             // Special case for Teams to be active on detail pages
        } else if (path === '#/' && currentHash !== '#/') {
            return (
                 <button onClick={() => navigate(path)} className={`relative flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors text-slate-300 hover:bg-slate-700 hover:text-white`}>
                    {icon}
                    <span className="ml-3">{text}</span>
                </button>
            )
        }

        return (
            <button onClick={() => navigate(path)} className={`relative flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}`}>
                {icon}
                <span className="ml-3">{text}</span>
                {isBadge && reviewCount > 0 && (
                     <span className="absolute top-0 right-0 -mt-1 -mr-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-xs text-white ring-2 ring-slate-800">
                        {reviewCount}
                    </span>
                )}
            </button>
        );
    }

    return (
        <header className="bg-slate-800/80 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    <div className="flex items-center">
                        <button onClick={() => navigate('#/')} className="flex-shrink-0 flex items-center text-white">
                            <DartsIcon className="h-8 w-8" />
                            <span className="ml-3 text-xl font-bold">TDSV</span>
                        </button>
                        <div className="hidden md:ml-6 md:flex md:items-center">
                            <nav className="flex items-baseline space-x-4">
                                <NavLink path="#/" icon={<ShieldIcon className="h-5 w-5" />} text="Teams" />
                                <NavLink path="#/players" icon={<UsersIcon className="h-5 w-5" />} text="Players" />
                                <NavLink path="#/upcoming" icon={<CalendarIcon className="h-5 w-5" />} text="Fixtures" />
                                <NavLink path="#/review" icon={<AlertTriangleIcon className="h-5 w-5" />} text="Review" isBadge />
                            </nav>
                             <div className="relative ml-4">
                                <button
                                    onClick={onSearchClick}
                                    type="button"
                                    className="flex items-center w-full text-left text-sm text-slate-400 bg-slate-900/50 hover:bg-slate-700/50 rounded-md border border-slate-700 pl-3 pr-2 py-1.5 transition-colors"
                                    title="Search (⌘K or /)"
                                >
                                    <SearchIcon className="h-4 w-4 mr-2 flex-shrink-0" />
                                    <span className="flex-auto">Search...</span>
                                    <kbd className="ml-4 text-xs font-sans text-slate-500 hidden lg:inline-block">
                                        <abbr title="Command" className="no-underline">⌘</abbr>K
                                    </kbd>
                                </button>
                            </div>
                        </div>
                    </div>
                    {/* Desktop Buttons */}
                    <div className="hidden md:flex items-center space-x-2 sm:space-x-3">
                         <div className="inline-flex items-center rounded-md border border-slate-600 bg-slate-700/50 shadow-sm">
                            <button
                                onClick={onImport}
                                type="button"
                                className="relative inline-flex items-center rounded-l-md px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 focus:z-10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-800"
                                title="Import All Data from File"
                            >
                                <DatabaseIcon className="h-5 w-5" />
                            </button>
                            <button
                                onClick={onExport}
                                type="button"
                                className="relative -ml-px inline-flex items-center rounded-r-md border-l border-slate-600 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 focus:z-10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-800"
                                title="Export All Data to File"
                            >
                                <DownloadIcon className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="relative" ref={uploadMenuRef}>
                            <button
                                onClick={() => setIsUploadMenuOpen(prev => !prev)}
                                type="button"
                                className="inline-flex items-center rounded-md border border-transparent bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-800"
                            >
                                <UploadIcon className="mr-2 -ml-1 h-5 w-5" />
                                <span>Upload</span>
                                <svg className={`-mr-1 ml-2 h-5 w-5 transform transition-transform duration-200 ${isUploadMenuOpen ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>

                            {isUploadMenuOpen && (
                                <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-slate-700 ring-1 ring-black ring-opacity-5 focus:outline-none z-50 animate-fade-in-down">
                                    <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                                        <button
                                            onClick={() => { onUploadMatchesClick(); setIsUploadMenuOpen(false); }}
                                            className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
                                            role="menuitem"
                                        >
                                            <UploadIcon className="mr-3 h-5 w-5" />
                                            <span>Match Results</span>
                                        </button>
                                        <button
                                            onClick={() => { onUploadFixturesClick(); setIsUploadMenuOpen(false); }}
                                            className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
                                            role="menuitem"
                                        >
                                            <CalendarIcon className="mr-3 h-5 w-5" />
                                            <span>Upcoming Fixtures</span>
                                        </button>
                                        <div className="border-t border-slate-600 my-1"></div>
                                        <button
                                            onClick={() => { onUpdateTableClick(); setIsUploadMenuOpen(false); }}
                                            className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
                                            role="menuitem"
                                        >
                                            <TableIcon className="mr-3 h-5 w-5" />
                                            <span>League Table</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    {/* Mobile Buttons */}
                    <div className="flex items-center space-x-2 md:hidden">
                        <button
                            onClick={onSearchClick}
                            type="button"
                            className="inline-flex items-center justify-center rounded-md p-2 text-slate-300 hover:bg-slate-700"
                            title="Search"
                        >
                            <SearchIcon className="h-5 w-5" />
                        </button>
                        <div className="relative" ref={mobileMenuRef}>
                            <button onClick={() => setIsMobileMenuOpen(prev => !prev)} className="inline-flex items-center justify-center rounded-md p-2 text-slate-300 hover:bg-slate-700">
                                <MoreVerticalIcon className="h-5 w-5" />
                            </button>
                             {isMobileMenuOpen && (
                                <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-slate-700 ring-1 ring-black ring-opacity-5 focus:outline-none z-50 animate-fade-in-down">
                                    <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                                        <div className="px-4 pt-2 pb-1 text-xs font-semibold uppercase text-slate-400">Upload</div>
                                        <button onClick={() => { onUploadMatchesClick(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600" role="menuitem">
                                            <UploadIcon className="mr-3 h-5 w-5" /><span>Match Results</span>
                                        </button>
                                        <button onClick={() => { onUploadFixturesClick(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600" role="menuitem">
                                            <CalendarIcon className="mr-3 h-5 w-5" /><span>Upcoming Fixtures</span>
                                        </button>
                                        <button onClick={() => { onUpdateTableClick(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600" role="menuitem">
                                            <TableIcon className="mr-3 h-5 w-5" /><span>League Table</span>
                                        </button>
                                        <div className="border-t border-slate-600 my-1"></div>
                                        <div className="px-4 pt-2 pb-1 text-xs font-semibold uppercase text-slate-400">Data</div>
                                        <button onClick={() => { onImport(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600" role="menuitem">
                                            <DatabaseIcon className="mr-3 h-5 w-5" /><span>Import from File</span>
                                        </button>
                                        <button onClick={() => { onExport(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-600" role="menuitem">
                                            <DownloadIcon className="mr-3 h-5 w-5" /><span>Export to File</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};