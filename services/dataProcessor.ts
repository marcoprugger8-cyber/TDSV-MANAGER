// Fix: Removed 'Partial' from import as it's a built-in TypeScript utility type.
import { Match, Team, Player } from '../types';

// ELO calculation constants and functions
const K_FACTOR = 32;

const calculateExpectedScore = (playerA_elo: number, playerB_elo: number): number => {
    return 1 / (1 + Math.pow(10, (playerB_elo - playerA_elo) / 400));
};

const updateElo = (playerA_elo: number, playerB_elo: number, scoreA: number): [number, number] => {
    const expectedA = calculateExpectedScore(playerA_elo, playerB_elo);
    const expectedB = 1 - expectedA;

    const newEloA = playerA_elo + K_FACTOR * (scoreA - expectedA);
    const newEloB = playerB_elo + K_FACTOR * ((1 - scoreA) - expectedB);

    return [Math.round(newEloA), Math.round(newEloB)];
};


// Helper to normalize strings for ID generation, handling German characters.
function normalizeStringForId(name: string): string {
    if (!name) return '';
    return name
        .toLowerCase()
        .normalize('NFD') // Decompose accented letters (e.g., 'ü' -> 'u' + '¨')
        .replace(/[\u0300-\u036f]/g, '') // Remove the diacritical marks
        .replace(/ß/g, 'ss'); // Replace ß with ss
}

// Generates a standard ID for entities like teams.
export function normalizeId(name: string): string {
    const normalized = normalizeStringForId(name);
    return normalized.replace(/[^a-z0-9]+/g, '_').replace(/_$/, '').replace(/^_/, '');
}

// Generates a canonical, order-independent ID for players.
function generatePlayerId(name: string): string {
    const normalized = normalizeStringForId(name);
    // Split by spaces or commas, filter out empty parts, sort them, and join.
    const parts = normalized.split(/[\s,]+/).filter(Boolean);
    parts.sort();
    return parts.join('_');
}


export const processImportedTableData = (
    extractedTeams: Partial<Team>[],
    existingTeams: Team[]
): Team[] => {
    const teamsMap = new Map<string, Team>(existingTeams.map(t => [t.id, t]));

    extractedTeams.forEach(extractedTeam => {
        if (!extractedTeam.name) return;
        const teamId = normalizeId(extractedTeam.name);
        if (teamsMap.has(teamId)) {
            // Update existing team with data from table if available
            const existingTeam = teamsMap.get(teamId)!;
            existingTeam.name = extractedTeam.name || existingTeam.name;
            // Points from the table are treated as the new baseline.
            existingTeam.points = extractedTeam.points ?? existingTeam.points;
        } else {
            // Create new team with defaults for missing data
            const newTeam: Team = {
                id: teamId,
                name: extractedTeam.name,
                points: extractedTeam.points ?? 0,
            };
            teamsMap.set(teamId, newTeam);
        }
    });

    return Array.from(teamsMap.values()).sort((a,b) => b.points - a.points || a.name.localeCompare(b.name));
};

export const processImportedData = (
    newMatches: Match[],
    existingMatches: Match[],
    existingTeams: Team[],
    existingPlayers: Player[]
) => {
    const matchesMap = new Map<string, Match>(existingMatches.map(m => [m.id, m]));
    const teamsMap = new Map<string, Team>(existingTeams.map(t => [t.id, t]));
    const playersMap = new Map<string, Player>(existingPlayers.map(p => [p.id, p]));
    const newlyProcessedMatches: Match[] = [];

    const getOrCreateTeam = (teamName: string): Team => {
        const teamId = normalizeId(teamName);
        if (teamsMap.has(teamId)) {
            return teamsMap.get(teamId)!;
        }
        const newTeam: Team = { id: teamId, name: teamName, points: 0 };
        teamsMap.set(teamId, newTeam);
        return newTeam;
    };

    const getOrCreatePlayer = (playerName: string, teamId: string): Player => {
        const playerId = generatePlayerId(playerName);
        if (playersMap.has(playerId)) {
            const player = playersMap.get(playerId)!;
            if (player.teamId !== teamId) {
                player.teamId = teamId;
            }
            return player;
        }
        const newPlayer: Player = { id: playerId, name: playerName, teamId, elo: 1500 };
        playersMap.set(playerId, newPlayer);
        return newPlayer;
    };

    newMatches.forEach(matchData => {
        const homeTeam = getOrCreateTeam(matchData.homeTeamId); 
        const awayTeam = getOrCreateTeam(matchData.awayTeamId);
        
        // Use a canonical ID to prevent duplicate match imports
        const matchId = `m_${matchData.date}_${homeTeam.id}_${awayTeam.id}`;
        if(matchesMap.has(matchId)) {
            return; // Skip if match already exists
        }

        const processedMatch: Match = {
            ...matchData,
            id: matchId,
            homeTeamId: homeTeam.id,
            awayTeamId: awayTeam.id,
            timestamp: Date.now(),
            games: (matchData.games || []).map(game => {
                if (game.type === 'singles') {
                    const homePlayer = getOrCreatePlayer(game.homePlayerId!, homeTeam.id);
                    const awayPlayer = getOrCreatePlayer(game.awayPlayerId!, awayTeam.id);
                    return { ...game, homePlayerId: homePlayer.id, awayPlayerId: awayPlayer.id };
                }
                if (game.type === 'doubles') {
                    const homePair = game.homePair!.map(p => getOrCreatePlayer(p, homeTeam.id).id);
                    const awayPair = game.awayPair!.map(p => getOrCreatePlayer(p, awayTeam.id).id);
                    return { ...game, homePair, awayPair };
                }
                return game;
            }),
        };
        
        newlyProcessedMatches.push(processedMatch);

        // ELO calculation is performed after players are created/retrieved.
        (processedMatch.games || []).forEach(game => {
            if (game.type === 'singles') {
                const homePlayer = playersMap.get(game.homePlayerId!)!;
                const awayPlayer = playersMap.get(game.awayPlayerId!)!;
                const score = game.legs_home > game.legs_away ? 1 : (game.legs_home < game.legs_away ? 0 : 0.5);
                const [newHomeElo, newAwayElo] = updateElo(homePlayer.elo, awayPlayer.elo, score);
                homePlayer.elo = newHomeElo;
                awayPlayer.elo = newAwayElo;
            } else if (game.type === 'doubles') {
                const homePair = game.homePair!.map(id => playersMap.get(id)!);
                const awayPair = game.awayPair!.map(id => playersMap.get(id)!);
                
                const homeEloAvg = homePair.reduce((sum, p) => sum + p.elo, 0) / homePair.length;
                const awayEloAvg = awayPair.reduce((sum, p) => sum + p.elo, 0) / awayPair.length;
                
                const score = game.legs_home > game.legs_away ? 1 : (game.legs_home < game.legs_away ? 0 : 0.5);
                const [newHomeEloAvg, newAwayEloAvg] = updateElo(homeEloAvg, awayEloAvg, score);
                
                const homeEloDiff = newHomeEloAvg - homeEloAvg;
                const awayEloDiff = newAwayEloAvg - awayEloAvg;

                homePair.forEach(p => p.elo = Math.round(p.elo + homeEloDiff));
                awayPair.forEach(p => p.elo = Math.round(p.elo + awayEloDiff));
            }
        });

        matchesMap.set(processedMatch.id, processedMatch);
    });

    const updatedMatches = Array.from(matchesMap.values());
    const updatedPlayers = Array.from(playersMap.values());
    const updatedTeams = Array.from(teamsMap.values());

    return {
        updatedMatches,
        updatedTeams,
        updatedPlayers,
        newlyProcessedMatches,
    };
};

