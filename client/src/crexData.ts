export interface TeamDirectoryEntry {
  short: string;
  name: string;
  group: 'International' | 'IPL' | 'WPL' | 'SA20' | 'BBL' | 'MLC';
  flag?: string;
  captain: string;
  venue: string;
  titles: number;
  ranking?: string;
}

export const TEAMS_DIRECTORY: TeamDirectoryEntry[] = [
  // International
  { short: 'IND', name: 'India', group: 'International', flag: 'IND', captain: 'S. Yadav / R. Sharma', venue: 'Wankhede, Mumbai', titles: 6, ranking: '#1 T20I' },
  { short: 'AUS', name: 'Australia', group: 'International', flag: 'AUS', captain: 'M. Marsh / P. Cummins', venue: 'MCG, Melbourne', titles: 10, ranking: '#1 ODI' },
  { short: 'ENG', name: 'England', group: 'International', flag: 'ENG', captain: 'J. Buttler / B. Stokes', venue: "Lord's, London", titles: 3, ranking: '#3 T20I' },
  { short: 'SA', name: 'South Africa', group: 'International', flag: 'SA', captain: 'A. Markram / T. Bavuma', venue: 'Newlands, Cape Town', titles: 1, ranking: '#2 TEST' },
  { short: 'NZ', name: 'New Zealand', group: 'International', flag: 'NZ', captain: 'M. Santner / T. Latham', venue: 'Eden Park, Auckland', titles: 2, ranking: '#4 ODI' },
  { short: 'PAK', name: 'Pakistan', group: 'International', flag: 'PAK', captain: 'M. Rizwan / S. Masood', venue: 'Gaddafi Stadium, Lahore', titles: 3, ranking: '#6 T20I' },
  { short: 'SL', name: 'Sri Lanka', group: 'International', flag: 'SL', captain: 'C. Asalanka', venue: 'R. Premadasa, Colombo', titles: 2, ranking: '#7 ODI' },
  { short: 'WI', name: 'West Indies', group: 'International', flag: 'WI', captain: 'R. Powell', venue: 'Kensington Oval, Barbados', titles: 4, ranking: '#5 T20I' },
  { short: 'BAN', name: 'Bangladesh', group: 'International', flag: 'BAN', captain: 'N. Shanto', venue: 'Shere Bangla, Dhaka', titles: 0, ranking: '#9 T20I' },
  { short: 'AFG', name: 'Afghanistan', group: 'International', flag: 'AFG', captain: 'R. Khan', venue: 'Sharjah (Neutral)', titles: 0, ranking: '#8 T20I' },
  // IPL (all 10)
  { short: 'MI', name: 'Mumbai Indians', group: 'IPL', captain: 'H. Pandya', venue: 'Wankhede Stadium, Mumbai', titles: 5 },
  { short: 'CSK', name: 'Chennai Super Kings', group: 'IPL', captain: 'R. Gaikwad', venue: 'M. A. Chidambaram, Chennai', titles: 5 },
  { short: 'KKR', name: 'Kolkata Knight Riders', group: 'IPL', captain: 'A. Rahane', venue: 'Eden Gardens, Kolkata', titles: 3 },
  { short: 'RCB', name: 'Royal Challengers Bengaluru', group: 'IPL', captain: 'R. Patidar', venue: 'M. Chinnaswamy, Bengaluru', titles: 1 },
  { short: 'SRH', name: 'Sunrisers Hyderabad', group: 'IPL', captain: 'P. Cummins', venue: 'Rajiv Gandhi Intl, Hyderabad', titles: 1 },
  { short: 'RR', name: 'Rajasthan Royals', group: 'IPL', captain: 'S. Samson', venue: 'Sawai Mansingh, Jaipur', titles: 1 },
  { short: 'GT', name: 'Gujarat Titans', group: 'IPL', captain: 'S. Gill', venue: 'Narendra Modi, Ahmedabad', titles: 1 },
  { short: 'DC', name: 'Delhi Capitals', group: 'IPL', captain: 'A. Patel', venue: 'Arun Jaitley, Delhi', titles: 0 },
  { short: 'PBKS', name: 'Punjab Kings', group: 'IPL', captain: 'S. Iyer', venue: 'Mullanpur, Chandigarh', titles: 0 },
  { short: 'LSG', name: 'Lucknow Super Giants', group: 'IPL', captain: 'R. Pant', venue: 'Ekana Stadium, Lucknow', titles: 0 },
  // WPL
  { short: 'MIW', name: 'Mumbai Indians W', group: 'WPL', captain: 'H. Kaur', venue: 'Brabourne Stadium, Mumbai', titles: 2 },
  { short: 'RCBW', name: 'Royal Challengers Bengaluru W', group: 'WPL', captain: 'S. Mandhana', venue: 'M. Chinnaswamy, Bengaluru', titles: 1 },
  { short: 'DCW', name: 'Delhi Capitals W', group: 'WPL', captain: 'M. Lanning', venue: 'Arun Jaitley, Delhi', titles: 0 },
  { short: 'UPW', name: 'UP Warriorz', group: 'WPL', captain: 'D. Sharma', venue: 'Ekana Stadium, Lucknow', titles: 0 },
  { short: 'GGW', name: 'Gujarat Giants W', group: 'WPL', captain: 'A. Gardner', venue: 'Narendra Modi, Ahmedabad', titles: 0 },
  // SA20
  { short: 'SEC', name: 'Sunrisers Eastern Cape', group: 'SA20', captain: 'A. Markram', venue: "St George's Park, Gqeberha", titles: 2 },
  { short: 'MICT', name: 'MI Cape Town', group: 'SA20', captain: 'R. Khan', venue: 'Newlands, Cape Town', titles: 1 },
  { short: 'DSG', name: 'Durban Super Giants', group: 'SA20', captain: 'K. Maharaj', venue: 'Kingsmead, Durban', titles: 0 },
  { short: 'PR', name: 'Paarl Royals', group: 'SA20', captain: 'D. Miller', venue: 'Boland Park, Paarl', titles: 0 },
  { short: 'JSK', name: 'Joburg Super Kings', group: 'SA20', captain: 'F. du Plessis', venue: 'Wanderers, Johannesburg', titles: 0 },
  { short: 'PC', name: 'Pretoria Capitals', group: 'SA20', captain: 'W. Parnell', venue: 'SuperSport Park, Centurion', titles: 0 },
  // BBL
  { short: 'PS', name: 'Perth Scorchers', group: 'BBL', captain: 'A. Turner', venue: 'Optus Stadium, Perth', titles: 5 },
  { short: 'SS', name: 'Sydney Sixers', group: 'BBL', captain: 'M. Henriques', venue: 'SCG, Sydney', titles: 3 },
  { short: 'BH', name: 'Brisbane Heat', group: 'BBL', captain: 'U. Khawaja', venue: 'The Gabba, Brisbane', titles: 2 },
  { short: 'AS', name: 'Adelaide Strikers', group: 'BBL', captain: 'M. Short', venue: 'Adelaide Oval, Adelaide', titles: 1 },
  { short: 'MS', name: 'Melbourne Stars', group: 'BBL', captain: 'M. Stoinis', venue: 'MCG, Melbourne', titles: 0 },
  { short: 'HH', name: 'Hobart Hurricanes', group: 'BBL', captain: 'N. Ellis', venue: 'Bellerive Oval, Hobart', titles: 0 },
  // MLC
  { short: 'WSH', name: 'Washington Freedom', group: 'MLC', captain: 'G. Maxwell', venue: 'Grand Prairie, Texas', titles: 1 },
  { short: 'MINY', name: 'MI New York', group: 'MLC', captain: 'N. Pooran', venue: 'Grand Prairie, Texas', titles: 1 },
  { short: 'TSK', name: 'Texas Super Kings', group: 'MLC', captain: 'F. du Plessis', venue: 'Grand Prairie, Texas', titles: 0 },
  { short: 'SFU', name: 'San Francisco Unicorns', group: 'MLC', captain: 'C. Anderson', venue: 'Oakland Coliseum, CA', titles: 0 },
  { short: 'SEA', name: 'Seattle Orcas', group: 'MLC', captain: 'H. Klaasen', venue: 'Morrisville, NC', titles: 0 },
  { short: 'LAKR', name: 'LA Knight Riders', group: 'MLC', captain: 'S. Narine', venue: 'Grand Prairie, Texas', titles: 0 },
];

