export interface H2HStat {
  opponentId: string;
  opponentName: string;
  played: number;
  wins: number;
  losses: number;
  winRate: number;
  legDiff: number;
}

export interface Team {
    id: string;
    name: string;
    points: number;
}

export interface Player {
    id: string;
    name: string;
    teamId: string;
    elo: number;
}

export interface Game {
    type: 'singles' | 'doubles';
    homePlayerId?: string;
    awayPlayerId?: string;
    homePair?: string[];
    awayPair?: string[];
    legs_home: number;
    legs_away: number;
}

export interface Match {
    id: string;
    date: string; // YYYY-MM-DD
    homeTeamId: string;
    awayTeamId: string;
    legs_home?: number;
    legs_away?: number;
    games?: Game[];
    importSource: string;
    timestamp: number;
    isUpcoming?: boolean;
}

export interface ProcessedImport {
    matches: Match[];
    reviewItems: ReviewItem[];
}

export interface ProcessedTableImport {
    teams: Partial<Team>[];
}

export interface ReviewItem {
    id: string;
    reason: string;
    matchData: Match;
    originalFileName: string;
}

export interface AppState {
    teams: Team[];
    players: Player[];
    matches: Match[];
    reviewItems: ReviewItem[];
    isTableUploaded: boolean;
    upcomingMatches: Match[];
}