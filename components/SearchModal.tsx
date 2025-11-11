
import React, { useState, useEffect, useContext, useMemo } from 'react';
import { DataContext } from '../App';
import { useDebounce } from '../hooks/useDebounce';
import { Team, Player } from '../types';
import { SearchIcon, ShieldIcon, UsersIcon } from './icons';

interface SearchModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
    const { teams, players, navigate } = useContext(DataContext);
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebounce(query, 200);

    const searchResults = useMemo(() => {
        if (!debouncedQuery) {
            return { teams: [], players: [] };
        }
        const lowerCaseQuery = debouncedQuery.toLowerCase();
        const filteredTeams = teams.filter(team => team.name.toLowerCase().includes(lowerCaseQuery));
        const filteredPlayers = players.filter(player => player.name.toLowerCase().includes(lowerCaseQuery));
        return { teams: filteredTeams, players: filteredPlayers };
    }, [debouncedQuery, teams, players]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
            setQuery(''); // Reset query on open
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const handleSelect = (path: string) => {
        navigate(path);
        onClose();
    };

    return (
        <div 
            className="fixed inset-0 z-50 flex items-start justify-center bg-black bg-opacity-70 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div 
                className="relative bg-slate-800 rounded-lg shadow-xl w-full max-w-xl mx-4 mt-20 animate-fade-in-down"
                onClick={e => e.stopPropagation()}
            >
                <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                        <SearchIcon className="h-5 w-5 text-slate-400" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search for teams or players..."
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        autoFocus
                        className="block w-full bg-slate-800 text-white placeholder-slate-400 border-0 border-b border-slate-700 py-4 pl-12 pr-4 focus:ring-0 focus:border-primary-500 text-lg"
                        aria-label="Search"
                    />
                </div>
                
                <div className="max-h-[60vh] overflow-y-auto">
                    {debouncedQuery && (searchResults.teams.length > 0 || searchResults.players.length > 0) ? (
                        <ul role="listbox">
                            {searchResults.teams.length > 0 && (
                                <li className="px-4 pt-4 pb-2 text-xs font-semibold uppercase text-slate-500" role="presentation">Teams</li>
                            )}
                            {searchResults.teams.map(team => (
                                <li key={team.id} role="option" aria-selected="false">
                                    <button 
                                        onClick={() => handleSelect(`#/teams/${team.id}`)}
                                        className="w-full text-left flex items-center px-4 py-3 hover:bg-slate-700 transition-colors"
                                    >
                                        <ShieldIcon className="h-5 w-5 mr-3 text-primary-400 flex-shrink-0" />
                                        <span className="truncate">{team.name}</span>
                                    </button>
                                </li>
                            ))}
                            {searchResults.players.length > 0 && (
                                <li className="px-4 pt-4 pb-2 text-xs font-semibold uppercase text-slate-500" role="presentation">Players</li>
                            )}
                            {searchResults.players.map(player => (
                                <li key={player.id} role="option" aria-selected="false">
                                    <button
                                        onClick={() => handleSelect(`#/players/${player.id}`)}
                                        className="w-full text-left flex items-center px-4 py-3 hover:bg-slate-700 transition-colors"
                                    >
                                        <UsersIcon className="h-5 w-5 mr-3 text-slate-400 flex-shrink-0" />
                                        <span className="truncate">{player.name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="p-16 text-center text-slate-500">
                           {debouncedQuery ? 'No results found.' : 'Start typing to search.'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
