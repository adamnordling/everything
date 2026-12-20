import { leagueOfLegends } from './leagueOfLegends';
import { blackDesert, teamfightTactics } from './pending';
import type { Product } from './types';
import { typescript } from './typescript';

export type { Change, Group, Note, Notes, Product, Skin, Summary, Verdict, Version } from './types';

/** Every product the tool can show, in the order of its menu. */
export const PRODUCTS: readonly Product[] = [leagueOfLegends, teamfightTactics, blackDesert, typescript];
