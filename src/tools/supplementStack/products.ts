import type { Pack } from './packs';

/** When the prices below were read, straight from each shop's product page. They change, so check the shop. */
export const CHECKED = '15 December 2026';

/** Ingredient quality: S has the best form and an honest label, A is good, B works but has a catch. */
export type Tier = 'S' | 'A' | 'B';

export interface Offer {
    store: string;
    url: string;
    /** Shelf price in SEK incl. VAT for the whole pack; null when it could not be read. */
    price: number | null;
    stock?: 'In stock' | 'Back-order';
    /** A campaign price, which can end at any time. */
    sale?: boolean;
}

export interface Product {
    id: string;
    brand: string;
    name: string;
    pack: Pack;
    /** The form of the active ingredient. */
    form: string;
    /** What one unit holds, as the label states it. */
    content: string;
    /** Units in the pack, and what a unit is: a capsule, a tablet or a serving. */
    count: number;
    unit: string;
    /** How much of each active ingredient one unit holds, in the units a supplement's `parts` name. */
    amounts: Readonly<Record<string, number>>;
    /** The full label, per unit, as `NUTRIENTS` keys. */
    label?: Readonly<Record<string, number>>;
    /** My rating of the forms used, 0-15: absorbable, active forms score high. Multivitamins only. */
    formScore?: number;
    offers: readonly Offer[];
}

/** A product and how many units of it a day. */
export interface Item {
    id: string;
    perDay: number;
}

/** One entry on a supplement's list: one product, or several that are taken together. */
export interface Choice {
    tier: Tier;
    items: readonly Item[];
    /** In plain words, why it sits where it does. */
    why: string;
    drawback: string;
}

const apotea = (slug: string): string => `https://www.apotea.se/${slug}`;
const gym = (path: string): string => `https://www.gymgrossisten.com/${path}`;
const bulk = (path: string): string => `https://www.bulk.com/se/products/${path}`;

const stock = 'In stock' as const;

