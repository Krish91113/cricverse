import { FranchiseDefinition } from '@cricverse/shared-types';

/**
 * Original fictional franchises for CricVerse IPL Auction Arena.
 * No official IPL names, logos, or trademarked crests are used (FRD §2.2 & §8.2).
 */
export const AUCTION_FRANCHISES: FranchiseDefinition[] = [
  {
    key: 'mumbai-mariners',
    name: 'Mumbai Mariners',
    shortCode: 'MM',
    city: 'Mumbai',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F59E0B',
    tagline: 'Ride the Tide',
  },
  {
    key: 'chennai-strikers',
    name: 'Chennai Strikers',
    shortCode: 'CS',
    city: 'Chennai',
    primaryColor: '#EAB308',
    secondaryColor: '#1E293B',
    tagline: 'Strike with Calm',
  },
  {
    key: 'bengaluru-blasters',
    name: 'Bengaluru Blasters',
    shortCode: 'BB',
    city: 'Bengaluru',
    primaryColor: '#DC2626',
    secondaryColor: '#111827',
    tagline: 'Bold Ignition',
  },
  {
    key: 'kolkata-chargers',
    name: 'Kolkata Chargers',
    shortCode: 'KC',
    city: 'Kolkata',
    primaryColor: '#7C3AED',
    secondaryColor: '#FBBF24',
    tagline: 'Charge Every Over',
  },
  {
    key: 'hyderabad-hawks',
    name: 'Hyderabad Hawks',
    shortCode: 'HH',
    city: 'Hyderabad',
    primaryColor: '#EA580C',
    secondaryColor: '#0F172A',
    tagline: 'Soar Above All',
  },
  {
    key: 'delhi-dynamos',
    name: 'Delhi Dynamos',
    shortCode: 'DD',
    city: 'Delhi',
    primaryColor: '#2563EB',
    secondaryColor: '#EF4444',
    tagline: 'Capital Thunder',
  },
  {
    key: 'jaipur-jaguars',
    name: 'Jaipur Jaguars',
    shortCode: 'JJ',
    city: 'Jaipur',
    primaryColor: '#DB2777',
    secondaryColor: '#06B6D4',
    tagline: 'Desert Speed',
  },
  {
    key: 'punjab-panthers',
    name: 'Punjab Panthers',
    shortCode: 'PP',
    city: 'Chandigarh',
    primaryColor: '#E11D48',
    secondaryColor: '#CBD5E1',
    tagline: 'Fierce & Fearless',
  },
  {
    key: 'gujarat-guardians',
    name: 'Gujarat Guardians',
    shortCode: 'GG',
    city: 'Ahmedabad',
    primaryColor: '#0F766E',
    secondaryColor: '#0EA5E9',
    tagline: 'Hold the Fortress',
  },
  {
    key: 'lucknow-lancers',
    name: 'Lucknow Lancers',
    shortCode: 'LL',
    city: 'Lucknow',
    primaryColor: '#06B6D4',
    secondaryColor: '#F97316',
    tagline: 'Precision & Power',
  },
];

export const FRANCHISE_MAP: Map<string, FranchiseDefinition> = new Map(
  AUCTION_FRANCHISES.map((f) => [f.key, f]),
);

export function getFranchiseByKey(key: string | null | undefined): FranchiseDefinition | undefined {
  if (!key) return undefined;
  return FRANCHISE_MAP.get(key);
}
