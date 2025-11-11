import React, { useContext, useState, useMemo } from 'react';
import { DataContext } from '../App';
import { Player } from '../types';

type SortableKeys = keyof Player | 'teamName';

export const PlayersView: React.FC = () => {
    const { players, teams, navigate } = useContext(DataContext);
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>({ key: 'elo', direction: 'descending' });

    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);

    const sortedPlayers = useMemo(() => {
        let sortablePlayers = [...players];
        if (sortConfig !== null) {
            sortablePlayers.sort((a, b) => {
                let aValue, bValue;
                if (sortConfig.key === 'teamName') {
                    aValue = teamsMap.get(a.teamId) || '';
                    bValue = teamsMap.get(b.teamId) || '';
                } else {
                    aValue = a[sortConfig.key as keyof Player];
                    bValue = b[sortConfig.key as keyof Player];
                }

                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortablePlayers;
    }, [players, sortConfig, teamsMap]);

    const requestSort = (key: SortableKeys) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIndicator = (key: SortableKeys) => {
        if (!sortConfig || sortConfig.key !== key) {
            return null;
        }
        return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    };
    
    const SortButton: React.FC<{ sortKey: SortableKeys, label: string }> = ({ sortKey, label }) => (
        <button onClick={() => requestSort(sortKey)} className={`flex-shrink-0 px-3 py-1 text-sm rounded-full transition-colors ${sortConfig?.key === sortKey ? 'bg-primary-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
            {label}{getSortIndicator(sortKey)}
        </button>
    );

    return (
        <div className="animate-fade-in">
            <h1 className="text-3xl font-bold tracking-tight text-white mb-6">Players</h1>
            <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                {/* Desktop Table */}
                <table className="hidden min-w-full divide-y divide-slate-700 md:table">
                    <thead className="bg-slate-800">
                        <tr>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('name')}>
                                Name{getSortIndicator('name')}
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('teamName')}>
                                Team{getSortIndicator('teamName')}
                            </th>
                             <th scope="col" className="px-6 py-4 text-center text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('elo')}>
                                ELO{getSortIndicator('elo')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                        {sortedPlayers.map((player) => (
                            <tr key={player.id} className="hover:bg-slate-700/50">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <button onClick={() => navigate(`#/players/${player.id}`)} className="text-primary-400 hover:underline font-medium text-left">
                                        {player.name}
                                    </button>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                                    <button onClick={() => navigate(`#/teams/${player.teamId}`)} className="hover:underline text-left">
                                        {teamsMap.get(player.teamId) || 'N/A'}
                                    </button>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300 font-mono text-center">
                                    {player.elo}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Mobile List */}
                <div className="md:hidden">
                     <div className="p-3 bg-slate-800/50 border-b border-slate-700 flex items-center justify-start space-x-2 overflow-x-auto">
                        <span className="text-xs font-medium text-slate-400 uppercase mr-2">Sort by:</span>
                        <SortButton sortKey="name" label="Name" />
                        <SortButton sortKey="teamName" label="Team" />
                        <SortButton sortKey="elo" label="ELO" />
                    </div>
                    <ul className="divide-y divide-slate-700">
                        {sortedPlayers.map((player) => (
                            <li key={player.id} onClick={() => navigate(`#/players/${player.id}`)} className="p-4 flex justify-between items-center active:bg-slate-700/50">
                                <div>
                                    <p className="font-medium text-white text-lg">{player.name}</p>
                                    <p className="text-sm text-slate-400">{teamsMap.get(player.teamId) || 'N/A'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-mono text-lg text-primary-400">{player.elo}</p>
                                    <p className="text-xs text-slate-500">ELO</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
};