export const ALL_PRODUCTS: readonly Product[] = [
    {
        id: 'holistic-k2d3',
        brand: 'Holistic',
        name: 'K2 + D3 in olive oil, 60 capsules',
        pack: {
            shape: 'bottle',
            body: '#f7f7f5',
            cap: '#f1f1ee',
            label: '#f7f7f5',
            ink: '#1f2a44',
            brand: '#1f2a44',
            name: 'HOLISTIC',
            title: 'K2+D3 I OLJA'
        },
        form: 'D3 and K2 (MK-7) dissolved in olive oil',
        content: '50 µg (2,000 IE) D3 + 45 µg K2',
        count: 60,
        unit: 'capsule',
        amounts: { d3: 2000, k2: 45 },
        offers: [{ store: 'Apotea', url: apotea('holistic-k2d3-i-olja-60-kapslar'), price: 260, stock }]
    },
    {
        id: 'viterna-d3k2',
        brand: 'Viterna',
        name: 'D3 + K2, 90 capsules',
        pack: {
            shape: 'tub',
            body: '#eef1f4',
            cap: '#f8f8f8',
            label: '#eef1f4',
            ink: '#111827',
            brand: '#111827',
            name: 'VITERNA',
            title: 'D3+K2'
        },
        form: 'D3 (cholecalciferol) and K2 as MK-7, with piperine',
        content: '62.5 µg (2,500 IE) D3 + 100 µg K2 (MK-7) + 5 mg piperine',
        count: 90,
        unit: 'capsule',
        amounts: { d3: 2500, k2: 100 },
        offers: [{ store: 'Apotea', url: apotea('viterna-d3-k2-90-kapslar'), price: 154, stock }]
    },
    {
        id: 'star-k2d3',
        brand: 'Star Nutrition',
        name: 'Vitamin K2-D3, 140 capsules',
        pack: {
            shape: 'bottle',
            body: '#1f2937',
            cap: '#111827',
            label: '#e5e7eb',
            ink: '#111827',
            brand: '#111827',
            name: 'STAR',
            title: 'K2-D3'
        },
        form: 'D3 (from algae) and K2 as MK-7',
        content: '75 µg (3,000 IE) D3 + 100 µg K2 (MK-7)',
        count: 140,
        unit: 'capsule',
        amounts: { d3: 3000, k2: 100 },
        offers: [{ store: 'Gymgrossisten', url: gym('vitamin-k2-d3-140-kapslar/6919.html'), price: 259, stock }]
    },
    {
        id: 'skip-d3',
        brand: 'Skip',
        name: 'D-vitamin 2000 IE, 120 capsules',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#2e9b2e',
            brand: '#5ec43c',
            name: 'SKIP',
            title: 'D-VITAMIN'
        },
        form: 'Cholecalciferol (D3) in a dry capsule',
        content: '50 µg (2,000 IE) D3',
        count: 120,
        unit: 'capsule',
        amounts: { d3: 2000 },
        offers: [{ store: 'Apotea', url: apotea('skip-d-vitamin-2000-ie-120-kapslar'), price: 89, stock }]
    },
    {
        id: 'betteryou-k2',
        brand: 'Better You',
        name: 'Vitamin K2 100 µg, 90 capsules',
        pack: {
            shape: 'tub',
            body: '#ffffff',
            cap: '#d9a928',
            label: '#ffffff',
            ink: '#1f3a8a',
            brand: '#c58f0b',
            name: 'BETTER YOU',
            title: 'Vitamin K2',
            band: '#d9a928',
            solid: true
        },
        form: 'K2 as MK-7, with MCT fat',
        content: '100 µg K2 (MK-7) + MCT powder and blueberry extract',
        count: 90,
        unit: 'capsule',
        amounts: { k2: 100 },
        offers: [{ store: 'Apotea', url: apotea('better-you-vitamin-k2-100-g-90-kapslar'), price: 185, stock }]
    },
    {
        id: 'hh-d3k2',
        brand: '4 Him & Her',
        name: 'Vitamin D3 + K2, 365 tablets',
        pack: {
            shape: 'pouch',
            body: '#14274a',
            cap: '#14274a',
            label: '#f5b823',
            ink: '#ffffff',
            brand: '#ffffff',
            name: '4 HIM & HER',
            title: 'Vitamin D3+K2'
        },
        form: 'D3 (cholecalciferol) and K2 as MK-7',
        content: '20 µg (800 IE) D3 + 100 µg K2 (MK-7)',
        count: 365,
        unit: 'tablet',
        amounts: { d3: 800, k2: 100 },
        offers: [{ store: 'Apotea', url: apotea('4-him-her-vitamin-d3-k2-365-tabletter'), price: 229, stock }]
    },
    {
        id: 'aftenova-mg',
        brand: 'AfteNova',
        name: 'Magnesiumbisglycinat 100 mg, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#7c2d12',
            cap: '#9ca3af',
            label: '#ffffff',
            ink: '#2f6b3f',
            brand: '#1f2937',
            name: '+AFTENOVA',
            title: 'Magnesium\nbisglycinat',
            band: '#2f6b3f'
        },
        form: 'Unbuffered magnesium bisglycinate',
        content: '833 mg bisglycinate = 100 mg magnesium, plus 2 mg B6',
        count: 90,
        unit: 'capsule',
        amounts: { magnesium: 100 },
        offers: [{ store: 'Apotea', url: apotea('aftenova-magnesiumbisglycinat-100-mg-90-kapslar'), price: 179, stock }]
    },
    {
        id: 'zoeco-mg',
        brand: 'Zoeco',
        name: 'Magnesiumbisglycinat Kväll, 100 capsules',
        pack: {
            shape: 'bottle',
            body: '#c7d3dd',
            cap: '#cbd5e1',
            label: '#8da4b8',
            ink: '#ffffff',
            brand: '#ffffff',
            name: 'ZOECO',
            title: 'MAGNESIUM-\nBISGLYCINAT'
        },
        form: 'Magnesium bisglycinate',
        content: '100 mg magnesium + 3 mg B6',
        count: 100,
        unit: 'capsule',
        amounts: { magnesium: 100 },
        offers: [{ store: 'Apotea', url: apotea('zoeco-magnesiumbisglycinat-100-kapslar'), price: 119, stock }]
    },
    {
        id: 'skip-mg',
        brand: 'Skip',
        name: 'Magnesiumbisglycinat, 100 capsules',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#1e2a4a',
            brand: '#1e2a4a',
            name: 'SKIP',
            title: 'MAGNESIUM\nBISGLYCINAT'
        },
        form: 'Magnesium bisglycinate',
        content: '500 mg bisglycinate = 100 mg magnesium',
        count: 100,
        unit: 'capsule',
        amounts: { magnesium: 100 },
        offers: [{ store: 'Apotea', url: apotea('skip-magnesiumbisglycinat-100-kapslar'), price: 132, stock }]
    },
    {
        id: 'gg-mg',
        brand: 'G&G Vitamins',
        name: 'Magnesium Bisglycinate, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#1f4d3a',
            cap: '#173b2c',
            label: '#eef5ef',
            ink: '#1f4d3a',
            brand: '#1f4d3a',
            name: 'G&G',
            title: 'MAGNESIUM\nBISGLYCINATE'
        },
        form: 'Magnesium bisglycinate',
        content: '200 mg magnesium per 3 capsules',
        count: 90,
        unit: 'capsule',
        amounts: { magnesium: 200 / 3 },
        offers: [{ store: 'Apotea', url: apotea('gg-vitamins-magnesium-bisglycinate-90-kapslar'), price: 139, stock }]
    },
    {
        id: 'elexir-o3',
        brand: 'Elexir Pharma',
        name: 'Omega-3 Forte, 132 capsules',
        pack: {
            shape: 'bottle',
            body: '#3b3a2c',
            cap: '#9ca3af',
            label: '#ffffff',
            ink: '#1f2937',
            brand: '#ffffff',
            name: 'elexir pharma',
            title: 'Omega-3\nFORTE',
            band: '#2f6b4f'
        },
        form: 'Triglyceride form, 70% omega-3, rosemary extract as antioxidant',
        content: '300 mg EPA + 200 mg DHA per capsule',
        count: 132,
        unit: 'capsule',
        amounts: { omega3: 500 },
        offers: [{ store: 'Apotea', url: apotea('elexir-pharma-omega-3-forte-132-kapslar'), price: 129, stock }]
    },
    {
        id: 'nordbo-b12',
        brand: 'Nordbo',
        name: 'B12, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#6b2147',
            cap: '#9ca3af',
            label: '#6b2147',
            ink: '#ffffff',
            brand: '#e5c3d3',
            name: 'NORDBO',
            title: 'VITAMIN\nB12'
        },
        form: 'Methylcobalamin',
        content: '1,000 µg B12, vegan certified, made in Sweden',
        count: 90,
        unit: 'capsule',
        amounts: { b12: 1000 },
        offers: [{ store: 'Apotea', url: apotea('nordbo-b12-90-kapslar'), price: 147, stock }]
    },
    {
        id: 'bulk-b12',
        brand: 'Bulk',
        name: 'Vitamin B12 1000 mcg, 180 tablets',
        pack: {
            shape: 'bottle',
            body: '#141414',
            cap: '#141414',
            label: '#f3e9d2',
            ink: '#141414',
            brand: '#141414',
            name: 'bulk',
            title: 'VITAMIN B12'
        },
        form: 'Methylcobalamin',
        content: '1,000 µg B12',
        count: 180,
        unit: 'tablet',
        amounts: { b12: 1000 },
        offers: [{ store: 'Bulk', url: bulk('vitamin-b12-tabletter-1000-mcg-se/bpb-vb12-0000'), price: 64, sale: true }]
    },
    {
        id: 'by-b12',
        brand: 'Better You',
        name: 'Premium Vitamin B12, 90 capsules',
        pack: {
            shape: 'tub',
            body: '#ffffff',
            cap: '#f7f7f2',
            label: '#ffffff',
            ink: '#c58f0b',
            brand: '#b78a0a',
            name: 'BETTER YOU',
            title: 'Vitamin B12',
            band: '#6aa22a',
            solid: true
        },
        form: 'Methylcobalamin, with broccoli extract',
        content: '1,000 µg B12 + broccoli extract',
        count: 90,
        unit: 'capsule',
        amounts: { b12: 1000 },
        offers: [{ store: 'Apotea', url: apotea('better-you-premium-vitamin-b12-90-kapslar'), price: 159, stock }]
    },
    {
        id: 'terranova-zn',
        brand: 'Terranova',
        name: 'Zinc 15 mg Complex, 50 capsules',
        pack: {
            shape: 'bottle',
            body: '#6b3a22',
            cap: '#1f1f1f',
            label: '#b24a3a',
            ink: '#ffffff',
            brand: '#dbe7f0',
            name: 'TERRA NOVA',
            title: 'ZINC 15mg',
            band: '#7a98ad'
        },
        form: 'Zinc bisglycinate',
        content: '15 mg zinc, with a blend of fruit and vegetable powders',
        count: 50,
        unit: 'capsule',
        amounts: { zinc: 15 },
        offers: [{ store: 'Apotea', url: apotea('terranova-zinc-15-mg-complex-50-kapslar'), price: 127, stock }]
    },
    {
        id: 'nordbo-zn',
        brand: 'Nordbo Pure',
        name: 'Zink, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#2b2118',
            cap: '#1f1a15',
            label: '#56707c',
            ink: '#ffffff',
            brand: '#cfe0e8',
            name: 'NORDBO',
            title: 'PURE\nZINK'
        },
        form: 'Bisglycinate, picolinate and malate',
        content: '25 mg zinc (10 + 10 + 5 mg of the three forms)',
        count: 90,
        unit: 'capsule',
        amounts: { zinc: 25 },
        offers: [{ store: 'Apotea', url: apotea('nordbo-pure-zink-90-kapslar'), price: 102, stock }]
    },
    {
        id: 'narokallan-zn',
        brand: 'Närokällan',
        name: 'Zinkglycinat, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#2b2118',
            cap: '#1f1a15',
            label: '#f3ede0',
            ink: '#2b2118',
            brand: '#2f6b3f',
            name: 'NÄROKÄLLAN',
            title: 'zink\nglycinat'
        },
        form: 'Zinc glycinate',
        content: '25 mg zinc + 13 mg leucine',
        count: 90,
        unit: 'capsule',
        amounts: { zinc: 25 },
        offers: [{ store: 'Apotea', url: apotea('narokallan-zinkglycinat-90-kapslar'), price: 100, stock }]
    },
    {
        id: 'ge-se',
        brand: 'Great Earth',
        name: 'Selen 100 µg, 90 tablets',
        pack: {
            shape: 'bottle',
            body: '#2f7a3a',
            cap: '#e8d3a0',
            label: '#6fcf72',
            ink: '#14351c',
            brand: '#14351c',
            name: 'GREAT EARTH',
            title: 'Selen'
        },
        form: 'L-selenomethionine',
        content: '100 µg selenium',
        count: 90,
        unit: 'tablet',
        amounts: { selenium: 100 },
        offers: [{ store: 'Apotea', url: apotea('great-earth-selen-100-mkg-90-tabletter'), price: 95, stock }]
    },
    {
        id: 'heela-se',
        brand: 'Heela',
        name: 'Dubbel Selen, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#eef0ec',
            cap: '#e8dcc8',
            label: '#efe6d6',
            ink: '#1f2a44',
            brand: '#1f2a44',
            name: 'Heela',
            title: 'Dubbel Selen',
            band: '#1f2a44'
        },
        form: 'Selenomethionine and sodium selenite',
        content: '100 µg selenium',
        count: 90,
        unit: 'capsule',
        amounts: { selenium: 100 },
        offers: [{ store: 'Apotea', url: apotea('heela-dubbel-selen-90-kapslar'), price: 103, stock }]
    },
    {
        id: 'terranova-se',
        brand: 'Terranova',
        name: 'Selenium 100 µg, 50 capsules',
        pack: {
            shape: 'bottle',
            body: '#6b3a22',
            cap: '#1f1f1f',
            label: '#b24a3a',
            ink: '#ffffff',
            brand: '#dbe7f0',
            name: 'TERRA NOVA',
            title: 'SELENIUM',
            band: '#7a98ad'
        },
        form: 'Selenomethionine, with alpha-lipoic acid',
        content: '100 µg selenium + alpha-lipoic acid',
        count: 50,
        unit: 'capsule',
        amounts: { selenium: 100 },
        offers: [{ store: 'Apotea', url: apotea('terranova-selenium-100-ug-50-kapslar'), price: 142, stock }]
    },
    {
        id: 'now-boron',
        brand: 'NOW',
        name: 'Boron 3 mg, 100 capsules',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#e8590c',
            brand: '#1d4ed8',
            name: 'NOW',
            title: 'Boron 3 mg',
            band: '#e8590c'
        },
        form: 'Albion Bororganic Glycine',
        content: '3 mg boron',
        count: 100,
        unit: 'capsule',
        amounts: { boron: 3 },
        offers: [
            { store: 'Apotea', url: apotea('now-boron-3-mg-100-kapslar'), price: 139, stock },
            {
                store: 'iHerb',
                url: 'https://www.iherb.com/pr/now-foods-boron-3-mg-100-veg-capsules/117146',
                price: null
            }
        ]
    },
    {
        id: 'solgar-boron',
        brand: 'Solgar',
        name: 'Boron 3 mg, 100 capsules',
        pack: {
            shape: 'bottle',
            body: '#6b3f1d',
            cap: '#b08d3c',
            label: '#d7bf8f',
            ink: '#2b2118',
            brand: '#2b2118',
            name: 'SOLGAR',
            title: 'BORON 3 MG',
            band: '#a31d1d'
        },
        form: 'Boric acid, per the label',
        content: '3 mg boron',
        count: 100,
        unit: 'capsule',
        amounts: { boron: 3 },
        offers: [{ store: 'Apotea', url: apotea('solgar-boron-3-mg-100-kapslar'), price: 103, stock }]
    },
    {
        id: 'bulk-creapure',
        brand: 'Bulk',
        name: 'Creapure® Creatine, 500 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#e8d8b0',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'bulk',
            title: 'CREATINE\nCreapure®'
        },
        form: 'Creapure® monohydrate from Germany',
        content: '5 g serving',
        count: 100,
        unit: '5 g serving',
        amounts: { creatine: 5 },
        offers: [{ store: 'Bulk', url: bulk('creapure-creatine-monohydrate/bpb-crea-0000'), price: 469 }]
    },
    {
        id: 'bulk-creatine',
        brand: 'Bulk',
        name: 'Creatine Monohydrate, 500 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#c5d6e6',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'bulk',
            title: 'CREATINE\nMONOHYDRATE'
        },
        form: 'Micronised monohydrate, 99.9% pure',
        content: '5 g serving',
        count: 100,
        unit: '5 g serving',
        amounts: { creatine: 5 },
        offers: [{ store: 'Bulk', url: bulk('creatine-monohydrate/bpb-cmon-0000'), price: 169, sale: true }]
    },
    {
        id: 'addeira',
        brand: 'Addeira',
        name: 'Kreatin, 500 g',
        pack: {
            shape: 'pouch',
            body: '#123d9c',
            cap: '#123d9c',
            label: '#123d9c',
            ink: '#ffffff',
            brand: '#ffffff',
            name: 'addeira',
            title: 'KREATIN\nMONOHYDRAT'
        },
        form: 'Micronised monohydrate, 100% pure',
        content: '100% creatine monohydrate, no additives',
        count: 100,
        unit: '5 g serving',
        amounts: { creatine: 5 },
        offers: [{ store: 'Apotea', url: apotea('addeira-kreatin-500-g'), price: 169, stock }]
    },
    {
        id: 'ss-creatine',
        brand: 'Swedish Supplements',
        name: 'Creatine Monohydrate, 500 g',
        pack: {
            shape: 'pouch',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'SWEDISH',
            title: '100% CREATINE\nMONOHYDRATE',
            band: '#f2d51f'
        },
        form: 'Micronised monohydrate',
        content: '5 g serving',
        count: 100,
        unit: '5 g serving',
        amounts: { creatine: 5 },
        offers: [
            { store: 'Apotea', url: apotea('swedish-supplements-creatine-monohydrate-500-g-1'), price: 259, stock }
        ]
    },
    {
        id: 'bulk-glycine',
        brand: 'Bulk',
        name: 'Glycine powder, 500 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#c5d6e6',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'bulk',
            title: 'GLYCINE'
        },
        form: '100% pure L-glycine powder',
        content: '3 g serving',
        count: 166,
        unit: '3 g serving',
        amounts: { glycine: 3 },
        offers: [{ store: 'Bulk', url: bulk('glycin/bpb-lgly-0000'), price: 65, sale: true }]
    },
    {
        id: 'rawpowder-gly',
        brand: 'Rawpowder',
        name: 'L-Glycin 500 mg, 90 capsules',
        pack: {
            shape: 'tub',
            body: '#1c1c1c',
            cap: '#1c1c1c',
            label: '#1c1c1c',
            ink: '#ffffff',
            brand: '#d8a5ec',
            name: 'Rawpowder',
            title: 'L-GLYCIN 500',
            band: '#9b3fb5',
            solid: true
        },
        form: 'L-glycine in capsules',
        content: '500 mg per capsule',
        count: 15,
        unit: '3 g serving',
        amounts: { glycine: 3 },
        offers: [{ store: 'Apotea', url: apotea('rawpowder-l-glycin-500mg-90kaps'), price: 114, stock: 'Back-order' }]
    },
    {
        id: 'viterna-nac',
        brand: 'Viterna',
        name: 'N.A.C., 90 capsules',
        pack: {
            shape: 'tub',
            body: '#eef1f4',
            cap: '#f8f8f8',
            label: '#eef1f4',
            ink: '#111827',
            brand: '#111827',
            name: 'VITERNA',
            title: 'N.A.C'
        },
        form: 'N-acetyl-L-cysteine, vegan capsule',
        content: '600 mg NAC',
        count: 90,
        unit: 'capsule',
        amounts: { nac: 600 },
        offers: [{ store: 'Apotea', url: apotea('viterna-n-a-c-90-kapslar-1'), price: 162, stock }]
    },
    {
        id: 'reyou-nac',
        brand: 'RE:YOU',
        name: 'NAC, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#f3f4f6',
            cap: '#111827',
            label: '#f3f4f6',
            ink: '#111827',
            brand: '#111827',
            name: 'RE:YOU',
            title: 'NAC'
        },
        form: 'N-acetyl-L-cysteine in a pullulan capsule',
        content: '600 mg NAC',
        count: 90,
        unit: 'capsule',
        amounts: { nac: 600 },
        offers: [{ store: 'Gymgrossisten', url: gym('nac-90-kapslar/902167.html'), price: 249, stock }]
    },
    {
        id: 'ss-nac',
        brand: 'Swedish Supplements',
        name: 'NAC 600, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#14a39a',
            brand: '#111827',
            name: 'SWEDISH',
            title: 'NAC 600',
            band: '#14a39a'
        },
        form: 'N-acetyl-L-cysteine',
        content: '600 mg NAC',
        count: 90,
        unit: 'capsule',
        amounts: { nac: 600 },
        offers: [{ store: 'Apotea', url: apotea('swedish-supplements-nac-600-90-kapslar'), price: 207, stock }]
    },
    {
        id: 'now-nac',
        brand: 'NOW',
        name: 'NAC 600 mg, 100 capsules',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#1d4ed8',
            brand: '#1d4ed8',
            name: 'NOW',
            title: 'NAC 600 mg',
            band: '#1d4ed8'
        },
        form: 'N-acetyl-L-cysteine, with molybdenum and selenium',
        content: '600 mg NAC per capsule, plus molybdenum and selenium',
        count: 100,
        unit: 'capsule',
        amounts: { nac: 600 },
        offers: [{ store: 'Gymgrossisten', url: gym('nac-600-mg-100-kapslar/A9110-01.html'), price: 311, stock }]
    },
    {
        id: 'nutrisorb-iodine',
        brand: 'BioCare',
        name: 'Nutrisorb Jod, 15 ml drops',
        pack: {
            shape: 'dropper',
            body: '#8a4b1c',
            cap: '#111111',
            label: '#f4f4f4',
            ink: '#1f3a8a',
            brand: '#1f3a8a',
            name: 'BioCare',
            title: 'Nutrisorb\nJod'
        },
        form: 'Potassium iodide drops',
        content: '150 µg iodine per drop',
        count: 349,
        unit: 'drop',
        amounts: { iodine: 150 },
        offers: [
            {
                store: 'Apohem',
                url: 'https://www.apohem.se/vitaminer-kosttillskott/vitaminer-mineraler/jod/biocare-nutrisorb-jod-15-ml',
                price: 143,
                stock
            },
            { store: 'Apotea', url: apotea('biocare-nutrisorb-jod-15-ml'), price: 144, stock },
            {
                store: 'Bodystore',
                url: 'https://www.bodystore.com/nutrisorb-jod-15-ml/A2500-124.html',
                price: 159,
                stock
            }
        ]
    },
    {
        id: 'helhets-iodine',
        brand: 'Helhetshälsa',
        name: 'EKO-Jod, 100 capsules',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#2f8f46',
            brand: '#1f4e8c',
            name: 'HELHETSHÄLSA',
            title: 'EKO-Jod',
            band: '#2f6bb0'
        },
        form: 'Whole organic seaweed',
        content: '150 µg iodine + 150 µg vitamin A + 0.12 µg B12',
        count: 100,
        unit: 'capsule',
        amounts: { iodine: 150 },
        offers: [
            {
                store: 'Apohem',
                url: 'https://www.apohem.se/vitaminer-kosttillskott/vitaminer-mineraler/jod/helhetshalsa-eko-jod-100-kapslar',
                price: 146,
                stock
            },
            { store: 'Apotea', url: apotea('helhetshalsa-eko-jod-100-kapslar'), price: 147, stock },
            {
                store: 'Kronans Apotek',
                url: 'https://www.kronansapotek.se/helhetshalsa-eko-jod/p/795126/',
                price: 149,
                stock
            }
        ]
    },
    {
        id: 'now-kelp',
        brand: 'NOW',
        name: 'Kelp, 200 tablets',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#2f8f46',
            brand: '#1d4ed8',
            name: 'NOW',
            title: 'KELP',
            band: '#e8590c'
        },
        form: 'Iodine from kelp (30 mg kelp per tablet)',
        content: '150 µg iodine',
        count: 200,
        unit: 'tablet',
        amounts: { iodine: 150 },
        offers: [
            { store: 'Kronans Apotek', url: 'https://www.kronansapotek.se/now-kelp-jod/p/01301749/', price: 169, stock }
        ]
    },
    {
        id: 'holistic-iodine',
        brand: 'Holistic',
        name: 'Jod, 60 capsules',
        pack: {
            shape: 'bottle',
            body: '#f7f7f5',
            cap: '#f1f1ee',
            label: '#f7f7f5',
            ink: '#1f2a44',
            brand: '#1f2a44',
            name: 'HOLISTIC',
            title: 'JOD'
        },
        form: 'Iodine (the source is not stated)',
        content: '200 µg iodine',
        count: 60,
        unit: 'capsule',
        amounts: { iodine: 200 },
        offers: [{ store: 'Apotea', url: apotea('holistic-jod-60-kapslar'), price: 73, stock }]
    },
    {
        id: 'betteryou-multi',
        brand: 'Better You',
        name: 'Multivitamin Man, 60 capsules',
        pack: {
            shape: 'bottle',
            body: '#1f3d36',
            cap: '#f3f1ea',
            label: '#f3f1ea',
            ink: '#1f3d36',
            brand: '#1f3d36',
            name: 'BETTER YOU',
            title: 'Multi\nMan'
        },
        form: 'Bisglycinate and picolinate minerals, P-5-P B6',
        content: 'no iron; low doses all round',
        count: 60,
        unit: 'capsule',
        formScore: 14,
        amounts: {},
        label: {
            a: 75,
            bc: 125,
            vitd: 2.5,
            e: 5,
            k: 25,
            c: 38,
            b1: 2,
            b2: 2,
            b3: 4.5,
            b5: 3.5,
            b6: 2,
            b7: 50,
            b9: 125,
            b12: 20,
            ca: 60,
            mg: 43,
            zn: 5,
            cu: 0.35,
            mn: 0.63,
            se: 12.5,
            cr: 25,
            mo: 12.5,
            i: 37.5
        },
        offers: [{ store: 'Apotea', url: apotea('better-you-multivitamin-man-60-kapslar'), price: 165, stock }]
    },
    {
        id: 'biosalma-multi',
        brand: 'BioSalma',
        name: 'Multivitamin D3 Man, 100 tablets',
        pack: {
            shape: 'bottle',
            body: '#f4f4f4',
            cap: '#2f7d4f',
            label: '#f4f4f4',
            ink: '#2f7d4f',
            brand: '#1a1a1a',
            name: 'BioSalma',
            title: 'Multi D3\nMan',
            band: '#2f7d4f'
        },
        form: 'Plain forms: magnesium oxide, zinc sulfate, folic acid',
        content: 'no iron; full iodine, selenium and zinc',
        count: 100,
        unit: 'tablet',
        formScore: 7,
        amounts: {},
        label: {
            a: 250,
            vitd: 15,
            e: 10,
            c: 60,
            b1: 0.7,
            b2: 0.8,
            b3: 9,
            b5: 2.5,
            b6: 0.8,
            b7: 15,
            b9: 150,
            b12: 1,
            ca: 120,
            mg: 58,
            zn: 7,
            cu: 0.45,
            mn: 0.5,
            se: 30,
            cr: 25,
            mo: 50,
            i: 75
        },
        offers: [
            { store: 'Apotea', url: apotea('biosalma-multivitamin-d3-man-100-tabletter'), price: 75, stock },
            {
                store: 'Apohem',
                url: 'https://www.apohem.se/vitaminer-kosttillskott/vitaminer-mineraler/multivitamin/biosalma-multivitamin-d3-man-100-tabletter',
                price: null
            }
        ]
    },
    {
        id: 'upgrit-multi',
        brand: 'Upgrit',
        name: 'Multivitamin, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#2b2b33',
            cap: '#2b2b33',
            label: '#f5f2ea',
            ink: '#2b2b33',
            brand: '#2b2b33',
            name: 'UPGRIT',
            title: 'Multi-\nvitamin'
        },
        form: 'Bisglycinate minerals, MK-7, methylfolate, P-5-P B6, selenomethionine',
        content: 'no iron; take 1 capsule, not 2',
        count: 90,
        unit: 'capsule',
        formScore: 15,
        amounts: {},
        label: {
            a: 450,
            vitd: 25,
            e: 16.75,
            k: 100,
            c: 125,
            b1: 25,
            b2: 12.5,
            b3: 25,
            b5: 125,
            b6: 12.5,
            b7: 250,
            b9: 200,
            b12: 125,
            zn: 7.5,
            cu: 0.25,
            mn: 2.5,
            se: 75,
            cr: 100,
            mo: 75,
            i: 75
        },
        offers: [{ store: 'Apotea', url: apotea('upgrit-multivitamin-90-kapslar'), price: 226, stock }]
    },
    {
        id: 'zoeco-multi',
        brand: 'ZoÉco',
        name: 'Multi Man, 100 tablets',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#e8742c',
            label: '#ffffff',
            ink: '#e8742c',
            brand: '#1a1a1a',
            name: 'ZoÉco',
            title: 'Multi\nMan',
            band: '#e8742c'
        },
        form: 'Folic acid; the other forms are not stated on the page',
        content: 'no iron; full iodine and selenium',
        count: 100,
        unit: 'tablet',
        formScore: 5,
        amounts: {},
        label: {
            a: 900,
            vitd: 10,
            e: 10,
            k: 75,
            c: 75,
            b1: 1.4,
            b2: 1.6,
            b3: 19,
            b5: 6,
            b6: 1.6,
            b7: 50,
            b9: 300,
            b12: 2,
            ca: 200,
            mg: 56.3,
            zn: 9,
            cu: 0.9,
            mn: 2,
            se: 60,
            cr: 40,
            mo: 50,
            i: 150
        },
        offers: [{ store: 'Apotea', url: apotea('zoeco-multi-man-100-tabletter-2'), price: 65, stock }]
    },
    {
        id: 'elexir-multi',
        brand: 'Elexir Pharma',
        name: 'Multi Man, 120 capsules',
        pack: {
            shape: 'bottle',
            body: '#3b2a5c',
            cap: '#f3f1ea',
            label: '#f3f1ea',
            ink: '#3b2a5c',
            brand: '#3b2a5c',
            name: 'ELEXIR',
            title: 'Multi\nMan'
        },
        form: 'Selenomethionine, magnesium hydroxide, zinc oxide, folic acid; plant extracts and a probiotic',
        content: 'no iron; take 2 capsules',
        count: 120,
        unit: 'capsule',
        formScore: 7,
        amounts: {},
        label: {
            bc: 400,
            vitd: 5,
            e: 7,
            k: 40,
            c: 40,
            b1: 1.5,
            b2: 1.5,
            b3: 12,
            b5: 10,
            b6: 1,
            b7: 150,
            b9: 100,
            b12: 6,
            ca: 120,
            mg: 57,
            zn: 6,
            cu: 0.25,
            mn: 1,
            se: 30,
            cr: 20,
            mo: 25,
            i: 75
        },
        offers: [{ store: 'Apotea', url: apotea('elexir-pharma-multi-man-120-kapslar'), price: 185, stock }]
    },
    {
        id: 'centrum-multi',
        brand: 'Centrum',
        name: 'Man Multivitamin, 60 tablets',
        pack: {
            shape: 'bottle',
            body: '#ffffff',
            cap: '#1d4ed8',
            label: '#ffffff',
            ink: '#1d4ed8',
            brand: '#1d4ed8',
            name: 'CENTRUM',
            title: 'Man',
            band: '#1d4ed8'
        },
        form: 'Folic acid; the mineral forms are not stated on the page',
        content: 'holds 3.8 mg iron',
        count: 60,
        unit: 'tablet',
        formScore: 5,
        amounts: {},
        label: {
            a: 600,
            bc: 200,
            vitd: 10,
            e: 24,
            k: 30,
            c: 80,
            b1: 1.8,
            b2: 2.1,
            b3: 20,
            b5: 7.5,
            b6: 2.1,
            b7: 63,
            b9: 200,
            b12: 3,
            ca: 200,
            mg: 120,
            fe: 3.8,
            zn: 5,
            cu: 0.5,
            se: 30,
            cr: 40,
            mo: 50,
            i: 100
        },
        offers: [{ store: 'Apotea', url: apotea('centrum-man-multivitamin-60-tabletter'), price: 70, stock }]
    },
    {
        id: 'holistic-multi',
        brand: 'Holistic',
        name: 'Multivitamin Metylerad, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#f7f7f5',
            cap: '#f1f1ee',
            label: '#f7f7f5',
            ink: '#1f2a44',
            brand: '#1f2a44',
            name: 'HOLISTIC',
            title: 'Multi\nMetylerad'
        },
        form: 'Methylfolate, methyl-B12, P-5-P B6, K2; vitamins only, no minerals',
        content: 'no minerals; take 1 capsule, not 2',
        count: 90,
        unit: 'capsule',
        formScore: 12,
        amounts: {},
        label: {
            a: 500,
            bc: 1000,
            vitd: 10,
            e: 35,
            k: 20,
            c: 200,
            b1: 10,
            b2: 10,
            b3: 70,
            b5: 33,
            b6: 10,
            b7: 50,
            b9: 180,
            b12: 15
        },
        offers: [{ store: 'Apotea', url: apotea('holistic-multivitamin-metylerad-90-kapslar-1'), price: 319, stock }]
    },
    {
        id: 'ss-multi',
        brand: 'Swedish Supplements',
        name: '100% Vita-Mineral, 60 capsules',
        pack: {
            shape: 'bottle',
            body: '#1c1c1c',
            cap: '#1c1c1c',
            label: '#f4f4f4',
            ink: '#b8691f',
            brand: '#1c1c1c',
            name: 'SWEDISH',
            title: '100%\nVita-Mineral',
            band: '#b8691f'
        },
        form: 'Gluconates, fumarate, sulfate; every ingredient at exactly 100% of the reference',
        content: 'holds 14 mg iron',
        count: 60,
        unit: 'capsule',
        formScore: 5,
        amounts: {},
        label: {
            a: 800,
            vitd: 5,
            e: 12,
            c: 80,
            b1: 1.1,
            b2: 1.4,
            b3: 16,
            b5: 6,
            b6: 1.4,
            b7: 50,
            b9: 200,
            b12: 2.5,
            fe: 14,
            zn: 10,
            cu: 1,
            mn: 2,
            se: 55,
            cr: 40,
            i: 150
        },
        offers: [{ store: 'Apotea', url: apotea('swedish-supplements-100-vita-mineral-60-kapslar'), price: 77, stock }]
    },
    {
        id: 'biosalma-o3',
        brand: 'BioSalma',
        name: 'Omega-3 Forte 70%, 132 capsules',
        pack: {
            shape: 'bottle',
            body: '#f4f4f4',
            cap: '#2f7d4f',
            label: '#f4f4f4',
            ink: '#2f7d4f',
            brand: '#1a1a1a',
            name: 'BioSalma',
            title: 'Omega-3\nForte 70%',
            band: '#2f7d4f'
        },
        form: 'Triglyceride form, 70% omega-3, vitamin E as antioxidant',
        content: '300 mg EPA + 200 mg DHA per capsule',
        count: 132,
        unit: 'capsule',
        amounts: { omega3: 500 },
        offers: [{ store: 'Apotea', url: apotea('biosalma-omega-3-forte-70-1000-mg-132-kapslar'), price: 119, stock }]
    },
    {
        id: 'puori-o3',
        brand: 'Puori',
        name: 'O3 Omega-3 80%, 120 capsules',
        pack: {
            shape: 'bottle',
            body: '#1f3d36',
            cap: '#1f3d36',
            label: '#f3f1ea',
            ink: '#1f3d36',
            brand: '#1f3d36',
            name: 'PUORI',
            title: 'O3\nOmega-3'
        },
        form: 'Triglyceride form, 74% omega-3, lemon flavour; certified for freshness by IFOS (the shop page says)',
        content: '1,250 mg EPA + 500 mg DHA per 3 capsules (583 mg per capsule)',
        count: 120,
        unit: 'capsule',
        amounts: { omega3: 583 },
        offers: [{ store: 'Apotea', url: apotea('puori-o3-omega-3-80-2000-mg-120-kapslar'), price: 415, stock }]
    },
    {
        id: 'minami-o3',
        brand: 'Minami',
        name: 'MorEPA Original 85%, 60 capsules',
        pack: {
            shape: 'bottle',
            body: '#e8742c',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#e8742c',
            brand: '#1a1a1a',
            name: 'MINAMI',
            title: 'MorEPA\nOriginal',
            band: '#e8742c'
        },
        form: '85% omega-3 from anchovy, sardine and mackerel; orange flavour; fish-gelatin capsule',
        content: '590 mg EPA + 130 mg DHA per capsule',
        count: 60,
        unit: 'capsule',
        amounts: { omega3: 720 },
        offers: [{ store: 'Apotea', url: apotea('minami-morepa-original-omega-3-85-60-kapslar'), price: 292, stock }]
    },
    {
        id: 'holistic-algae-o3',
        brand: 'Holistic',
        name: 'Omega-3 algae oil, 60 capsules',
        pack: {
            shape: 'bottle',
            body: '#f7f7f5',
            cap: '#f1f1ee',
            label: '#f7f7f5',
            ink: '#2f7d4f',
            brand: '#1f2a44',
            name: 'HOLISTIC',
            title: 'Omega-3\nAlgolja'
        },
        form: 'Vegan algae oil',
        content: '167 mg EPA + 333 mg DHA per 2 capsules',
        count: 60,
        unit: 'capsule',
        amounts: { omega3: 250 },
        offers: [
            {
                store: 'Apotea',
                url: apotea('holistic-omega-3-vegan-algolja-60-vegetabiliska-mjuka-kapslar'),
                price: 239,
                stock
            }
        ]
    },
    {
        id: 'ss-taurine',
        brand: 'Swedish Supplements',
        name: 'Taurine, 200 g',
        pack: {
            shape: 'tub',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#9a5b1a',
            brand: '#1a1a1a',
            name: 'SWEDISH',
            title: 'TAURINE',
            band: '#b8691f',
            solid: true
        },
        form: 'Pure taurine powder, vegan',
        content: '1 g taurine per scoop',
        count: 200,
        unit: '1 g scoop',
        amounts: { taurine: 1 },
        offers: [
            { store: 'Apotea', url: apotea('swedish-supplements-taurine-200-g'), price: 103, stock },
            {
                store: 'Tillskottsbolaget',
                url: 'https://www.tillskottsbolaget.se/sv/swedish-supplements-taurine-200-g',
                price: 149,
                stock
            }
        ]
    },
    {
        id: 'narokallan-taurine',
        brand: 'Närokällan',
        name: 'Taurin, 300 g',
        pack: {
            shape: 'tub',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#5b3a29',
            brand: '#1f2937',
            name: 'NÄROKÄLLAN',
            title: 'taurin',
            solid: true
        },
        form: 'Pure taurine powder, vegan',
        content: '1 g taurine per dose',
        count: 300,
        unit: '1 g dose',
        amounts: { taurine: 1 },
        offers: [{ store: 'Apotea', url: apotea('narokallan-taurin-300-g'), price: 135, stock, sale: true }]
    },
    {
        id: 'star-taurine',
        brand: 'Star Nutrition',
        name: 'Taurine, 320 g',
        pack: {
            shape: 'tub',
            body: '#1f2937',
            cap: '#111827',
            label: '#1f2937',
            ink: '#ffffff',
            brand: '#e5e7eb',
            name: 'STAR',
            title: 'TAURINE',
            solid: true
        },
        form: '100% taurine powder',
        content: 'about 1 g taurine per heaped spice measure',
        count: 320,
        unit: '1 g measure',
        amounts: { taurine: 1 },
        offers: [{ store: 'Gymgrossisten', url: gym('taurine-320-g/6411.html'), price: 149, stock }]
    },
    {
        id: 'bulk-taurine',
        brand: 'Bulk',
        name: 'Taurine, 500 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#c5d6e6',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'bulk',
            title: 'TAURINE'
        },
        form: 'Taurine powder',
        content: '1 g taurine per serving',
        count: 500,
        unit: '1 g serving',
        amounts: { taurine: 1 },
        offers: [{ store: 'Bulk', url: bulk('l-taurin-se/bpb-taur-0000'), price: 59, sale: true }]
    },
    {
        id: 'solid-citrulline',
        brand: 'Solid Nutrition',
        name: 'L-Citrulline, 240 g',
        pack: {
            shape: 'tub',
            body: '#1f2937',
            cap: '#111827',
            label: '#1f2937',
            ink: '#f59e0b',
            brand: '#e5e7eb',
            name: 'SOLID',
            title: 'L-CITRULLINE',
            solid: true
        },
        form: 'Pure L-citrulline powder, vegan, Swedish-made',
        content: '3 g L-citrulline per serving, nothing added',
        count: 240,
        unit: 'g of powder',
        amounts: { citrulline: 1000 },
        offers: [
            {
                store: 'Tillskottsbolaget',
                url: 'https://www.tillskottsbolaget.se/sv/solid-nutrition-l-citrulline-240-g',
                price: 299,
                stock
            }
        ]
    },
    {
        id: 'bulk-citrulline',
        brand: 'Bulk',
        name: 'Citrulline Malate 2:1, 500 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#c5d6e6',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'bulk',
            title: 'CITRULLINE\nMALATE'
        },
        form: 'Citrulline malate 2:1 (two-thirds citrulline)',
        content: '3 g of powder holds 2 g citrulline',
        count: 500,
        unit: 'g of powder',
        amounts: { citrulline: 667 },
        offers: [{ store: 'Bulk', url: bulk('citrullinmalat/bpb-cmal-0000'), price: 129, sale: true }]
    },
    {
        id: 'ss-citrulline',
        brand: 'Swedish Supplements',
        name: 'Citrulline Malate 2:1, 200 g',
        pack: {
            shape: 'tub',
            body: '#ffffff',
            cap: '#ffffff',
            label: '#ffffff',
            ink: '#9a5b1a',
            brand: '#1a1a1a',
            name: 'SWEDISH',
            title: 'CITRULLINE',
            band: '#b8691f',
            solid: true
        },
        form: 'Citrulline malate 2:1 (two-thirds citrulline)',
        content: '3.33 g of powder per serving holds 2.2 g citrulline',
        count: 200,
        unit: 'g of powder',
        amounts: { citrulline: 667 },
        offers: [
            { store: 'Gymgrossisten', url: gym('citrulline-malate-250-g/820612.html'), price: 220, stock },
            { store: 'Apotea', url: apotea('swedish-supplements-citrulline-malate-250-g'), price: 224, stock }
        ]
    },
    {
        id: 'biotech-citrulline',
        brand: 'BioTech USA',
        name: 'Citrulline Malate, 90 capsules',
        pack: {
            shape: 'bottle',
            body: '#1c1c1c',
            cap: '#1c1c1c',
            label: '#f4f4f4',
            ink: '#1c1c1c',
            brand: '#d4a017',
            name: 'BioTechUSA',
            title: 'Citrulline\nMalate',
            band: '#d4a017'
        },
        form: 'Citrulline malate in gelatin capsules',
        content: '3 capsules hold 3.3 g malate, about 2.2 g citrulline',
        count: 90,
        unit: 'capsule',
        amounts: { citrulline: 733 },
        offers: [
            {
                store: 'Tillskottsbolaget',
                url: 'https://www.tillskottsbolaget.se/sv/biotechusa-citrulline-malate-90-caps',
                price: 199,
                stock
            },
            { store: 'Gymgrossisten', url: gym('citrulline-malate-90-caps/9998-0102.html'), price: 229, stock }
        ]
    },
    {
        id: 'helhets-husk',
        brand: 'Helhetshälsa',
        name: 'Psylliumfröskal Ekologiska, 200 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#cfe3c7',
            ink: '#2f6b3a',
            brand: '#1a1a1a',
            name: 'HELHETSHÄLSA',
            title: 'PSYLLIUM\nEKO'
        },
        form: 'Organic psyllium husk, nothing added; 89 g fibre per 100 g',
        content: '2 teaspoons (3.6 g) give 3.2 g fibre',
        count: 200,
        unit: 'g of powder',
        amounts: { husk: 1 },
        offers: [
            {
                store: 'Apohem',
                url: 'https://www.apohem.se/vitaminer-kosttillskott/kosttillskott-for-mage/kostfiber/helhetshalsa-psylliumfroskal-ekologiska-200g',
                price: 145,
                stock
            }
        ]
    },
    {
        id: 'lindroos-husk',
        brand: 'Lindroos',
        name: 'Ekologisk Psylliumfröskal, 400 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#e7d8b8',
            ink: '#6b4a1a',
            brand: '#1a1a1a',
            name: 'LINDROOS',
            title: 'PSYLLIUM\nEKO'
        },
        form: 'Organic psyllium husk, nothing added; 85 g fibre per 100 g',
        content: 'sold as a supplement',
        count: 400,
        unit: 'g of powder',
        amounts: { husk: 1 },
        offers: [
            {
                store: 'Apohem',
                url: 'https://www.apohem.se/vitaminer-kosttillskott/kosttillskott-for-mage/kostfiber/lindroos-ekologisk-psylliumfroskal-400-g',
                price: 189,
                stock
            }
        ]
    },
    {
        id: 'husk-classic',
        brand: 'HUSK',
        name: 'Mage i Balans Classic, 150 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#f2c94c',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'HUSK',
            title: 'CLASSIC'
        },
        form: 'Psyllium husk, nothing added; 85% fibre',
        content: 'the pack says 5 g a day (2 teaspoons)',
        count: 150,
        unit: 'g of powder',
        amounts: { husk: 1 },
        offers: [{ store: 'Apotea', url: apotea('husk-classic-150-g'), price: 135, stock }]
    },
    {
        id: 'lindroos-premium',
        brand: 'Lindroos',
        name: 'Premium Psyllium, 200 g',
        pack: {
            shape: 'pouch',
            body: '#f4f4f1',
            cap: '#f4f4f1',
            label: '#d9c9a3',
            ink: '#1a1a1a',
            brand: '#1a1a1a',
            name: 'LINDROOS',
            title: 'PREMIUM\nPSYLLIUM'
        },
        form: 'Finely ground psyllium husk, nothing added; 85 g fibre per 100 g',
        content: 'sold as a baking ingredient, with no supplement dose',
        count: 200,
        unit: 'g of powder',
        amounts: { husk: 1 },
        offers: [
            {
                store: 'Bodystore',
                url: 'https://www.bodystore.com/premium-psyllium-200-g/A12914-01.html',
                price: 69,
                stock
            }
        ]
    },
    {
        id: 'nordbo-fibre',
        brand: 'Nordbo',
        name: 'Fiber Flow Psyllium, 155 g',
        pack: {
            shape: 'tub',
            body: '#ffffff',
            cap: '#2f6b4f',
            label: '#ffffff',
            ink: '#2f6b4f',
            brand: '#1a1a1a',
            name: 'NORDBO',
            title: 'FIBER FLOW',
            band: '#2f6b4f',
            solid: true
        },
        form: 'Psyllium plus acacia fibre, magnesium citrate and kiwi powder',
        content:
            '1 scoop (10 ml) holds 5 g psyllium; about 23 scoops, my estimate since the page gives no scoop weight',
        count: 23,
        unit: 'scoop',
        amounts: { husk: 5 },
        offers: [
            {
                store: 'Apohem',
                url: 'https://www.apohem.se/vitaminer-kosttillskott/kosttillskott-for-mage/kostfiber/nordbo-fiber-flow-psyllium-155-g',
                price: 299,
                stock
            }
        ]
    }
];

