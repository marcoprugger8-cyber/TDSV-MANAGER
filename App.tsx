
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, Team, Player, Match, Game, ReviewItem, ProcessedImport, ProcessedTableImport } from './types';
import { Header } from './components/Header';
import { TeamsView } from './pages/TeamsView';
import { PlayersView } from './pages/PlayersView';
import { TeamDetailView } from './pages/TeamDetailView';
import { PlayerDetailView } from './pages/PlayerDetailView';
import { ReviewView } from './pages/ReviewView';
import { MatchDetailView } from './pages/MatchDetailView';
import { UploadModal } from './components/UploadModal';
import { DartsIcon, DatabaseIcon, TableIcon } from './components/icons';
import { useLocalStorage } from './hooks/useLocalStorage';
import { processImportedData, processImportedTableData, recalculatePlayerElos, recalculateTeamPoints, normalizeId } from './services/dataProcessor';
import { BottomNavBar } from './components/BottomNavBar';
import { SearchModal } from './components/SearchModal';
import { UpcomingView } from './pages/UpcomingView';

export const DataContext = React.createContext<{
    teams: Team[];
    players: Player[];
    matches: Match[];
    reviewItems: ReviewItem[];
    upcomingMatches: Match[];
    updateData: (newMatches: Match[], newReviewItems: ReviewItem[]) => void;
    updateReviewItem: (updatedItem: ReviewItem) => void;
    approveReviewItem: (itemId: string) => void;
    navigate: (path: string) => void;
    handleDeleteImportSource: (source: string) => void;
    updateMatch: (updatedMatch: Match) => void;
    deleteMatch: (matchId: string) => void;
}>({
    teams: [],
    players: [],
    matches: [],
    reviewItems: [],
    upcomingMatches: [],
    updateData: () => {},
    updateReviewItem: () => {},
    approveReviewItem: () => {},
    navigate: () => {},
    handleDeleteImportSource: () => {},
    updateMatch: () => {},
    deleteMatch: () => {},
});

type ModalState = {
    isOpen: boolean;
    mode: 'table' | 'matches' | 'fixtures';
}

