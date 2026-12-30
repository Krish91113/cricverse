import { FranchiseDefinition } from '@cricverse/shared-types';

/**
 * 10 IPL-inspired franchises for CricVerse Auction Arena with real full names,
 * official short codes, and iconic team color palettes.
 * Visual emblems are custom-drawn original vector crests rendered by <FranchiseLogo />.
 */
export const AUCTION_FRANCHISES: FranchiseDefinition[] = [
  {
    key: 'mumbai-indians',
    name: 'Mumbai Indians',
    shortCode: 'MI',
    city: 'Mumbai',
    primaryColor: '#004BA0',
    secondaryColor: '#D1AB3E',
    tagline: 'Blue & Gold Legacy',
  },
  {
    key: 'chennai-super-kings',
    name: 'Chennai Super Kings',
    shortCode: 'CSK',
    city: 'Chennai',
    primaryColor: '#FDB913',
    secondaryColor: '#0081E9',
    tagline: 'Yellow Brigade',
  },
  {
    key: 'royal-challengers-bengaluru',
    name: 'Royal Challengers Bengaluru',
    shortCode: 'RCB',
    city: 'Bengaluru',
    primaryColor: '#C8102E',
    secondaryColor: '#1C1C1C',
    tagline: 'Red & Gold Fire',
  },
  {
    key: 'kolkata-knight-riders',
    name: 'Kolkata Knight Riders',
    shortCode: 'KKR',
    city: 'Kolkata',
    primaryColor: '#3A225D',
    secondaryColor: '#ECAE18',
    tagline: 'Purple & Gold Knights',
  },
  {
    key: 'sunrisers-hyderabad',
    name: 'Sunrisers Hyderabad',
    shortCode: 'SRH',
    city: 'Hyderabad',
    primaryColor: '#F26522',
    secondaryColor: '#141414',
    tagline: 'Orange Army Rise',
  },
  {
    key: 'delhi-capitals',
    name: 'Delhi Capitals',
    shortCode: 'DC',
    city: 'Delhi',
    primaryColor: '#004C93',
    secondaryColor: '#EF1B23',
    tagline: 'Capital Thunder',
  },
  {
    key: 'rajasthan-royals',
    name: 'Rajasthan Royals',
    shortCode: 'RR',
    city: 'Jaipur',
    primaryColor: '#EA1A85',
    secondaryColor: '#17449B',
    tagline: 'Royal Pink Pride',
  },
  {
    key: 'punjab-kings',
    name: 'Punjab Kings',
    shortCode: 'PBKS',
    city: 'Chandigarh',
    primaryColor: '#D71920',
    secondaryColor: '#CBD5E1',
    tagline: 'Fierce & Fearless',
  },
  {
    key: 'gujarat-titans',
    name: 'Gujarat Titans',
    shortCode: 'GT',
    city: 'Ahmedabad',
    primaryColor: '#1C2A48',
    secondaryColor: '#C8A85B',
    tagline: 'Fortress of Grit',
  },
  {
    key: 'lucknow-super-giants',
    name: 'Lucknow Super Giants',
    shortCode: 'LSG',
    city: 'Lucknow',
    primaryColor: '#0057A8',
    secondaryColor: '#F26522',
    tagline: 'Giant Ambition',
  },
];

const LEGACY_KEY_MAP: Record<string, string> = {
  'mumbai-mariners': 'mumbai-indians',
  'chennai-strikers': 'chennai-super-kings',
  'bengaluru-blasters': 'royal-challengers-bengaluru',
  'kolkata-chargers': 'kolkata-knight-riders',
  'hyderabad-hawks': 'sunrisers-hyderabad',
  'delhi-dynamos': 'delhi-capitals',
  'jaipur-jaguars': 'rajasthan-royals',
  'punjab-panthers': 'punjab-kings',
  'gujarat-guardians': 'gujarat-titans',
  'lucknow-lancers': 'lucknow-super-giants',
};

export const FRANCHISE_MAP: Map<string, FranchiseDefinition> = new Map(
  AUCTION_FRANCHISES.map((f) => [f.key, f]),
);

export function getFranchiseByKey(key: string | null | undefined): FranchiseDefinition | undefined {
  if (!key) return undefined;
  return FRANCHISE_MAP.get(key) ?? FRANCHISE_MAP.get(LEGACY_KEY_MAP[key] ?? '');
}