/**
 * By supplement id. Each list is in the order of its ingredients, best first, which is the order shown under
 * "Best ingredients".
 */
export const PICKS: Readonly<Record<string, readonly Choice[]>> = {
    fibre: [
        {
            tier: 'S',
            items: [{ id: 'helhets-husk', perDay: 10 }],
            why: 'Ranks first on purity: organic husk with the highest fibre figure on any label (89 g per 100 g), nothing else in the bag, sold as a supplement with a dose on the pack (2 teaspoons is 3.6 g, so about 3 teaspoons for 10 g). 7.25 kr a day for 10 g.',
            drawback: 'About half as much again per gram as Lindroos’s organic husk, for four more points of fibre.'
        },
        {
            tier: 'S',
            items: [{ id: 'lindroos-husk', perDay: 10 }],
            why: 'Organic psyllium husk with 85 g of fibre per 100 g, plain, sold as a supplement, in a big bag. 4.73 kr a day for 10 g, about a third less than Helhetshälsa.',
            drawback:
                'A 400 g bag is a lot to keep dry once opened, and 10 g is about 4 teaspoons. Four points less fibre than Helhetshälsa.'
        },
        {
            tier: 'A',
            items: [{ id: 'husk-classic', perDay: 10 }],
            why: 'A well-known Swedish pharmacy brand: plain psyllium husk with 85% fibre and the dose on the pack.',
            drawback:
                '9.00 kr a day for 10 g, about twice Lindroos’s organic husk. The pack says 5 g a day, half the amount used in the trials, so build up to 10 g.'
        },
        {
            tier: 'A',
            items: [{ id: 'lindroos-premium', perDay: 10 }],
            why: 'The cheapest by far: 3.45 kr a day for 10 g of finely ground psyllium husk with 85.2 g of fibre per 100 g and nothing else.',
            drawback:
                'It is sold as a baking ingredient, so there is no supplement dose on the pack, and it is not stated to be organic. Ground husk turns into gel quickly, so stir it in and drink it at once.'
        },
        {
            tier: 'B',
            items: [{ id: 'nordbo-fibre', perDay: 2 }],
            why: 'Psyllium plus acacia fibre, magnesium and kiwi powder, with a scoop and a clear instruction to drink 250 ml of water per dose.',
            drawback:
                'About 26 kr a day for 10 g of psyllium, more than seven times Lindroos Premium, and the extras are small. The scoop count is my estimate.'
        }
    ],
    taurine: [
        {
            tier: 'S',
            items: [{ id: 'ss-taurine', perDay: 2 }],
            why: 'Plain taurine with nothing added, labelled vegan, and sold by two shops. A scoop is exactly 1 g, so two scoops is a normal dose.',
            drawback: 'The dearest per gram of the four.'
        },
        {
            tier: 'S',
            items: [{ id: 'narokallan-taurine', perDay: 2 }],
            why: 'Plain vegan taurine, 100% pure, at 1 g a dose.',
            drawback: 'The price is a campaign price: the usual one is 166 kr.'
        },
        {
            tier: 'A',
            items: [{ id: 'star-taurine', perDay: 2 }],
            why: 'Plain 100% taurine in a big tub at a low price.',
            drawback: 'You measure with a heaped spice spoon (about 1 g), which is less exact than a labelled scoop.'
        },
        {
            tier: 'A',
            items: [{ id: 'bulk-taurine', perDay: 2 }],
            why: 'By far the cheapest gram of taurine. A 1 kg bag costs 115 kr.',
            drawback:
                'A campaign price: the usual one is 235 kr per 500 g, which is still reasonable. I could not read the full label on the page.'
        }
    ],
    citrulline: [
        {
            tier: 'S',
            items: [{ id: 'solid-citrulline', perDay: 3 }],
            why: 'Pure L-citrulline with nothing added, and the label states 3 g per serving, so a 3 g dose is one serving and there is no sum to do. It is cheaper than the Swedish Supplements malate once you count what each gram holds: a malate gram is only two-thirds citrulline.',
            drawback:
                'About 3.74 kr for 3 g of citrulline, more than three times the Bulk powder at its campaign price.'
        },
        {
            tier: 'A',
            items: [{ id: 'bulk-citrulline', perDay: 4.5 }],
            why: 'Citrulline malate 2:1 with the ratio on the label, and the cheapest by far: about 1.16 kr for 3 g of citrulline (4.5 g of powder).',
            drawback:
                'A campaign price: the usual 519 kr for 500 g makes it about 4.67 kr, about the same as the others. The 1 kg bag is 229 kr on campaign.'
        },
        {
            tier: 'A',
            items: [{ id: 'ss-citrulline', perDay: 4.5 }],
            why: 'Citrulline malate 2:1, a plain powder with the label stating the dose (3.33 g, holding 2.2 g of citrulline), in two shops.',
            drawback:
                'About 5.04 kr for 3 g of citrulline, more than the pure Solid powder, because a third of every gram is malic acid.'
        },
        {
            tier: 'B',
            items: [{ id: 'biotech-citrulline', perDay: 4 }],
            why: 'Capsules, so no measuring and no taste.',
            drawback:
                'About 8.84 kr for 2.9 g of citrulline, more than twice the pure powder, and you swallow four capsules.'
        }
    ],
    multi: [
        {
            tier: 'S',
            items: [{ id: 'betteryou-multi', perDay: 2 }],
            why: 'Ranks high on quality. Every dose is far below its upper limit (the highest is vitamin A, at 5% of the retinol limit), there is no iron, and most minerals are bonded to amino acids (magnesium and copper bisglycinate, picolinate chromium and molybdenum), which are generally taken up better than oxides. B6 is the active form (P-5-P) and B12 is 20 µg a capsule, eight times the reference.',
            drawback:
                'It leaves gaps: iodine 50%, selenium 45% and vitamin D just 5 µg (200 IE), so on its own you are still short on the Swedish gap nutrients. At 5.50 kr a day it costs about four times as much as BioSalma.'
        },
        {
            tier: 'S',
            items: [{ id: 'biosalma-multi', perDay: 2 }],
            why: 'The best balance of coverage, safety and price. Two tablets give 100% of iodine, 109% of selenium, 140% of zinc and 30 µg (1,200 IE) of D3, with no iron and no dose above 56% of its limit (zinc). Next to Better You it has twice the iodine, 2.4 times the selenium, 1.4 times the zinc and six times the vitamin D, for under a third of the price.',
            drawback:
                'It uses cheap mineral forms (magnesium oxide, zinc sulfate) and plain folic acid, and B12 is only 2 µg (80%), which matters if you eat no animal food. Its D3 adds to any D3 you take separately.'
        },
        {
            tier: 'A',
            items: [{ id: 'upgrit-multi', perDay: 1 }],
            why: 'The most carefully formed: MK-7 vitamin K (100 µg), 25 µg (1,000 IE) of D3, methylfolate, P-5-P B6, selenomethionine and bisglycinate minerals, plus 125 µg of B12. At 2.51 kr a day it costs under half of Better You and gives five times its vitamin D, three times its selenium and twice its vitamin K.',
            drawback:
                'B6 is 12.5 mg, just over the 12 mg limit before any food adds more, so take 1 capsule, never the 2 the pack allows (25 mg). Iodine is only 50% and zinc 75%. Its vitamin K2 works against warfarin.'
        },
        {
            tier: 'A',
            items: [{ id: 'zoeco-multi', perDay: 1 }],
            why: 'By far the cheapest at 0.65 kr a day, yet it still covers 100% of iodine, 109% of selenium, 90% of zinc and 10 µg (400 IE) of vitamin D, with no iron and no dose above 36% of its limit (zinc).',
            drawback:
                'Only 2 µg of B12 (80%), plain folic acid, and the page does not name the mineral forms, so absorption is a guess. All 900 µg of vitamin A is counted as retinol here, since the page does not split out the beta-carotene.'
        },
        {
            tier: 'A',
            items: [{ id: 'elexir-multi', perDay: 2 }],
            why: 'Everything in one dose of 2 capsules: iodine 100%, selenium 110%, zinc 120%, D3 10 µg (400 IE), folic acid 200 µg and 12 µg of B12 (480%), with no iron and no dose above 48% of its limit (zinc). The selenium is selenomethionine, and it adds tomato, pomegranate, ginger and turmeric extracts plus a probiotic (Bacillus coagulans).',
            drawback:
                'The zinc is zinc oxide, the least absorbable form, and the extras are in amounts too small to be shown to do anything while adding to the price (3.08 kr a day, almost five times ZoÉco).'
        },
        {
            tier: 'A',
            items: [{ id: 'holistic-multi', perDay: 1 }],
            why: 'Made for people who already take their minerals. It holds no minerals at all, so it never doubles up on zinc, selenium, iodine or magnesium, and it gives the vitamins in their active forms: methylfolate, methyl-B12 (15 µg), P-5-P B6, 10 µg (400 IE) of D3 and 20 µg of vitamin K2.',
            drawback:
                'On its own it leaves out iodine, selenium and zinc. The pack allows 2 capsules, which would put B6 at 20 mg, over the 12 mg limit, so take 1. Two-thirds of the vitamin A is beta-carotene (500 µg is retinol). It adds PABA, which has no recognised need. 3.54 kr a day.'
        },
        {
            tier: 'B',
            items: [{ id: 'centrum-multi', perDay: 1 }],
            why: 'The most studied brand (the COSMOS trial used its Centrum Silver version for people over 50), at 1.17 kr for one tablet a day. All doses are safe, with 10 µg (400 IE) of vitamin D and 3 µg of B12 (120%).',
            drawback:
                'Iodine is 67% and selenium 55% of the reference, zinc is only 5 mg, and it holds 3.8 mg of iron, small but present. The page does not name the mineral forms.'
        },
        {
            tier: 'B',
            items: [{ id: 'ss-multi', perDay: 1 }],
            why: 'Every ingredient sits at exactly 100% of the reference, so it is easy to judge: iodine 150 µg, selenium 55 µg, zinc 10 mg, with nothing near a limit, at 1.28 kr a day.',
            drawback:
                '14 mg of iron is more than most men and older adults need, and iron builds up, so it suits people who menstruate. Vitamin D is only 5 µg (200 IE), the capsule is bovine gelatin, and the page lists titanium dioxide (E171), which the EU banned as a food additive in 2022, so ask the shop which batch you get.'
        }
    ],
    d3k2: [
        {
            tier: 'S',
            items: [
                { id: 'holistic-k2d3', perDay: 1 },
                { id: 'betteryou-k2', perDay: 1 }
            ],
            why: 'The D3 is already dissolved in olive oil and the K2 comes with its own coconut fat, so you absorb both even from a low-fat meal. Together they give 145 µg of K2.',
            drawback: 'Two products to buy, and several times the price of the cheapest option.'
        },
        {
            tier: 'A',
            items: [{ id: 'star-k2d3', perDay: 1 }],
            why: 'One capsule with a strong D3 dose from algae (good if you eat no fish or eggs) and a full K2 dose.',
            drawback: 'Do not add another D3 on top, since 3,000 IE is already generous.'
        },
        {
            tier: 'A',
            items: [{ id: 'viterna-d3k2', perDay: 1 }],
            why: 'Both vitamins at a sensible dose in the right forms, in one capsule, for little money.',
            drawback:
                'A dry capsule, so take it with a meal that has fat. It also adds black-pepper extract, which is not proven to help.'
        },
        {
            tier: 'B',
            items: [
                { id: 'hh-d3k2', perDay: 1 },
                { id: 'skip-d3', perDay: 1 }
            ],
            why: 'The cheapest way to get a full dose: a year of tablets with the right K2, topped up with a plain D3 capsule.',
            drawback: 'Two dry products to remember, so take both with a meal that has fat.'
        }
    ],
    magnesium: [
        {
            tier: 'S',
            items: [{ id: 'aftenova-mg', perDay: 2 }],
            why: 'Unbuffered means nothing cheaper is mixed in. The label shows both the pill weight and the magnesium, and 100 mg from 833 mg is what pure bisglycinate really holds, so the number can be trusted.',
            drawback: 'Dearer per 100 mg than Zoeco or Skip.'
        },
        {
            tier: 'A',
            items: [{ id: 'zoeco-mg', perDay: 2 }],
            why: 'Good form and the cheapest per 100 mg of the clearly labelled ones. Made to take in the evening.',
            drawback: 'The label does not give the weight of the compound, so you cannot check that it is pure.'
        },
        {
            tier: 'A',
            items: [{ id: 'skip-mg', perDay: 2 }],
            why: 'Cheap and plainly labelled.',
            drawback:
                '100 mg from 500 mg is a 20% ratio, more than pure bisglycinate holds (12–14%), so it may be mixed with another form.'
        },
        {
            tier: 'B',
            items: [{ id: 'gg-mg', perDay: 3 }],
            why: 'The dose is given as pure magnesium, which is honest.',
            drawback: 'You need three capsules a day, and it costs the most per 100 mg here.'
        }
    ],
    omega3: [
        {
            tier: 'S',
            items: [{ id: 'puori-o3', perDay: 2 }],
            why: 'Ranks first on proof of freshness: the shop page says the independent lab IFOS certifies it for purity and freshness, which most fish oils cannot show. It is triglyceride form, 74% omega-3 from small fish (anchovy, mackerel, sardine), and rich in EPA (1,250 mg EPA to 500 mg DHA per 3 capsules). Two capsules give 1.17 g of EPA + DHA.',
            drawback:
                'About 6.90 kr a day for 1.17 g, 3.8 times BioSalma. It has lemon flavour and caramel colour, which hide a stale smell, and a Swedish student thesis measured a high anisidine value for it, which the author put down to the flavour compounds, while its peroxide value was the lowest of the three oils tested.'
        },
        {
            tier: 'S',
            items: [{ id: 'biosalma-o3', perDay: 2 }],
            why: 'The best balance. Triglyceride form, 70% omega-3, 300 mg EPA and 200 mg DHA per capsule and vitamin E to slow rancidity, at the lowest price: 1.80 kr a day for 1 g. In the Lund University student thesis, a BioSalma omega-3 changed least over four weeks of heat and sunlight.',
            drawback:
                'No third-party freshness certificate is shown, the capsule is bovine gelatin, and the thesis does not say which of BioSalma’s omega-3 products it tested.'
        },
        {
            tier: 'A',
            items: [{ id: 'elexir-o3', perDay: 2 }],
            why: 'The same specification as BioSalma (triglyceride, 70%, 300 mg EPA + 200 mg DHA) with rosemary extract as the antioxidant, a good pick if you prefer a plant-based one. 1.95 kr a day for 1 g.',
            drawback:
                '8% dearer than BioSalma for the same oil. In the same thesis an Elexir Pharma omega-3 rose moderately in peroxide value and TOTOX under heat and sunlight (it may not be this exact product), so keep it cool.'
        },
        {
            tier: 'A',
            items: [{ id: 'minami-o3', perDay: 1 }],
            why: 'The most concentrated: 590 mg EPA and 130 mg DHA in one capsule (85% omega-3) from anchovy, sardine and mackerel, with rosemary and tocopherol antioxidants and a fish-gelatin capsule. One capsule gives 720 mg, so 1–2 a day is enough.',
            drawback:
                'About 6.80 kr per gram of EPA + DHA, 3.8 times BioSalma. Orange flavour hides smell, and the page does not say whether it is triglyceride or ethyl ester.'
        },
        {
            tier: 'B',
            items: [{ id: 'holistic-algae-o3', perDay: 2 }],
            why: 'The vegan choice: oil from algae, where fish get their omega-3 in the first place. Two capsules give 333 mg DHA and 167 mg EPA, with no fish and no mercury worry.',
            drawback:
                'About 8 kr a day for only 0.5 g, so a full gram costs about 16 kr, almost nine times BioSalma. Algae oil oxidises too, so the storage advice applies.'
        }
    ],
    b12: [
        {
            tier: 'S',
            items: [{ id: 'nordbo-b12', perDay: 1 }],
            why: 'Methylcobalamin at a full dose with nothing else in it. It is certified vegan, which is the group that needs B12 most.',
            drawback: 'Costs more than Bulk when Bulk has a sale.'
        },
        {
            tier: 'A',
            items: [{ id: 'bulk-b12', perDay: 1 }],
            why: 'The same form and dose for far less, and six months in one bottle.',
            drawback: 'The price is a campaign price, and the usual one is 259 kr. Check it before you buy.'
        },
        {
            tier: 'B',
            items: [{ id: 'by-b12', perDay: 1 }],
            why: 'The same form and dose.',
            drawback: 'The broccoli extract adds cost and no proven benefit.'
        }
    ],
    zinc: [
        {
            tier: 'S',
            items: [{ id: 'terranova-zn', perDay: 1 }],
            why: 'The everyday dose (10–15 mg) in a form attached to an amino acid, so it absorbs well and leaves room for the zinc in your food.',
            drawback: 'The dearest per 10 mg, and only 50 capsules.'
        },
        {
            tier: 'A',
            items: [{ id: 'nordbo-zn', perDay: 1 }],
            why: 'Three well-absorbed forms, and very cheap per 10 mg.',
            drawback: '25 mg is the EU upper limit, so take it every other day or you leave no room for zinc from food.'
        },
        {
            tier: 'B',
            items: [{ id: 'narokallan-zn', perDay: 1 }],
            why: 'A chelated form at a low price.',
            drawback: '25 mg is the EU upper limit, and a little leucine is added.'
        }
    ],
    selenium: [
        {
            tier: 'S',
            items: [{ id: 'ge-se', perDay: 1 }],
            why: 'Selenomethionine is stored in your body like a protein, so your level stays steady. A modest dose, and about a krona a day.',
            drawback: 'A tablet rather than a capsule.'
        },
        {
            tier: 'A',
            items: [{ id: 'heela-se', perDay: 1 }],
            why: 'Two forms: one stored, one used straight away.',
            drawback: 'Part of it is selenite, a salt that your body does not store.'
        },
        {
            tier: 'B',
            items: [{ id: 'terranova-se', perDay: 1 }],
            why: 'The good stored form.',
            drawback: 'Nearly three times the price, with an extra ingredient you did not ask for.'
        }
    ],
    boron: [
        {
            tier: 'S',
            items: [{ id: 'now-boron', perDay: 1 }],
            why: 'The boron is attached to glycine in a branded form made for absorption, from a brand that lists its ingredients fully.',
            drawback: 'Dearer than Solgar. The iHerb price could not be read, so open the page.'
        },
        {
            tier: 'A',
            items: [{ id: 'solgar-boron', perDay: 1 }],
            why: 'The same 3 mg for a quarter less. Boric acid is absorbed well, so the fancier form is not a big gain.',
            drawback: 'The shop title says "multi-chelated" but the label lists boric acid, so read the box.'
        }
    ],
    creatine: [
        {
            tier: 'S',
            items: [{ id: 'bulk-creapure', perDay: 1 }],
            why: 'Creapure is made at one German factory known for very clean creatine. That is the purest you can buy.',
            drawback: 'Nearly three times the price of plain monohydrate, with no proven extra effect.'
        },
        {
            tier: 'A',
            items: [{ id: 'bulk-creatine', perDay: 1 }],
            why: 'Plain monohydrate is what the studies used, at 99.9% purity.',
            drawback: 'A campaign price: the usual price is 390 kr.'
        },
        {
            tier: 'A',
            items: [{ id: 'addeira', perDay: 1 }],
            why: 'The same plain creatine at the same price as Bulk, but with no sale that could end.',
            drawback: 'A smaller brand, and no purity test result is shown.'
        },
        {
            tier: 'B',
            items: [{ id: 'ss-creatine', perDay: 1 }],
            why: 'A known Swedish brand and the same compound.',
            drawback: 'Over half as much again as Addeira for the same thing.'
        }
    ],
    glycine: [
        {
            tier: 'S',
            items: [{ id: 'bulk-glycine', perDay: 1 }],
            why: 'Pure glycine and nothing else. Powder is how glycine is meant to be taken: you stir 3 g into water.',
            drawback: 'A campaign price: the usual price is 259 kr, which is still cheap. A 1 kg bag is 119 kr.'
        },
        {
            tier: 'B',
            items: [{ id: 'rawpowder-gly', perDay: 1 }],
            why: 'The same compound without any taste.',
            drawback: 'Six capsules make one dose, so it costs about twenty times more than the powder.'
        }
    ],
    nac: [
        {
            tier: 'S',
            items: [{ id: 'viterna-nac', perDay: 1 }],
            why: 'Plain NAC at the standard 600 mg and the lowest price of the clearly labelled ones.',
            drawback: 'NAC smells of sulphur, as all NAC does.'
        },
        {
            tier: 'A',
            items: [{ id: 'reyou-nac', perDay: 1 }],
            why: 'Plain NAC made in Sweden, with no unnecessary additives.',
            drawback: 'Dearer than Viterna.'
        },
        {
            tier: 'A',
            items: [{ id: 'ss-nac', perDay: 1 }],
            why: 'Plain NAC with the dose clearly given.',
            drawback: 'A quarter dearer than Viterna.'
        },
        {
            tier: 'B',
            items: [{ id: 'now-nac', perDay: 2 }],
            why: 'A well-known brand, and vegan.',
            drawback: 'About 70% more per 600 mg than Viterna, and the added selenium counts toward your daily total.'
        }
    ],
    iodine: [
        {
            tier: 'S',
            items: [{ id: 'nutrisorb-iodine', perDay: 1 }],
            why: 'Potassium iodide gives a steady 150 µg, exactly the daily amount, in one drop. A bottle lasts almost a year, and three shops sell it.',
            drawback: 'A liquid in a dropper bottle, not a capsule.'
        },
        {
            tier: 'A',
            items: [{ id: 'helhets-iodine', perDay: 1 }],
            why: 'The iodine comes from whole organic seaweed, with 150 µg stated per capsule, and three shops sell it.',
            drawback:
                'Seaweed varies from batch to batch, so the real dose can differ from the label. It also adds vitamin A and B12 that you do not need.'
        },
        {
            tier: 'A',
            items: [{ id: 'now-kelp', perDay: 1 }],
            why: 'A well-known brand with 150 µg of iodine from kelp in each tablet, and more than six months in a bottle.',
            drawback: 'Kelp iodine varies from batch to batch.'
        },
        {
            tier: 'B',
            items: [{ id: 'holistic-iodine', perDay: 1 }],
            why: 'A low price for one capsule a day.',
            drawback:
                '200 µg is above the 150 µg recommended intake, and the page does not say where the iodine comes from.'
        }
    ]
};

