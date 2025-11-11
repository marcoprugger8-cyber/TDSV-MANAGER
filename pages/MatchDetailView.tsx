import React, { useContext, useMemo } from 'react';
import { DataContext } from '../App';
import { Match, Game } from '../types';
import { CalendarIcon, ShieldIcon, UsersIcon } from '../components/icons';

// Component to render a single game within the match
const GameCard: React.FC<{ game: Game }> = ({ game }) => {
    const { players, navigate } = useContext(DataContext);
    const playersMap = useMemo(() => new Map(players.map(p => [p.id, p.name])), [players]);

    const renderPlayerName = (playerId: string) => (
        <button onClick={() => navigate(`#/players/${playerId}`)} className="font-medium text-white hover:underline">
            {playersMap.get(playerId) || 'Unknown Player'}
        </button>
    );

    const renderPair = (pairIds: string[]) => (
        <div className="flex flex-col items-start space-y-1">
            {pairIds.map(id => <div key={id}>{renderPlayerName(id)}</div>)}
        </div>
    );
    
    const renderPairRight = (pairIds: string[]) => (
         <div className="flex flex-col items-end space-y-1">
            {pairIds.map(id => <div key={id}>{renderPlayerName(id)}</div>)}
        </div>
    );

    const homePlayerContent = game.type === 'singles' ? renderPlayerName(game.homePlayerId!) : renderPair(game.homePair!);
    const awayPlayerContent = game.type === 'singles' ? renderPlayerName(game.awayPlayerId!) : renderPairRight(game.awayPair!);
    
    const homeWon = game.legs_home > game.legs_away;

    return (
        <div className="bg-slate-800 rounded-lg p-4 flex items-center justify-between text-sm sm:text-base">
            <div className={`w-2/5 text-left ${homeWon ? 'font-bold' : ''}`}>
                {homePlayerContent}
            </div>
            <div className="w-1/5 text-center flex-shrink-0">
                 <span className={`px-3 py-1 sm:px-4 sm:py-1 inline-flex text-base sm:text-lg leading-5 font-semibold rounded-full ${homeWon ? 'bg-emerald-900/50 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                    {game.legs_home}
                 </span>
                 <span className="mx-1 sm:mx-2 text-slate-500">:</span>
                  <span className={`px-3 py-1 sm:px-4 sm:py-1 inline-flex text-base sm:text-lg leading-5 font-semibold rounded-full ${!homeWon ? 'bg-emerald-900/50 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                    {game.legs_away}
                 </span>
            </div>
            <div className={`w-2/5 text-right ${!homeWon ? 'font-bold' : ''}`}>
                {awayPlayerContent}
            </div>
        </div>
    );
};


export const MatchDetailView: React.FC<{ matchId: string }> = ({ matchId }) => {
    const { matches, teams, navigate } = useContext(DataContext);
    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);
    
    const match = useMemo(() => matches.find(m => m.id === matchId), [matches, matchId]);

    if (!match) return <div className="text-center py-10">Match not found.</div>;

    const homeTeamName = teamsMap.get(match.homeTeamId) || 'Unknown Team';
    const awayTeamName = teamsMap.get(match.awayTeamId) || 'Unknown Team';

    return (
        <div className="animate-fade-in">
            <button onClick={() => window.history.back()} className="text-sm text-primary-400 hover:underline mb-4 inline-block">&larr; Back</button>
            
            <div className="bg-slate-800 rounded-lg shadow-lg p-6 mb-8">
                <div className="flex flex-col md:flex-row justify-between items-center text-center md:text-left">
                    <button onClick={() => navigate(`#/teams/${match.homeTeamId}`)} className="flex items-center group mb-4 md:mb-0">
                        <ShieldIcon className="h-10 w-10 text-primary-400" />
                        <span className="ml-4 text-3xl font-bold text-white group-hover:underline">{homeTeamName}</span>
                    </button>

                    <div className="font-mono text-5xl font-extrabold text-white tracking-tighter my-4 md:my-0">
                        {match.legs_home} : {match.legs_away}
                    </div>

                    <button onClick={() => navigate(`#/teams/${match.awayTeamId}`)} className="flex items-center group flex-row-reverse md:flex-row">
                         <span className="mr-4 md:ml-4 text-3xl font-bold text-white group-hover:underline">{awayTeamName}</span>
                        <ShieldIcon className="h-10 w-10 text-rose-400" />
                    </button>
                </div>
                 <div className="text-center mt-4 text-slate-400 flex items-center justify-center">
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    <span>{match.date}</span>
                </div>
            </div>

            <div>
                <h2 className="text-2xl font-bold mb-4 text-white flex items-center">
                    <UsersIcon className="w-6 h-6 mr-3 text-primary-400" />
                    Individual Games
                </h2>
                <div className="space-y-3">
                    {match.games.map((game, index) => (
                        <GameCard key={index} game={game} />
                    ))}
                </div>
            </div>
        </div>
    );
};