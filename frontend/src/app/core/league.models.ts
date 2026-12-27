export interface LeaguePlayer {
  first_name: string;
  last_name: string;
  role: string;
  shirt_number: number;
  expression: 'confident' | 'fierce' | 'grin' | 'calm' | 'swagger';
  hair_style: number;
  skin_colour: string;
  hair_colour: string;
  eye_colour: string;
}
export interface LeagueTeam {
  code: string;
  country: 'IN' | 'AU';
  /** Which 3D body file the team's player is built on. */
  body: string;
  name: string;
  short_name: string;
  primary_colour: string;
  dark_colour: string;
  accent_colour: string;
  second_colour: string;
  trim_colour: string;
  sleeve_colour: string;
  collar_colour: string;
  ink_colour: string;
  crest_path: string;
  players: LeaguePlayer[];
  sizes: { id: string; size: string; stock: number; price_paise: number }[];
}

/** The two leagues, always shown apart, each with its own artwork and colours. */
export const LEAGUES = [
  {
    country: 'IN' as const, theme: 'theme-in', name: 'India T20 League', badge: '/leagues/india-badge.svg',
    line: 'Ten cities. Ten captains.', query: {},
  },
  {
    country: 'AU' as const, theme: 'theme-au', name: 'Australia T20 League', badge: '/leagues/australia-badge.svg',
    line: 'Six cities. Eight captains.', query: { country: 'au' },
  },
];
