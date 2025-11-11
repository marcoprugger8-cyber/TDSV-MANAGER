import React, { useContext, useMemo, useState } from 'react';
import { DataContext } from '../App';
import { Game, H2HStat } from '../types';
import { StatCard } from '../components/StatCard';
import { BarChartIcon, CheckCircleIcon, XCircleIcon, TrendingUpIcon, TrendingDownIcon, SwordsIcon } from '../components/icons';
const { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } = (window as any).Recharts || {};

type FilterType = 'all' | 'singles' | 'doubles';
type H2HSortKey = keyof H2HStat;

export const PlayerDetailView: React.FC<{ playerId: string }> = ({ playerId }) => {
    const { players, teams, matches, navigate } = useContext(DataContext);
    const [filter, setFilter] = useState<FilterType>('all');
    const [h2hSortConfig, setH2HSortConfig] = useState<{ key: H2HSortKey; direction: 'ascending' | 'descending' }>({ key: 'played', direction: 'descending' });

    const player = useMemo(() => players.find(p => p.id === playerId), [players, playerId]);
    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);
    const playersMap = useMemo(() => new Map(players.map(p => [p.id, p.name])), [players]);

    const playerGames = useMemo(() => {
        const games: { matchId: string; date: string; game: Game; homeTeamId: string; awayTeamId: string; }[] = [];
        matches.forEach(match => {
            match.games.forEach(game => {
                const isSingles = game.type === 'singles' && (game.homePlayerId === playerId || game.awayPlayerId === playerId);
                const isDoubles = game.type === 'doubles' && (game.homePair?.includes(playerId) || game.awayPair?.includes(playerId));
                if (isSingles || isDoubles) {
                    games.push({ matchId: match.id, date: match.date, game, homeTeamId: match.homeTeamId, awayTeamId: match.awayTeamId });
                }
            });
        });
        return games.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [matches, playerId]);

    const filteredGames = useMemo(() => {
        if (filter === 'all') return playerGames;
        return playerGames.filter(g => g.game.type === filter);
    }, [playerGames, filter]);

    const stats = useMemo(() => {
        let wins = 0, losses = 0, legsFor = 0, legsAgainst = 0;
        filteredGames.forEach(({ game, homeTeamId }) => {
            const isHomePlayer = (game.type === 'singles' && game.homePlayerId === playerId) || (game.type === 'doubles' && game.homePair?.includes(playerId));
            
            legsFor += isHomePlayer ? game.legs_home : game.legs_away;
            legsAgainst += isHomePlayer ? game.legs_away : game.legs_home;
            if ((isHomePlayer && game.legs_home > game.legs_away) || (!isHomePlayer && game.legs_away > game.legs_home)) {
                wins++;
            } else {
                losses++;
            }
        });
        const totalGames = wins + losses;
        const winRate = totalGames > 0 ? ((wins / totalGames) * 100).toFixed(1) : '0.0';
        return { wins, losses, legsFor, legsAgainst, legDiff: legsFor - legsAgainst, winRate, played: totalGames };
    }, [filteredGames, player, playerId]);

    const chartData = useMemo(() => {
        // playerGames is sorted newest to oldest, so reverse it for chronological order.
        const sortedGames = playerGames.slice().reverse(); 

        if (sortedGames.length === 0) {
            return [{ name: 'Start', cumulativeLegDiff: 0 }, { name: 'Current', cumulativeLegDiff: 0 }];
        }

        const trendData: { name: string, cumulativeLegDiff: number, date: string }[] = [{ name: 'Start', cumulativeLegDiff: 0, date: 'N/A' }];
        let cumulativeLegDiff = 0;
        
        sortedGames.forEach((gameItem, index) => {
            const { game, date } = gameItem;
            const isHomePlayer = (game.type === 'singles' && game.homePlayerId === playerId) || (game.type === 'doubles' && game.homePair?.includes(playerId));
            const diff = isHomePlayer ? game.legs_home - game.legs_away : game.legs_away - game.legs_home;
            cumulativeLegDiff += diff;
            trendData.push({ name: `Game ${index + 1}`, cumulativeLegDiff, date: date });
        });
        
        return trendData;
    }, [playerGames, playerId]);
    
    const sortedH2HStats = useMemo(() => {
        const statsMap = new Map<string, H2HStat>();
        const singlesGames = playerGames.filter(g => g.game.type === 'singles');

        singlesGames.forEach(({ game }) => {
            const isHomePlayer = game.homePlayerId === playerId;
            const opponentId = isHomePlayer ? game.awayPlayerId! : game.homePlayerId!;
            
            if (!statsMap.has(opponentId)) {
                statsMap.set(opponentId, { opponentId, opponentName: playersMap.get(opponentId) || 'Unknown', played: 0, wins: 0, losses: 0, winRate: 0, legDiff: 0 });
            }

            const stat = statsMap.get(opponentId)!;
            stat.played++;
            const playerScore = isHomePlayer ? game.legs_home : game.legs_away;
            const opponentScore = isHomePlayer ? game.legs_away : game.legs_home;
            
            if (playerScore > opponentScore) stat.wins++;
            else stat.losses++;
            stat.legDiff += (playerScore - opponentScore);
        });

        const statsArray = Array.from(statsMap.values()).map(s => ({...s, winRate: s.played > 0 ? (s.wins / s.played) * 100 : 0}));

        statsArray.sort((a, b) => {
            const { key, direction } = h2hSortConfig;
            if (a[key] < b[key]) return direction === 'ascending' ? -1 : 1;
            if (a[key] > b[key]) return direction === 'ascending' ? 1 : -1;
            return 0;
        });

        return statsArray;
    }, [playerGames, playerId, playersMap, h2hSortConfig]);


    if (!player) return <div>Player not found.</div>;
    
    const requestH2HSort = (key: H2HSortKey) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (h2hSortConfig.key === key && h2hSortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setH2HSortConfig({ key, direction });
    };

    const getH2HSortIndicator = (key: H2HSortKey) => {
        if (h2hSortConfig.key !== key) return null;
        return h2hSortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    };

    const renderOpponent = (game: Game, isHomePlayer: boolean) => {
        if (game.type === 'singles') {
            const opponentId = isHomePlayer ? game.awayPlayerId! : game.homePlayerId!;
            return <button onClick={(e) => {e.stopPropagation(); navigate(`#/players/${opponentId}`)}} className="text-primary-400 hover:underline">{playersMap.get(opponentId) || 'Unknown'}</button>;
        } else {
            const opponentPairIds = isHomePlayer ? game.awayPair! : game.homePair!;
            return opponentPairIds.map(id => <button onClick={(e) => {e.stopPropagation(); navigate(`#/players/${id}`)}} key={id} className="text-primary-400 hover:underline">{playersMap.get(id) || 'Unknown'}</button>).reduce((prev, curr) => <>{prev} & {curr}</>);
        }
    };

    return (
        <div className="animate-fade-in">
             <button onClick={() => navigate('#/players')} className="text-sm text-primary-400 hover:underline mb-4 inline-block">&larr; Back to Players</button>
             <div className="flex items-baseline space-x-4">
                <h1 className="text-4xl font-bold tracking-tight text-white">{player.name}</h1>
                <span className="text-2xl text-primary-400 font-mono">{player.elo} ELO</span>
             </div>
            <button onClick={() => navigate(`#/teams/${player.teamId}`)} className="text-xl text-slate-400 hover:underline">{teamsMap.get(player.teamId)}</button>
            
            <div className="my-8">
                <div className="border-b border-slate-700">
                    <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                        {(['all', 'singles', 'doubles'] as FilterType[]).map(tab => (
                            <button
                                key={tab}
                                onClick={() => setFilter(tab)}
                                className={`${filter === tab ? 'border-primary-500 text-primary-400' : 'border-transparent text-slate-400 hover:text-slate-300 hover:border-slate-600'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm capitalize transition-colors`}
                            >
                                {tab}
                            </button>
                        ))}
                    </nav>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
                <StatCard title="Win Rate" value={`${stats.winRate}%`} icon={<BarChartIcon className="w-6 h-6 text-primary-400" />} />
                <StatCard title="Wins" value={stats.wins} icon={<CheckCircleIcon className="w-6 h-6 text-emerald-400" />} />
                <StatCard title="Losses" value={stats.losses} icon={<XCircleIcon className="w-6 h-6 text-rose-400" />} />
                <StatCard title="Legs For" value={stats.legsFor} icon={<TrendingUpIcon className="w-6 h-6 text-slate-300" />} />
                <StatCard title="Legs Against" value={stats.legsAgainst} icon={<TrendingDownIcon className="w-6 h-6 text-slate-400" />} />
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">Game History ({filteredGames.length})</h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden max-h-[500px] overflow-y-auto">
                            {/* Desktop Table */}
                            <table className="hidden min-w-full md:table">
                                <thead className="bg-slate-800 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Date</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Match</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Opponent(s)</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400">Result</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700">
                                    {filteredGames.map(({ matchId, date, game }) => {
                                        const isHomePlayer = (game.type === 'singles' && game.homePlayerId === playerId) || (game.type === 'doubles' && game.homePair!.includes(playerId));
                                        const playerScore = isHomePlayer ? game.legs_home : game.legs_away;
                                        const opponentScore = isHomePlayer ? game.legs_away : game.legs_home;
                                        const won = playerScore > opponentScore;
                                        const match = matches.find(m => m.id === matchId)!;
                                        
                                        return (
                                            <tr key={`${matchId}-${game.homePlayerId || game.homePair?.join()}-${Math.random()}`} onClick={() => navigate(`#/matches/${matchId}`)} className={`hover:bg-slate-700/50 border-l-4 cursor-pointer ${won ? 'border-emerald-500' : 'border-rose-500'}`}>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{date}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{teamsMap.get(match.homeTeamId)} vs {teamsMap.get(match.awayTeamId)}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{renderOpponent(game, isHomePlayer)}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm text-center">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${won ? 'bg-emerald-900/50 text-emerald-300' : 'bg-rose-900/50 text-rose-300'}`}>
                                                        {playerScore} - {opponentScore}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {/* Mobile List */}
                            <ul className="divide-y divide-slate-700 md:hidden">
                                {filteredGames.map(({ matchId, date, game }) => {
                                    const isHomePlayer = (game.type === 'singles' && game.homePlayerId === playerId) || (game.type === 'doubles' && game.homePair!.includes(playerId));
                                    const playerScore = isHomePlayer ? game.legs_home : game.legs_away;
                                    const opponentScore = isHomePlayer ? game.legs_away : game.legs_home;
                                    const won = playerScore > opponentScore;
                                    const match = matches.find(m => m.id === matchId)!;
                                    
                                    return (
                                        <li key={`${matchId}-${game.homePlayerId || game.homePair?.join()}-${Math.random()}`} onClick={() => navigate(`#/matches/${matchId}`)} className={`p-4 border-l-4 active:bg-slate-700/50 cursor-pointer ${won ? 'border-emerald-500' : 'border-rose-500'}`}>
                                            <div className="flex justify-between items-center text-sm">
                                                <div className="truncate pr-2">
                                                   <div className="font-medium text-white truncate">{renderOpponent(game, isHomePlayer)}</div>
                                                   <p className="text-xs text-slate-400 mt-1">{teamsMap.get(match.homeTeamId)} vs {teamsMap.get(match.awayTeamId)}</p>
                                                </div>
                                                <div className="flex-shrink-0 text-right">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${won ? 'bg-emerald-900/50 text-emerald-300' : 'bg-rose-900/50 text-rose-300'}`}>
                                                        {playerScore} - {opponentScore}
                                                    </span>
                                                    <p className="text-xs text-slate-500 mt-1">{date}</p>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>
                     <div>
                        <h2 className="text-2xl font-bold mb-4 text-white flex items-center"><SwordsIcon className="w-6 h-6 mr-3 text-primary-400"/>Head-to-Head (Singles)</h2>
                         <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                           {/* Desktop Table */}
                           <table className="hidden min-w-full divide-y divide-slate-700 md:table">
                                <thead className="bg-slate-800">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('opponentName')}>Opponent{getH2HSortIndicator('opponentName')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('played')}>P{getH2HSortIndicator('played')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('wins')}>W{getH2HSortIndicator('wins')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('losses')}>L{getH2HSortIndicator('losses')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('winRate')}>Win%{getH2HSortIndicator('winRate')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('legDiff')}>Leg +/-{getH2HSortIndicator('legDiff')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700">
                                    {sortedH2HStats.map(stat => (
                                        <tr key={stat.opponentId} className="hover:bg-slate-700/50">
                                            <td className="px-4 py-3 whitespace-nowrap text-sm"><button onClick={() => navigate(`#/players/${stat.opponentId}`)} className="text-primary-400 hover:underline">{stat.opponentName}</button></td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center">{stat.played}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center text-emerald-400">{stat.wins}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center text-rose-400">{stat.losses}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center font-mono">{stat.winRate.toFixed(1)}%</td>
                                            <td className={`px-4 py-3 whitespace-nowrap text-sm text-center font-mono ${stat.legDiff > 0 ? 'text-emerald-400' : stat.legDiff < 0 ? 'text-rose-400' : ''}`}>
                                                {stat.legDiff > 0 ? '+' : ''}{stat.legDiff}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {/* Mobile List */}
                            <div className="md:hidden">
                                <ul className="divide-y divide-slate-700">
                                    {sortedH2HStats.map(stat => (
                                        <li key={stat.opponentId} className="p-4 active:bg-slate-700/50" onClick={() => navigate(`#/players/${stat.opponentId}`)}>
                                            <div className="flex justify-between items-center">
                                                <p className="font-bold text-primary-400 text-lg">{stat.opponentName}</p>
                                                <p className={`font-mono ${stat.legDiff > 0 ? 'text-emerald-400' : stat.legDiff < 0 ? 'text-rose-400' : ''}`}>
                                                    {stat.legDiff > 0 ? '+' : ''}{stat.legDiff} Leg Diff
                                                </p>
                                            </div>
                                            <div className="mt-3 text-center grid grid-cols-2 gap-4">
                                                <div>
                                                    <p className="text-sm font-medium"><span className="text-emerald-400">{stat.wins}</span>W - <span className="text-rose-400">{stat.losses}</span>L</p>
                                                    <p className="text-xs text-slate-400">{stat.played} Played</p>
                                                </div>
                                                <div className="flex flex-col items-center justify-center">
                                                    <p className="font-mono text-lg">{stat.winRate.toFixed(1)}%</p>
                                                    <div className="w-full bg-slate-700 rounded-full h-1.5 mt-1">
                                                        <div className="bg-primary-600 h-1.5 rounded-full" style={{ width: `${stat.winRate}%` }}></div>
                                                    </div>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
                <div>
                     <h2 className="text-2xl font-bold mb-4 text-white">Performance Trend</h2>
                     <div className="bg-slate-800 rounded-lg shadow-lg p-4 h-80">
                        {ResponsiveContainer && AreaChart && chartData && chartData.length > 1 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -15, bottom: 5 }}>
                                    <defs>
                                        <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                    <XAxis dataKey="name" fontSize={12} tick={{ fill: '#94a3b8' }} />
                                    <YAxis allowDecimals={false} tick={{ fill: '#94a3b8' }} />
                                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', color: '#cbd5e1' }}/>
                                    <Legend />
                                    <Area type="monotone" dataKey="cumulativeLegDiff" name="Cumulative Leg Diff" stroke="#3b82f6" fillOpacity={1} fill="url(#colorTrend)" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-slate-500">No game data for trend.</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};