const byId = new Map(ALL_PRODUCTS.map(p => [p.id, p]));

export const productOf = (item: Item): Product => {
    const found = byId.get(item.id);
    if (!found) throw new Error(`Unknown product: ${item.id}`);
    return found;
};

/** A product's cheapest priced offer, or undefined when none had a price. */
export const cheapest = (p: Product): Offer | undefined =>
    p.offers.filter(o => o.price !== null).sort((a, b) => (a.price ?? 0) - (b.price ?? 0))[0];

/** What one unit costs at the cheapest shop. */
export const unitPrice = (p: Product): number | null => {
    const price = cheapest(p)?.price;
    return price === undefined || price === null ? null : price / p.count;
};

/** What a day of a pick costs at the cheapest shops, or null when a price is missing. */
export function dayCost(pick: Choice): number | null {
    let total = 0;
    for (const item of pick.items) {
        const unit = unitPrice(productOf(item));
        if (unit === null) return null;
        total += unit * item.perDay;
    }
    return total;
}

/** How much of one ingredient a day of the pick gives. */
export const dayAmount = (pick: Choice, key: string): number =>
    pick.items.reduce((sum, item) => sum + (productOf(item).amounts[key] ?? 0) * item.perDay, 0);

/** The price that picks are ranked on: per standard amount of the active ingredient, or per day when there is none. */
export function valueOf(pick: Choice, metric: { key: string; per: number } | undefined): number | null {
    const day = dayCost(pick);
    if (day === null || !metric) return day;
    const amount = dayAmount(pick, metric.key);
    return amount > 0 ? (day / amount) * metric.per : null;
}

/** Best ingredients keeps the editorial order, which is already by tier; best value sorts by price. */
export function ordered(
    id: string,
    metric: { key: string; per: number } | undefined,
    by: 'quality' | 'value'
): Choice[] {
    const list = [...(PICKS[id] ?? [])];
    if (by === 'quality') return list;
    return list.sort((a, b) => (valueOf(a, metric) ?? Infinity) - (valueOf(b, metric) ?? Infinity));
}
