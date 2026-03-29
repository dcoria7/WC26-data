export interface Match {
    id: string;
    homeTeam: string;
    homeIcon: string;
    awayTeam: string;
    awayIcon: string;
    homeScore: number | null;
    awayScore: number | null;
    status: 'scheduled' | 'live' | 'finished';
    date: string;
    time: string;
    venue: string;
    phase: string;
    groupId: string;
    matchday: number | null;
    qualifier?: string;
}

export interface Team {
    name: string;
    icon: string;
    points: number;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goals_for: number;
    goals_against: number;
    goal_difference: number;
}

export interface Group {
    name: string;
    teams: Team[];
}

export type Tab = 'prematches' | 'matches' | 'groups';