const App: React.FC = () => {
    const [teams, setTeams] = useLocalStorage<Team[]>('dart_teams', []);
    const [players, setPlayers] = useLocalStorage<Player[]>('dart_players', []);
    const [matches, setMatches] = useLocalStorage<Match[]>('dart_matches', []);
    const [reviewItems, setReviewItems] = useLocalStorage<ReviewItem[]>('dart_review_items', []);
    const [upcomingMatches, setUpcomingMatches] = useLocalStorage<Match[]>('dart_upcoming_matches', []);
    const [isTableUploaded, setTableUploaded] = useLocalStorage<boolean>('dart_table_uploaded', false);

    const [route, setRoute] = useState(window.location.hash || '#/');
    const [modalState, setModalState] = useState<ModalState>({ isOpen: false, mode: 'matches' });
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    const navigate = useCallback((path: string) => {
        window.location.hash = path;
    }, []);

    useEffect(() => {
        const handleHashChange = () => {
            setRoute(window.location.hash || '#/');
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || e.key === '/') {
                if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLElement && e.target.isContentEditable) {
                    return;
                }
                e.preventDefault();
                setIsSearchOpen(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);
    
    const handleImportComplete = (result: ProcessedImport | ProcessedTableImport | { matches: Match[] }) => {
        if (modalState.mode === 'table' && 'teams' in result) {
            const newTeams = processImportedTableData(result.teams, teams);
            setTeams(newTeams);
            setTableUploaded(true);
        } else if (modalState.mode === 'matches' && 'reviewItems' in result) {
            updateData(result.matches, result.reviewItems);
        } else if (modalState.mode === 'fixtures' && 'matches' in result && !('reviewItems' in result)) {
            addUpcomingMatches(result.matches);
        }
        setModalState({ isOpen: false, mode: 'matches' });
    };

    const addUpcomingMatches = useCallback((newFixtures: Match[]) => {
        const existingFixtureIds = new Set(upcomingMatches.map(m => m.id));
        const uniqueNewFixtures = newFixtures
            .map(fixture => {
                const homeId = normalizeId(fixture.homeTeamId);
                const awayId = normalizeId(fixture.awayTeamId);
                const id = `m_${fixture.date}_${homeId}_${awayId}`;
                return { ...fixture, id, homeTeamId: homeId, awayTeamId: awayId };
            })
            .filter(fixture => !existingFixtureIds.has(fixture.id));

        if (uniqueNewFixtures.length > 0) {
            setUpcomingMatches(prev => [...prev, ...uniqueNewFixtures].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
        }
    }, [upcomingMatches, setUpcomingMatches]);

    const updateData = useCallback((newMatches: Match[], newReviewItems: ReviewItem[]) => {
        const { updatedMatches, updatedTeams: teamsWithNewMembers, updatedPlayers, newlyProcessedMatches } = processImportedData(newMatches, matches, teams, players);

        const teamsMap = new Map(teamsWithNewMembers.map(t => [t.id, {...t}]));
        
        newlyProcessedMatches.forEach(match => {
            const homeTeam = teamsMap.get(match.homeTeamId);
            const awayTeam = teamsMap.get(match.awayTeamId);

            if (!homeTeam || !awayTeam) return;

            if (match.legs_home! > match.legs_away!) {
                homeTeam.points += 2;
            } else if (match.legs_away! > match.legs_home!) {
                awayTeam.points += 2;
            } else {
                homeTeam.points += 1;
                awayTeam.points += 1;
            }
        });

        const finalTeams = Array.from(teamsMap.values()).sort((a,b) => b.points - a.points || a.name.localeCompare(b.name));
        
        const processedMatchIds = new Set(newlyProcessedMatches.map(m => m.id));
        setUpcomingMatches(prev => prev.filter(um => !processedMatchIds.has(um.id)));

        setMatches(updatedMatches);
        setTeams(finalTeams);
        setPlayers(updatedPlayers);
        setReviewItems(prev => [...prev, ...newReviewItems]);
    }, [matches, players, teams, setMatches, setPlayers, setReviewItems, setTeams, setUpcomingMatches]);
    
    const updateReviewItem = useCallback((updatedItem: ReviewItem) => {
        setReviewItems(prevItems => prevItems.map(item => item.id === updatedItem.id ? updatedItem : item));
    }, [setReviewItems]);

    const approveReviewItem = useCallback((itemId: string) => {
        const itemToApprove = reviewItems.find(item => item.id === itemId);
        if (!itemToApprove) return;
        
        const { updatedMatches, updatedTeams: teamsWithNewMembers, updatedPlayers, newlyProcessedMatches } = processImportedData([itemToApprove.matchData], matches, teams, players);
        
        const teamsMap = new Map(teamsWithNewMembers.map(t => [t.id, {...t}]));
        
        newlyProcessedMatches.forEach(match => {
            const homeTeam = teamsMap.get(match.homeTeamId);
            const awayTeam = teamsMap.get(match.awayTeamId);
            if (!homeTeam || !awayTeam) return;

            if (match.legs_home! > match.legs_away!) homeTeam.points += 2;
            else if (match.legs_away! > match.legs_home!) awayTeam.points += 2;
            else { homeTeam.points += 1; awayTeam.points += 1; }
        });

        const finalTeams = Array.from(teamsMap.values()).sort((a,b) => b.points - a.points || a.name.localeCompare(b.name));
        
        const processedMatchIds = new Set(newlyProcessedMatches.map(m => m.id));
        setUpcomingMatches(prev => prev.filter(um => !processedMatchIds.has(um.id)));

        setMatches(updatedMatches);
        setTeams(finalTeams);
        setPlayers(updatedPlayers);
        setReviewItems(prev => prev.filter(item => item.id !== itemId));

    }, [reviewItems, matches, teams, players, setMatches, setTeams, setPlayers, setReviewItems, setUpcomingMatches]);

    const handleDeleteImportSource = useCallback((source: string) => {
        const remainingMatches = matches.filter(m => m.importSource !== source);
        const recalculatedPlayers = recalculatePlayerElos(remainingMatches, players);
        // After a bulk delete, it's safest to recalculate points from scratch
        const recalculatedTeams = recalculateTeamPoints(remainingMatches, teams);

        setMatches(remainingMatches);
        setPlayers(recalculatedPlayers);
        setTeams(recalculatedTeams);
        
        console.log(`Der Import "${source}" wurde erfolgreich gelöscht und die ELO-Werte wurden neu berechnet.`);

    }, [matches, players, teams, setMatches, setPlayers, setTeams]);

    const updateMatch = useCallback((updatedMatch: Match) => {
        const updatedMatches = matches.map(m => m.id === updatedMatch.id ? updatedMatch : m);
        // After an edit, recalculate everything to ensure consistency
        const recalculatedPlayers = recalculatePlayerElos(updatedMatches, players);
        const recalculatedTeams = recalculateTeamPoints(updatedMatches, teams);
        setMatches(updatedMatches);
        setPlayers(recalculatedPlayers);
        setTeams(recalculatedTeams);
    }, [matches, players, teams, setMatches, setPlayers, setTeams]);

    const deleteMatch = useCallback((matchId: string) => {
        const remainingMatches = matches.filter(m => m.id !== matchId);
         // After a delete, recalculate everything
        const recalculatedPlayers = recalculatePlayerElos(remainingMatches, players);
        const recalculatedTeams = recalculateTeamPoints(remainingMatches, teams);
        setMatches(remainingMatches);
        setPlayers(recalculatedPlayers);
        setTeams(recalculatedTeams);
    }, [matches, players, teams, setMatches, setPlayers, setTeams]);

    const handleExportData = useCallback(() => {
        const appState: AppState = {
            teams,
            players,
            matches,
            reviewItems,
            isTableUploaded,
            upcomingMatches,
        };
        const jsonString = JSON.stringify(appState, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const date = new Date().toISOString().split('T')[0];
        a.download = `dart-league-data-${date}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, [teams, players, matches, reviewItems, isTableUploaded, upcomingMatches]);

    const handleImportData = useCallback(() => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target?.result as string) as AppState;
                    
                    const isValid = data &&
                                    Array.isArray(data.teams) &&
                                    Array.isArray(data.players) &&
                                    Array.isArray(data.matches) &&
                                    Array.isArray(data.reviewItems) &&
                                    typeof data.isTableUploaded === 'boolean';

                    if (isValid) {
                        setTeams(data.teams);
                        setPlayers(data.players);
                        setMatches(data.matches);
                        setReviewItems(data.reviewItems);
                        setTableUploaded(true);
                        setUpcomingMatches(data.upcomingMatches || []);
                        console.log('Daten erfolgreich importiert!');
                    } else {
                        console.error('Ungültige oder beschädigte Datendatei. Der Import wurde abgebrochen. Bitte stellen Sie sicher, dass die Datei die korrekte Struktur hat.');
                    }
                } catch (error) {
                    console.error("Fehler beim Lesen oder Analysieren der Datei:", error);
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }, [setTeams, setPlayers, setMatches, setReviewItems, setTableUploaded, setUpcomingMatches]);


    const dataContextValue = useMemo(() => ({
        teams,
        players,
        matches,
        reviewItems,
        upcomingMatches,
        updateData,
        updateReviewItem,
        approveReviewItem,
        navigate,
        handleDeleteImportSource,
        updateMatch,
        deleteMatch,
    }), [teams, players, matches, reviewItems, upcomingMatches, updateData, updateReviewItem, approveReviewItem, navigate, handleDeleteImportSource, updateMatch, deleteMatch]);

    const renderPage = () => {
        if (route.startsWith('#/teams/')) {
            const teamId = route.split('/')[2];
            return <TeamDetailView teamId={teamId} />;
        }
        if (route.startsWith('#/players/')) {
            const playerId = route.split('/')[2];
            return <PlayerDetailView playerId={playerId} />;
        }
        if (route.startsWith('#/matches/')) {
            const matchId = route.split('/')[2];
            return <MatchDetailView matchId={matchId} />;
        }
        if (route.startsWith('#/players')) {
            return <PlayersView />;
        }
        if (route.startsWith('#/upcoming')) {
            return <UpcomingView onUploadFixturesClick={() => setModalState({isOpen: true, mode: 'fixtures'})} />;
        }
        if (route.startsWith('#/review')) {
            return <ReviewView />;
        }
        return <TeamsView />;
    };
    
    return (
        <DataContext.Provider value={dataContextValue}>
            <div className="min-h-screen bg-slate-900 font-sans text-slate-300">
                {!isTableUploaded ? (
                    <div className="relative flex flex-col items-center justify-center min-h-screen text-center p-6 overflow-hidden">
                         <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-primary-900/50 z-0"></div>
                         <DartsIcon className="absolute w-96 h-96 text-slate-700/30 -top-20 -right-20" />
                         <DartsIcon className="absolute w-64 h-64 text-slate-700/20 -bottom-16 -left-16" />
                        <div className="relative z-10">
                            <h2 className="mt-6 text-3xl font-bold text-white sm:text-4xl">Willkommen beim TDSV Manager</h2>
                            <p className="mt-4 text-lg text-slate-400 max-w-2xl">Um zu beginnen, laden Sie einen Screenshot der Ligatabelle hoch, um eine neue Sitzung zu erstellen, oder importieren Sie Daten aus einer Sicherungsdatei.</p>
                             <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                                <button
                                    onClick={() => setModalState({isOpen: true, mode: 'table'})}
                                    className="inline-flex w-full items-center justify-center rounded-md border border-transparent bg-primary-600 px-8 py-3 text-base font-medium text-white shadow-lg transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-900 sm:w-auto"
                                >
                                    <TableIcon className="mr-3 -ml-1 h-5 w-5" />
                                    Ligatabelle hochladen
                                </button>
                                <button
                                    onClick={handleImportData}
                                    className="inline-flex w-full items-center justify-center rounded-md border border-slate-600 bg-slate-800/50 px-8 py-3 text-base font-medium text-slate-300 transition-colors hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 focus:ring-offset-slate-900 sm:w-auto"
                                >
                                    <DatabaseIcon className="mr-3 -ml-1 h-5 w-5" />
                                    Aus Datei importieren
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        <Header 
                            onUploadMatchesClick={() => setModalState({isOpen: true, mode: 'matches'})}
                            onUpdateTableClick={() => setModalState({isOpen: true, mode: 'table'})}
                            onUploadFixturesClick={() => setModalState({isOpen: true, mode: 'fixtures'})}
                            reviewCount={reviewItems.length} 
                            onImport={handleImportData}
                            onExport={handleExportData}
                            onSearchClick={() => setIsSearchOpen(true)}
                        />
                        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 pb-24">
                           {renderPage()}
                        </main>
                        <BottomNavBar />
                    </>
                )}
                
                {modalState.isOpen && (
                    <UploadModal 
                        onClose={() => setModalState({isOpen: false, mode: 'matches'})} 
                        onComplete={handleImportComplete}
                        uploadMode={modalState.mode}
                    />
                )}
                <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
            </div>
        </DataContext.Provider>
    );
};

export default App;