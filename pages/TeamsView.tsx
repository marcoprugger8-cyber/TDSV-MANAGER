
import React, { useContext } from 'react';
import { DataContext } from '../App';
import { Team, Match } from '../types';
import { ShieldIcon } from '../components/icons';

const FormIndicator: React.FC<{ teamId: string; matches: Match[] }> = ({ teamId, matches }) => {
    const teamMatches = matches
        .filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
        .reverse();

    return (
        <div className="flex space-x-1.5">
            {teamMatches.length > 0 ? teamMatches.map((match, index) => {
                const isHome = match.homeTeamId === teamId;
                let result = 'D';
                let color = 'bg-slate-500';

                if ((isHome && match.legs_home > match.legs_away) || (!isHome && match.legs_away > match.legs_home)) {
                    result = 'W';
                    color = 'bg-emerald-500';
                } else if ((isHome && match.legs_home < match.legs_away) || (!isHome && match.legs_away < match.legs_home)) {
                    result = 'L';
                    color = 'bg-rose-500';
                }
                
                return (
                    <div key={`${match.id}-${index}`} className={`h-2 w-5 rounded-full ${color}`} title={`${match.date}: ${result}`}></div>
                );
            }) : <div className="text-xs text-slate-500">No matches</div>}
        </div>
    );
};

const TeamCard: React.FC<{ team: Team; matches: Match[] }> = ({ team, matches }) => {
    const { navigate } = useContext(DataContext);
    return (
        <div onClick={() => navigate(`#/teams/${team.id}`)} className="cursor-pointer group block bg-slate-800 rounded-lg shadow-lg hover:shadow-primary-500/20 transition-all duration-300 ease-in-out transform hover:-translate-y-1">
            <div className="p-5">
                <div className="flex items-center">
                    <div className="flex-shrink-0 bg-slate-700 p-3 rounded-full">
                        <ShieldIcon className="h-7 w-7 text-primary-400"/>
                    </div>
                    <div className="ml-4">
                        <h3 className="text-xl font-bold text-white truncate">{team.name}</h3>
                    </div>
                </div>
                <div className="mt-5 flex justify-between items-end">
                    <div>
                        <div className="text-xs text-slate-500 font-medium">FORM</div>
                        <FormIndicator teamId={team.id} matches={matches} />
                    </div>
                    <div className="text-right">
                         <div className="text-4xl font-extrabold text-white">{team.points}</div>
                        <div className="text-sm font-medium text-slate-400 -mt-1">Points</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const TeamsView: React.FC = () => {
    const { teams, matches } = useContext(DataContext);

    return (
        <div className="animate-fade-in">
            <h1 className="text-3xl font-bold tracking-tight text-white mb-6">Teams</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {teams.map(team => (
                    <TeamCard key={team.id} team={team} matches={matches} />
                ))}
            </div>
        </div>
    );
};