export interface StatLeader {
  rank: number;
  player: string;
  team: string;
  teamShort: string;
  flag?: string;
  value: string;
  sub: string;
}

export interface StatsCategoryData {
  id: 'runs' | 'wickets' | 'sixes' | 'sr' | 'economy';
  title: string;
  badge: string;
  leaders: StatLeader[];
}

export const STATS_CORNER: Record<'IPL' | 'WPL' | 'ICC T20I', StatsCategoryData[]> = {
  IPL: [
    {
      id: 'runs',
      title: 'Most Runs',
      badge: 'ORANGE CAP',
      leaders: [
        { rank: 1, player: 'S. Sudharsan', team: 'GT', teamShort: 'GT', value: '759', sub: '15 inns • Avg 54.2' },
        { rank: 2, player: 'S. Yadav', team: 'MI', teamShort: 'MI', value: '717', sub: '16 inns • SR 167.9' },
        { rank: 3, player: 'V. Kohli', team: 'RCB', teamShort: 'RCB', value: '657', sub: '15 inns • 8×50' },
        { rank: 4, player: 'S. Gill', team: 'GT', teamShort: 'GT', value: '650', sub: '15 inns • SR 155.8' },
        { rank: 5, player: 'M. Marsh', team: 'LSG', teamShort: 'LSG', value: '627', sub: '13 inns • 1×100' },
      ],
    },
    {
      id: 'wickets',
      title: 'Most Wickets',
      badge: 'PURPLE CAP',
      leaders: [
        { rank: 1, player: 'P. Krishna', team: 'GT', teamShort: 'GT', value: '25', sub: '15 mat • Econ 8.27' },
        { rank: 2, player: 'N. Ahmad', team: 'CSK', teamShort: 'CSK', value: '24', sub: '14 mat • Econ 8.16' },
        { rank: 3, player: 'J. Hazlewood', team: 'RCB', teamShort: 'RCB', value: '22', sub: '12 mat • Econ 8.77' },
        { rank: 4, player: 'T. Boult', team: 'MI', teamShort: 'MI', value: '22', sub: '16 mat • Econ 8.96' },
        { rank: 5, player: 'A. Singh', team: 'PBKS', teamShort: 'PBKS', value: '21', sub: '17 mat • Econ 8.88' },
      ],
    },
    {
      id: 'sixes',
      title: 'Most Sixes',
      badge: 'POWER HITTERS',
      leaders: [
        { rank: 1, player: 'N. Pooran', team: 'LSG', teamShort: 'LSG', value: '40', sub: '14 inns • SR 196.2' },
        { rank: 2, player: 'S. Iyer', team: 'PBKS', teamShort: 'PBKS', value: '39', sub: '17 inns • SR 175.1' },
        { rank: 3, player: 'S. Yadav', team: 'MI', teamShort: 'MI', value: '38', sub: '16 inns • SR 167.9' },
        { rank: 4, player: 'M. Marsh', team: 'LSG', teamShort: 'LSG', value: '37', sub: '13 inns • SR 163.7' },
        { rank: 5, player: 'A. Sharma', team: 'SRH', teamShort: 'SRH', value: '28', sub: '13 inns • SR 193.4' },
      ],
    },
    {
      id: 'economy',
      title: 'Best Economy',
      badge: 'MISERS',
      leaders: [
        { rank: 1, player: 'J. Bumrah', team: 'MI', teamShort: 'MI', value: '6.67', sub: '12 mat • 18 wkts' },
        { rank: 2, player: 'K. Yadav', team: 'DC', teamShort: 'DC', value: '7.07', sub: '14 mat • 15 wkts' },
        { rank: 3, player: 'S. Narine', team: 'KKR', teamShort: 'KKR', value: '7.80', sub: '12 mat • 12 wkts' },
        { rank: 4, player: 'V. Chakravarthy', team: 'KKR', teamShort: 'KKR', value: '7.62', sub: '13 mat • 17 wkts' },
        { rank: 5, player: 'N. Ahmad', team: 'CSK', teamShort: 'CSK', value: '8.16', sub: '14 mat • 24 wkts' },
      ],
    },
  ],
  WPL: [
    {
      id: 'runs',
      title: 'Most Runs',
      badge: 'ORANGE CAP',
      leaders: [
        { rank: 1, player: 'N. Sciver-Brunt', team: 'MIW', teamShort: 'MIW', value: '523', sub: '10 inns • Avg 65.4' },
        { rank: 2, player: 'E. Perry', team: 'RCBW', teamShort: 'RCBW', value: '372', sub: '8 inns • Avg 93.0' },
        { rank: 3, player: 'H. Matthews', team: 'MIW', teamShort: 'MIW', value: '307', sub: '10 inns • SR 125.3' },
        { rank: 4, player: 'S. Verma', team: 'DCW', teamShort: 'DCW', value: '304', sub: '9 inns • SR 152.7' },
        { rank: 5, player: 'S. Mandhana', team: 'RCBW', teamShort: 'RCBW', value: '295', sub: '8 inns • SR 138.4' },
      ],
    },
    {
      id: 'wickets',
      title: 'Most Wickets',
      badge: 'PURPLE CAP',
      leaders: [
        { rank: 1, player: 'A. Kerr', team: 'MIW', teamShort: 'MIW', value: '18', sub: '10 mat • Econ 7.75' },
        { rank: 2, player: 'H. Matthews', team: 'MIW', teamShort: 'MIW', value: '18', sub: '10 mat • Econ 7.80' },
        { rank: 3, player: 'N. Sciver-Brunt', team: 'MIW', teamShort: 'MIW', value: '12', sub: '10 mat • Econ 7.92' },
        { rank: 4, player: 'J. Jonassen', team: 'DCW', teamShort: 'DCW', value: '13', sub: '8 mat • Econ 7.45' },
        { rank: 5, player: 'R. Singh', team: 'RCBW', teamShort: 'RCBW', value: '10', sub: '8 mat • Econ 7.12' },
      ],
    },
  ],
  'ICC T20I': [
    {
      id: 'runs',
      title: 'Most Runs',
      badge: 'T20I LEADERS',
      leaders: [
        { rank: 1, player: 'T. Head', team: 'AUS', teamShort: 'AUS', flag: 'AUS', value: '624', sub: '16 inns • SR 178.2' },
        { rank: 2, player: 'S. Yadav', team: 'IND', teamShort: 'IND', flag: 'IND', value: '588', sub: '17 inns • SR 164.5' },
        { rank: 3, player: 'P. Salt', team: 'ENG', teamShort: 'ENG', flag: 'ENG', value: '542', sub: '15 inns • 2×100' },
        { rank: 4, player: 'N. Pooran', team: 'WI', teamShort: 'WI', flag: 'WI', value: '519', sub: '18 inns • SR 158.9' },
        { rank: 5, player: 'Y. Jaiswal', team: 'IND', teamShort: 'IND', flag: 'IND', value: '496', sub: '13 inns • SR 161.0' },
      ],
    },
    {
      id: 'wickets',
      title: 'Most Wickets',
      badge: 'TOP BOWLERS',
      leaders: [
        { rank: 1, player: 'A. Singh', team: 'IND', teamShort: 'IND', flag: 'IND', value: '36', sub: '18 mat • Econ 7.49' },
        { rank: 2, player: 'A. Zampa', team: 'AUS', teamShort: 'AUS', flag: 'AUS', value: '29', sub: '16 mat • Econ 7.12' },
        { rank: 3, player: 'R. Khan', team: 'AFG', teamShort: 'AFG', flag: 'AFG', value: '27', sub: '14 mat • Econ 6.38' },
        { rank: 4, player: 'V. Chakravarthy', team: 'IND', teamShort: 'IND', flag: 'IND', value: '26', sub: '11 mat • Econ 7.04' },
        { rank: 5, player: 'K. Rabada', team: 'SA', teamShort: 'SA', flag: 'SA', value: '24', sub: '15 mat • Econ 7.65' },
      ],
    },
  ],
};

