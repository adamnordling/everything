import { leagueOfLegends } from './leagueOfLegends';
import type { Product } from './types';
import { typescript } from './typescript';

export type { Change, Group, Notes, Product, Skin, Summary, Verdict, Version } from './types';

/** Every product the tool can show, in the order of its menu. */
export const PRODUCTS: readonly Product[] = [leagueOfLegends, typescript];
