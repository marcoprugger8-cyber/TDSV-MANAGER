import React, { useContext, useMemo } from 'react';
import { DataContext } from '../App';
import { StatCard } from '../components/StatCard';
import { Match, Game } from '../types';
import { CheckCircleIcon, XCircleIcon, MinusCircleIcon, TrendingUpIcon, TrendingDownIcon, UsersIcon, CalendarIcon } from '../components/icons';
const { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, Defs, linearGradient } = (window as any).Recharts || {};


export const TeamDetailView: React.FC<{ teamId: string }> = ({ teamId }) => {
    const { teams, players, matches, upcomingMatches, navigate } = useContext(DataContext);
    
    const team = useMemo(() => teams.find(t => t.id === teamId), [teams, teamId]);
    const teamMatches = useMemo(() => matches.filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [matches, teamId]);
    const teamUpcomingMatches = useMemo(() => upcomingMatches.filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()), [upcomingMatches, teamId]);
    const teamPlayers = useMemo(() => players.filter(p => p.teamId === teamId).sort((a,b) => b.elo - a.elo), [players, teamId]);
    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);
    
    const stats = useMemo(() => {
        let wins = 0, losses = 0, draws = 0, legsFor = 0, legsAgainst = 0;
        teamMatches.forEach(m => {
            if (m.homeTeamId === teamId) {
                legsFor += m.legs_home!;
                legsAgainst += m.legs_away!;
                if (m.legs_home! > m.legs_away!) wins++;
                else if (m.legs_away! > m.legs_home!) losses++;
                else draws++;
            } else {
                legsFor += m.legs_away!;
                legsAgainst += m.legs_home!;
                if (m.legs_away! > m.legs_home!) wins++;
                else if (m.legs_home! > m.legs_away!) losses++;
                else draws++;
            }
        });
        return { wins, losses, draws, legsFor, legsAgainst };
    }, [teamMatches, teamId]);

    const pointsFromMatches = useMemo(() => {
        let total = 0;
        matches
            .filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId)
            .forEach(m => {
                const isHome = m.homeTeamId === teamId;
                if ((isHome && m.legs_home! > m.legs_away!) || (!isHome && m.legs_away! > m.legs_home!)) {
                    total += 2;
                } else if (m.legs_home === m.legs_away) {
                    total += 1;
                }
            });
        return total;
    }, [matches, teamId]);

    const chartData = useMemo(() => {
        if (!team) return [];

        const sortedMatches = matches
            .filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.timestamp - b.timestamp);

        // The baseline is the points the team had *before* any of the recorded matches.
        const baselinePoints = team.points - pointsFromMatches;

        if (sortedMatches.length === 0) {
            // If no matches, show a flat line at the team's current points.
            return [{ date: 'Baseline', points: team.points }, { date: 'Current', points: team.points }];
        }

        const pointsHistory = [{ date: 'Baseline', points: baselinePoints }];
        let runningPoints = baselinePoints;

        sortedMatches.forEach(m => {
            const isHome = m.homeTeamId === teamId;
            let matchPoints = 0;
            if ((isHome && m.legs_home! > m.legs_away!) || (!isHome && m.legs_away! > m.legs_home!)) {
                matchPoints = 2;
            } else if (m.legs_home === m.legs_away) {
                matchPoints = 1;
            }
            runningPoints += matchPoints;
            pointsHistory.push({ date: m.date, points: runningPoints });
        });

        return pointsHistory;
    }, [matches, teamId, team, pointsFromMatches]);


    if (!team) return <div className="text-center py-10">Team not found.</div>;

    return (
        <div className="animate-fade-in">
            <button onClick={() => navigate('#/')} className="text-sm text-primary-400 hover:underline mb-4 inline-block">&larr; Back to Teams</button>
            <h1 className="text-4xl font-bold tracking-tight text-white">{team.name}</h1>
            <p className="text-xl text-slate-400">Points: {team.points}</p>
            
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
                <StatCard title="Wins" value={stats.wins} icon={<CheckCircleIcon className="w-6 h-6 text-emerald-400" />} />
                <StatCard title="Losses" value={stats.losses} icon={<XCircleIcon className="w-6 h-6 text-rose-400" />} />
                <StatCard title="Draws" value={stats.draws} icon={<MinusCircleIcon className="w-6 h-6 text-slate-400" />} />
                <StatCard title="Legs For" value={stats.legsFor} icon={<TrendingUpIcon className="w-6 h-6 text-primary-400" />} />
                <StatCard title="Legs Against" value={stats.legsAgainst} icon={<TrendingDownIcon className="w-6 h-6 text-slate-400" />} />
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">Matches</h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-700">
                                    <thead className="bg-slate-800">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Date</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Home</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Away</th>
                                            <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400">Score</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-700">
                                        {teamMatches.map(m => (
                                            <tr key={m.id} onClick={() => navigate(`#/matches/${m.id}`)} className="hover:bg-slate-700/50 cursor-pointer">
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{m.date}</td>
                                                <td className={`px-4 py-4 whitespace-nowrap text-sm ${m.homeTeamId === teamId ? 'font-bold text-white' : ''}`}>{teamsMap.get(m.homeTeamId)}</td>
                                                <td className={`px-4 py-4 whitespace-nowrap text-sm ${m.awayTeamId === teamId ? 'font-bold text-white' : ''}`}>{teamsMap.get(m.awayTeamId)}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-center">{m.legs_home} : {m.legs_away}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                     {teamUpcomingMatches.length > 0 && (
                        <div>
                            <h2 className="text-2xl font-bold mb-4 text-white">Upcoming Fixtures</h2>
                            <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                                <ul className="divide-y divide-slate-700">
                                    {teamUpcomingMatches.map(m => {
                                        const opponentId = m.homeTeamId === teamId ? m.awayTeamId : m.homeTeamId;
                                        const opponentName = teamsMap.get(opponentId) || 'Unknown';
                                        const isHome = m.homeTeamId === teamId;
                                        return (
                                            <li key={m.id} className="px-4 py-4 flex justify-between items-center">
                                                <div>
                                                    <span className="text-sm text-slate-400">{isHome ? 'vs.' : '@'}</span>
                                                    <button onClick={() => navigate(`#/teams/${opponentId}`)} className="ml-2 font-medium text-white hover:underline">
                                                        {opponentName}
                                                    </button>
                                                </div>
                                                <div className="text-sm text-slate-400 flex items-center">
                                                    <CalendarIcon className="w-4 h-4 mr-2" />
                                                    {m.date}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
                <div className="space-y-8">
                     <div>
                        <h2 className="text-2xl font-bold mb-4 text-white flex items-center">
                            <UsersIcon className="w-6 h-6 mr-3 text-primary-400" />
                            Team Roster
                        </h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg p-4 space-y-3">
                            {teamPlayers.map(player => (
                                <div key={player.id} className="flex justify-between items-center text-sm p-2 rounded-md hover:bg-slate-700/50">
                                     <button onClick={() => navigate(`#/players/${player.id}`)} className="font-medium text-white hover:underline truncate">
                                        {player.name}
                                    </button>
                                    <div className="font-mono text-primary-300 flex-shrink-0 ml-4">{player.elo} ELO</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">Points Progression</h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg p-4 h-64">
                            {ResponsiveContainer && AreaChart && chartData && chartData.length > 1 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -15, bottom: 5 }}>
                                        <defs>
                                            <linearGradient id="colorPoints" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                        <XAxis dataKey="date" fontSize={12} tick={{ fill: '#94a3b8' }} />
                                        <YAxis allowDecimals={false} domain={['dataMin - 1', 'dataMax + 1']} tick={{ fill: '#94a3b8' }} />
                                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', color: '#cbd5e1' }}/>
                                        <Area type="monotone" dataKey="points" stroke="#3b82f6" fillOpacity={1} fill="url(#colorPoints)" strokeWidth={2} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-slate-500">No match data available for chart.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};