export interface RankingEntry {
  rank: number;
  name: string;
  team: string;
  flag: string;
  rating: number;
  delta: number; // +1, -1, 0
}

export type RankingFormat = 'T20I' | 'ODI' | 'TEST';
export type RankingRole = 'Teams' | 'Batters' | 'Bowlers' | 'All-Rounders';

export const ICC_RANKINGS: Record<
  'men' | 'women',
  Record<RankingFormat, Record<RankingRole, RankingEntry[]>>
> = {
  men: {
    T20I: {
      Teams: [
        { rank: 1, name: 'India', team: 'IND', flag: 'IND', rating: 271, delta: 0 },
        { rank: 2, name: 'Australia', team: 'AUS', flag: 'AUS', rating: 262, delta: 1 },
        { rank: 3, name: 'England', team: 'ENG', flag: 'ENG', rating: 254, delta: -1 },
        { rank: 4, name: 'New Zealand', team: 'NZ', flag: 'NZ', rating: 251, delta: 1 },
        { rank: 5, name: 'West Indies', team: 'WI', flag: 'WI', rating: 249, delta: -1 },
        { rank: 6, name: 'South Africa', team: 'SA', flag: 'SA', rating: 246, delta: 0 },
        { rank: 7, name: 'Pakistan', team: 'PAK', flag: 'PAK', rating: 238, delta: 0 },
        { rank: 8, name: 'Sri Lanka', team: 'SL', flag: 'SL', rating: 231, delta: 1 },
      ],
      Batters: [
        { rank: 1, name: 'Abhishek Sharma', team: 'IND', flag: 'IND', rating: 882, delta: 1 },
        { rank: 2, name: 'Travis Head', team: 'AUS', flag: 'AUS', rating: 846, delta: -1 },
        { rank: 3, name: 'Phil Salt', team: 'ENG', flag: 'ENG', rating: 829, delta: 0 },
        { rank: 4, name: 'Suryakumar Yadav', team: 'IND', flag: 'IND', rating: 794, delta: 1 },
        { rank: 5, name: 'Tilak Varma', team: 'IND', flag: 'IND', rating: 785, delta: 2 },
      ],
      Bowlers: [
        { rank: 1, name: 'Varun Chakravarthy', team: 'IND', flag: 'IND', rating: 752, delta: 1 },
        { rank: 2, name: 'Rashid Khan', team: 'AFG', flag: 'AFG', rating: 734, delta: 0 },
        { rank: 3, name: 'Adil Rashid', team: 'ENG', flag: 'ENG', rating: 721, delta: -2 },
        { rank: 4, name: 'Arshdeep Singh', team: 'IND', flag: 'IND', rating: 708, delta: 1 },
        { rank: 5, name: 'Adam Zampa', team: 'AUS', flag: 'AUS', rating: 699, delta: 0 },
      ],
      'All-Rounders': [
        { rank: 1, name: 'Hardik Pandya', team: 'IND', flag: 'IND', rating: 252, delta: 0 },
        { rank: 2, name: 'Liam Livingstone', team: 'ENG', flag: 'ENG', rating: 236, delta: 1 },
        { rank: 3, name: 'Wanindu Hasaranga', team: 'SL', flag: 'SL', rating: 229, delta: -1 },
        { rank: 4, name: 'Marcus Stoinis', team: 'AUS', flag: 'AUS', rating: 215, delta: 0 },
      ],
    },
    ODI: {
      Teams: [
        { rank: 1, name: 'India', team: 'IND', flag: 'IND', rating: 124, delta: 0 },
        { rank: 2, name: 'Australia', team: 'AUS', flag: 'AUS', rating: 116, delta: 0 },
        { rank: 3, name: 'South Africa', team: 'SA', flag: 'SA', rating: 110, delta: 1 },
        { rank: 4, name: 'New Zealand', team: 'NZ', flag: 'NZ', rating: 108, delta: -1 },
        { rank: 5, name: 'Pakistan', team: 'PAK', flag: 'PAK', rating: 104, delta: 0 },
        { rank: 6, name: 'England', team: 'ENG', flag: 'ENG', rating: 98, delta: 0 },
      ],
      Batters: [
        { rank: 1, name: 'Shubman Gill', team: 'IND', flag: 'IND', rating: 816, delta: 1 },
        { rank: 2, name: 'Rohit Sharma', team: 'IND', flag: 'IND', rating: 782, delta: 0 },
        { rank: 3, name: 'Virat Kohli', team: 'IND', flag: 'IND', rating: 758, delta: -1 },
        { rank: 4, name: 'Babar Azam', team: 'PAK', flag: 'PAK', rating: 751, delta: 0 },
        { rank: 5, name: 'Heinrich Klaasen', team: 'SA', flag: 'SA', rating: 744, delta: 1 },
      ],
      Bowlers: [
        { rank: 1, name: 'Kuldeep Yadav', team: 'IND', flag: 'IND', rating: 694, delta: 1 },
        { rank: 2, name: 'Shaheen Afridi', team: 'PAK', flag: 'PAK', rating: 681, delta: -1 },
        { rank: 3, name: 'Jasprit Bumrah', team: 'IND', flag: 'IND', rating: 676, delta: 0 },
        { rank: 4, name: 'Kagiso Rabada', team: 'SA', flag: 'SA', rating: 668, delta: 1 },
      ],
      'All-Rounders': [
        { rank: 1, name: 'Ravindra Jadeja', team: 'IND', flag: 'IND', rating: 312, delta: 1 },
        { rank: 2, name: 'Mohammad Nabi', team: 'AFG', flag: 'AFG', rating: 298, delta: -1 },
        { rank: 3, name: 'Glenn Maxwell', team: 'AUS', flag: 'AUS', rating: 281, delta: 0 },
      ],
    },
    TEST: {
      Teams: [
        { rank: 1, name: 'Australia', team: 'AUS', flag: 'AUS', rating: 126, delta: 0 },
        { rank: 2, name: 'South Africa', team: 'SA', flag: 'SA', rating: 115, delta: 1 },
        { rank: 3, name: 'India', team: 'IND', flag: 'IND', rating: 111, delta: -1 },
        { rank: 4, name: 'England', team: 'ENG', flag: 'ENG', rating: 105, delta: 0 },
        { rank: 5, name: 'New Zealand', team: 'NZ', flag: 'NZ', rating: 96, delta: 0 },
      ],
      Batters: [
        { rank: 1, name: 'Joe Root', team: 'ENG', flag: 'ENG', rating: 895, delta: 0 },
        { rank: 2, name: 'Harry Brook', team: 'ENG', flag: 'ENG', rating: 876, delta: 1 },
        { rank: 3, name: 'Kane Williamson', team: 'NZ', flag: 'NZ', rating: 867, delta: -1 },
        { rank: 4, name: 'Yashasvi Jaiswal', team: 'IND', flag: 'IND', rating: 847, delta: 0 },
      ],
      Bowlers: [
        { rank: 1, name: 'Jasprit Bumrah', team: 'IND', flag: 'IND', rating: 908, delta: 0 },
        { rank: 2, name: 'Kagiso Rabada', team: 'SA', flag: 'SA', rating: 856, delta: 0 },
        { rank: 3, name: 'Pat Cummins', team: 'AUS', flag: 'AUS', rating: 841, delta: 1 },
        { rank: 4, name: 'Josh Hazlewood', team: 'AUS', flag: 'AUS', rating: 829, delta: -1 },
      ],
      'All-Rounders': [
        { rank: 1, name: 'Ravindra Jadeja', team: 'IND', flag: 'IND', rating: 400, delta: 0 },
        { rank: 2, name: 'Marco Jansen', team: 'SA', flag: 'SA', rating: 318, delta: 1 },
        { rank: 3, name: 'Ben Stokes', team: 'ENG', flag: 'ENG', rating: 294, delta: -1 },
      ],
    },
  },
  women: {
    T20I: {
      Teams: [
        { rank: 1, name: 'Australia W', team: 'AUS', flag: 'AUS', rating: 298, delta: 0 },
        { rank: 2, name: 'England W', team: 'ENG', flag: 'ENG', rating: 281, delta: 0 },
        { rank: 3, name: 'India W', team: 'IND', flag: 'IND', rating: 263, delta: 0 },
        { rank: 4, name: 'New Zealand W', team: 'NZ', flag: 'NZ', rating: 256, delta: 1 },
        { rank: 5, name: 'South Africa W', team: 'SA', flag: 'SA', rating: 252, delta: -1 },
      ],
      Batters: [
        { rank: 1, name: 'Beth Mooney', team: 'AUS', flag: 'AUS', rating: 794, delta: 0 },
        { rank: 2, name: 'Smriti Mandhana', team: 'IND', flag: 'IND', rating: 771, delta: 1 },
        { rank: 3, name: 'Laura Wolvaardt', team: 'SA', flag: 'SA', rating: 749, delta: -1 },
        { rank: 4, name: 'Hayley Matthews', team: 'WI', flag: 'WI', rating: 731, delta: 0 },
      ],
      Bowlers: [
        { rank: 1, name: 'Sophie Ecclestone', team: 'ENG', flag: 'ENG', rating: 768, delta: 0 },
        { rank: 2, name: 'Deepti Sharma', team: 'IND', flag: 'IND', rating: 732, delta: 1 },
        { rank: 3, name: 'Megan Schutt', team: 'AUS', flag: 'AUS', rating: 719, delta: -1 },
        { rank: 4, name: 'Amelia Kerr', team: 'NZ', flag: 'NZ', rating: 704, delta: 0 },
      ],
      'All-Rounders': [
        { rank: 1, name: 'Hayley Matthews', team: 'WI', flag: 'WI', rating: 505, delta: 0 },
        { rank: 2, name: 'Amelia Kerr', team: 'NZ', flag: 'NZ', rating: 446, delta: 1 },
        { rank: 3, name: 'Ashleigh Gardner', team: 'AUS', flag: 'AUS', rating: 421, delta: -1 },
      ],
    },
    ODI: {
      Teams: [
        { rank: 1, name: 'Australia W', team: 'AUS', flag: 'AUS', rating: 162, delta: 0 },
        { rank: 2, name: 'England W', team: 'ENG', flag: 'ENG', rating: 127, delta: 0 },
        { rank: 3, name: 'India W', team: 'IND', flag: 'IND', rating: 121, delta: 1 },
        { rank: 4, name: 'South Africa W', team: 'SA', flag: 'SA', rating: 112, delta: -1 },
      ],
      Batters: [
        { rank: 1, name: 'Laura Wolvaardt', team: 'SA', flag: 'SA', rating: 773, delta: 0 },
        { rank: 2, name: 'Smriti Mandhana', team: 'IND', flag: 'IND', rating: 762, delta: 1 },
        { rank: 3, name: 'Nat Sciver-Brunt', team: 'ENG', flag: 'ENG', rating: 741, delta: -1 },
      ],
      Bowlers: [
        { rank: 1, name: 'Sophie Ecclestone', team: 'ENG', flag: 'ENG', rating: 770, delta: 0 },
        { rank: 2, name: 'Ashleigh Gardner', team: 'AUS', flag: 'AUS', rating: 718, delta: 1 },
        { rank: 3, name: 'Megan Schutt', team: 'AUS', flag: 'AUS', rating: 702, delta: -1 },
      ],
      'All-Rounders': [
        { rank: 1, name: 'Ashleigh Gardner', team: 'AUS', flag: 'AUS', rating: 472, delta: 0 },
        { rank: 2, name: 'Nat Sciver-Brunt', team: 'ENG', flag: 'ENG', rating: 451, delta: 0 },
        { rank: 3, name: 'Deepti Sharma', team: 'IND', flag: 'IND', rating: 410, delta: 1 },
      ],
    },
    TEST: {
      Teams: [
        { rank: 1, name: 'Australia W', team: 'AUS', flag: 'AUS', rating: 158, delta: 0 },
        { rank: 2, name: 'England W', team: 'ENG', flag: 'ENG', rating: 129, delta: 0 },
        { rank: 3, name: 'India W', team: 'IND', flag: 'IND', rating: 124, delta: 0 },
      ],
      Batters: [
        { rank: 1, name: 'Annabel Sutherland', team: 'AUS', flag: 'AUS', rating: 768, delta: 1 },
        { rank: 2, name: 'Smriti Mandhana', team: 'IND', flag: 'IND', rating: 752, delta: 0 },
        { rank: 3, name: 'Ellyse Perry', team: 'AUS', flag: 'AUS', rating: 739, delta: -1 },
      ],
      Bowlers: [
        { rank: 1, name: 'Sophie Ecclestone', team: 'ENG', flag: 'ENG', rating: 811, delta: 0 },
        { rank: 2, name: 'Deepti Sharma', team: 'IND', flag: 'IND', rating: 764, delta: 1 },
      ],
      'All-Rounders': [
        { rank: 1, name: 'Ellyse Perry', team: 'AUS', flag: 'AUS', rating: 418, delta: 0 },
        { rank: 2, name: 'Deepti Sharma', team: 'IND', flag: 'IND', rating: 392, delta: 1 },
      ],
    },
  },
};

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: 'ICC' | 'IPL' | 'Women' | 'Stats';
  timeAgo: string;
  readTime: string;
  accent: string;
  featured?: boolean;
}

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'n1',
    title: 'IND vs AUS Live Thriller: Powerplay Blitz Sets Up High-Scoring Ahmedabad Clash',
    summary: 'Openers race past 10 an over as both sides trade boundaries and wickets in a pulsating T20I battle.',
    body: 'India and Australia are putting on a fireworks display at the Narendra Modi Stadium. With dew expected late in the evening, every powerplay run and middle-overs breakthrough could swing win probability decisively.',
    category: 'ICC',
    timeAgo: '8m ago',
    readTime: '3 min read',
    accent: '#0284c7',
    featured: true,
  },
  {
    id: 'n2',
    title: 'IPL 2026 Points Table Tightens as MI, RCB & CSK Battle for Top Two',
    summary: 'Net Run Rate separates the leading pack with all 10 franchises pushing toward the playoff cutoff.',
    body: 'With four teams locked tightly at the top of the 10-team IPL standings, every high-margin victory now carries double value. Mumbai Indians and Royal Challengers Bengaluru currently edge ahead on NRR.',
    category: 'IPL',
    timeAgo: '42m ago',
    readTime: '2 min read',
    accent: '#2563eb',
  },
  {
    id: 'n3',
    title: 'WPL 2026: Mandhana & Perry Lead RCBW Charge Against Reigning Force MIW',
    summary: 'Two of the league’s biggest match-winners face off at Chinnaswamy in front of a packed crowd.',
    body: 'Smriti Mandhana and Ellyse Perry have built a dominant partnership record at home, while Harmanpreet Kaur and Nat Sciver-Brunt bring relentless death-overs firepower for Mumbai Indians Women.',
    category: 'Women',
    timeAgo: '1h ago',
    readTime: '3 min read',
    accent: '#ec4899',
  },
  {
    id: 'n4',
    title: 'Numbers Game: Why Death-Over Dot Balls Decide 70% of Close T20 Chases',
    summary: 'Breaking down how Bumrah, Pathirana, and Hazlewood squeeze scoring windows in overs 17–20.',
    body: 'Ball-by-ball tracking shows that delivering just two dot balls in the 18th over drops a chasing team’s win probability by an average of 14 percentage points — often more decisive than a single wicket.',
    category: 'Stats',
    timeAgo: '3h ago',
    readTime: '4 min read',
    accent: '#10b981',
  },
  {
    id: 'n5',
    title: 'SA20, BBL & MLC Expand Global Calendar with Men’s & Women’s Showdowns',
    summary: 'Cross-league stars gear up for back-to-back franchise seasons across South Africa, Australia, and the USA.',
    body: 'With year-wise standings now tracked from 2023 through 2027, fans can follow champions, form streaks, and upcoming franchise fixtures across all eight men’s and women’s leagues in one hub.',
    category: 'IPL',
    timeAgo: '5h ago',
    readTime: '3 min read',
    accent: '#f59e0b',
  },
];