export const recalculateTeamPoints = (matches: Match[], teams: Team[]): Team[] => {
    // This function is now used for full recalculations (e.g., after deleting matches).
    // It assumes points start from 0 and are derived purely from the match list.
    const teamsMap = new Map<string, Team>(teams.map(t => [t.id, {...t, points: 0}]));

    matches.forEach(match => {
        const homeTeam = teamsMap.get(match.homeTeamId);
        const awayTeam = teamsMap.get(match.awayTeamId);

        if (!homeTeam || !awayTeam || match.isUpcoming) return;

        if (match.legs_home! > match.legs_away!) {
            homeTeam.points += 2; // Win
        } else if (match.legs_away! > match.legs_home!) {
            awayTeam.points += 2; // Win
        } else {
            homeTeam.points += 1; // Draw
            awayTeam.points += 1; // Draw
        }
    });
    
    return Array.from(teamsMap.values()).sort((a,b) => b.points - a.points || a.name.localeCompare(b.name));
};


export const recalculatePlayerElos = (
    matchesToProcess: Match[],
    existingPlayers: Player[]
): Player[] => {
    // Create a map for quick lookups and modifications
    const playersMap = new Map<string, Player>(
        existingPlayers.map(p => [p.id, { ...p, elo: 1500 }]) // Deep copy and reset ELO
    );

    // Sort matches chronologically to apply ELO changes in order
    const sortedMatches = [...matchesToProcess]
        .filter(m => !m.isUpcoming && m.games && m.games.length > 0)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.timestamp - b.timestamp);

    sortedMatches.forEach(match => {
        (match.games || []).forEach(game => {
            if (game.type === 'singles') {
                const homePlayer = playersMap.get(game.homePlayerId!);
                const awayPlayer = playersMap.get(game.awayPlayerId!);
                if (!homePlayer || !awayPlayer) return;

                const score = game.legs_home > game.legs_away ? 1 : (game.legs_home < game.legs_away ? 0 : 0.5);
                const [newHomeElo, newAwayElo] = updateElo(homePlayer.elo, awayPlayer.elo, score);
                homePlayer.elo = newHomeElo;
                awayPlayer.elo = newAwayElo;
            } else if (game.type === 'doubles') {
                const homePair = game.homePair!.map(id => playersMap.get(id)!);
                const awayPair = game.awayPair!.map(id => playersMap.get(id)!);
                if (homePair.some(p => !p) || awayPair.some(p => !p)) return;
                
                const homeEloAvg = homePair.reduce((sum, p) => sum + p.elo, 0) / homePair.length;
                const awayEloAvg = awayPair.reduce((sum, p) => sum + p.elo, 0) / awayPair.length;
                
                const score = game.legs_home > game.legs_away ? 1 : (game.legs_home < game.legs_away ? 0 : 0.5);
                const [newHomeEloAvg, newAwayEloAvg] = updateElo(homeEloAvg, awayEloAvg, score);
                
                const homeEloDiff = newHomeEloAvg - homeEloAvg;
                const awayEloDiff = newAwayEloAvg - awayEloAvg;

                homePair.forEach(p => p.elo = Math.round(p.elo + homeEloDiff));
                awayPair.forEach(p => p.elo = Math.round(p.elo + awayEloDiff));
            }
        });
    });

    return Array.from(playersMap.values());
};