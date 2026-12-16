/**
 * Parts and price estimates, mostly the lowest store price on komponentkoll.se on the CHECKED date. A few power
 * supplies are from older listings, as their notes say. Radiator sizes are not from those pages.
 */
export const CHECKED = '2026-12-16';

export type Slot = 'cpu' | 'cooler' | 'board' | 'ram' | 'gpu' | 'ssd' | 'psu' | 'case' | 'fans';
export type Size = 'ATX' | 'mATX' | 'ITX' | 'EATX';

/** A part as its catalogue file holds it, in the order of the file's columns. */
export type Row = (string | number)[];

interface Base {
    id: string;
    name: string;
    /** An estimate in SEK; null for parts from the search, which have none. */
    price: number | null;
    /** The product's page; without it the link searches for the name. */
    url?: string;
    note: string;
    /** A few specs for the search list, and the catalogue row; both only on searched parts and cards. */
    short?: string;
    row?: Row;
}

export interface Parts {
    /** `watts` is the most the chip draws under load, which is above its TDP on AMD. */
    cpu: Base & { socket: string; watts: number; graphics: boolean; cooler: boolean; zen5?: boolean };
    /** `radiator` is set on liquid coolers, in mm. */
    cooler: Base & { height: number | null; sockets: string[]; radiator?: number; rgb?: boolean; white?: boolean };
    /** `ram` is the memory type it takes. null stands for unknown, here and on cases. */
    board: Base & {
        socket: string;
        size: Size;
        wifi: boolean | null;
        chipset: string;
        ram: string;
        slots: number | null;
        fanHeaders?: number;
    };
    ram: Base & { gb: number; type: string; modules: number; rgb?: boolean; height?: number };
    gpu: Base & {
        chip: string;
        watts: number;
        length: number;
        vram: number;
        fans: number;
        lit: boolean;
        white: boolean;
    };
    /** `count` is how many fans are bought: those in a pack, times the packs. */
    fans: Base & { size: number; count: number; rgb: boolean };
    /** `sata` drives need two cables; M.2 drives need none. */
    ssd: Base & { sata?: boolean };
    /** `form` is the power supply's shape, such as ATX or SFX. */
    psu: Base & { watts: number; length?: number; form?: string };
    case: Base & {
        sizes: Size[];
        maxGpu: number | null;
        maxCooler: number | null;
        radiator: number | null;
        fans: boolean | null;
        white?: boolean;
        /** The power supply shapes and length it takes; not set when unknown. */
        psuForms?: string[];
        maxPsu?: number;
    };
}

const page = (slug: string): string => `https://komponentkoll.se/produkt/${slug}`;

/** A graphics card as the catalogue file holds it, in the order of its columns. */
export type CardRow = [string, string, string, number, number, number, number, number, number, string];

/** Series that are still made. */
export const CURRENT_CHIP = /GeForce RTX 50\d0|RX 90\d0|Arc B5\d0/;

/**
 * One estimate per chip and memory size: about the cheapest new card listed on the CHECKED date (the RTX 5050 and
 * RX 9060 XT 8 GB from less certain listings). Brands differ by thousands.
 */
const CHIP_PRICES: Record<string, number> = {
    'Arc B580 12': 4566,
    'RTX 5050 8': 2499,
    'RTX 5060 8': 5087,
    'RTX 5060 Ti 8': 7890,
    'RTX 5060 Ti 16': 9990,
    'RTX 5070 12': 9899,
    'RTX 5070 Ti 16': 16490,
    'RTX 5080 16': 24990,
    'RTX 5090 32': 95990,
    'RX 9060 XT 8': 4290,
    'RX 9060 XT 16': 8290,
    'RX 9070 16': 10101,
    'RX 9070 XT 16': 13790
};

export function cardOf(row: CardRow): Parts['gpu'] {
    const [id, name, chip, vram, length, watts, fans, lit, white, asin] = row;
    const model = chip.replace(/^(GeForce|Radeon) /, '').replace(/ \d+ GB$/, '');
    const price = CHIP_PRICES[`${model} ${String(vram)}`] ?? null;
    const about =
        price !== null
            ? 'The price is typical for this chip; brands differ.'
            : CURRENT_CHIP.test(chip)
              ? 'No price checked for this chip.'
              : 'An older card, so no price estimate.';
    return {
        id: `od-${id}`,
        name,
        chip,
        price,
        url: asin
            ? `https://www.amazon.se/dp/${asin}`
            : `https://komponentkoll.se/search?t=${encodeURIComponent(model)}`,
        watts,
        length,
        vram,
        fans,
        lit: lit === 1,
        white: white === 1,
        row,
        note: `${chip}, ${String(length)} mm, ${String(watts)} W. ${about}`
    };
}

/** Offered without searching, and used by the budget builds. Rows copied from the catalogue file. */
const ROWS: CardRow[] = [
    [
        '76327be4-2bd2-4914-ac6b-f6fbdc6ea954',
        'Intel Limited Edition Arc B580 12 GB GDDR6',
        'Arc B580',
        12,
        272,
        190,
        2,
        1,
        0,
        'B0DPM9923G'
    ],
    [
        '6c9f1588-ddd4-4471-89ed-e2856cdb053d',
        'ZOTAC GAMING GeForce RTX 5060 SOLO 8GB GDDR7',
        'GeForce RTX 5060',
        8,
        164.5,
        145,
        1,
        0,
        0,
        'B0F8TJZ4VQ'
    ],
    [
        '8c6489d1-69b1-489a-861f-8e9e681c472f',
        'ASUS Dual Radeon RX 9060 XT 16GB GDDR6',
        'Radeon RX 9060 XT 16 GB',
        16,
        202,
        160,
        2,
        0,
        0,
        'B0FLHBFFX4'
    ],
    [
        'a837f3b1-54b1-41ee-af0d-61318f7a5a47',
        'GIGABYTE GeForce RTX 5060 Ti WINDFORCE 16G GDDR7',
        'GeForce RTX 5060 Ti 16 GB',
        16,
        208,
        180,
        2,
        0,
        0,
        'B0F5BB8P3Q'
    ],
    [
        '9e4f7930-c0cd-4e33-92a8-4227b44cde8d',
        'ASUS Dual GeForce RTX 5070 12GB GDDR7 OC Edition',
        'GeForce RTX 5070',
        12,
        249,
        250,
        2,
        0,
        0,
        'B0FG6164PS'
    ],
    [
        '9815cb78-c1e7-49a8-b006-0635269d73cd',
        'XFX Swift AMD Radeon RX 9070 OC Triple Fan Gaming Edition 16GB GDDR6',
        'Radeon RX 9070',
        16,
        350,
        220,
        3,
        1,
        0,
        'B0DXLBTL4B'
    ],
    [
        'f7a5a4a1-b0cd-4715-a43a-775899d17039',
        'PowerColor Hellhound OC Radeon RX 9070 XT 16GB GDDR6',
        'Radeon RX 9070 XT',
        16,
        327,
        304,
        3,
        1,
        0,
        'B0CVVLV5TV'
    ],
    [
        '3093e821-dab8-41e3-94a4-2504e4399268',
        'PNY GeForce RTX 5070 Ti 16GB GDDR7 Overclocked Triple Fan VERTO Edition',
        'GeForce RTX 5070 Ti',
        16,
        300,
        300,
        3,
        0,
        0,
        'B0DXL7GSYC'
    ],
    [
        '1bb8064e-90a1-4c39-a6a0-e111b8bf0423',
        'MSI GeForce RTX 5080 16G GAMING TRIO OC',
        'GeForce RTX 5080',
        16,
        338,
        360,
        3,
        1,
        0,
        'B0BX6LGM2X'
    ],
    [
        'be8d76ee-f296-4dff-801c-e7c864af4052',
        'ASUS TUF Gaming GeForce RTX 5090 32GB GDDR7',
        'GeForce RTX 5090',
        32,
        348,
        575,
        3,
        1,
        0,
        'B0DS2Z8854'
    ]
];
const RECOMMENDED_CARDS = ROWS.map(cardOf);

export const PARTS: { [S in Slot]: Parts[S][] } = {
    cpu: [
        {
            id: '7500f',
            name: 'AMD Ryzen 5 7500F (6 cores, tray)',
            price: 1649,
            url: page('1382622-amd-ryzen-5-7500f'),
            socket: 'AM5',
            watts: 88,
            graphics: false,
            cooler: false,
            note: 'The cheapest way into AM5. Needs a graphics card to show a picture.'
        },
        {
            id: '7600x',
            name: 'AMD Ryzen 5 7600X (6 cores, tray)',
            price: 1899,
            url: page('1350218-amd-ryzen-5-7600x'),
            socket: 'AM5',
            watts: 142,
            graphics: true,
            cooler: false,
            note: 'A little faster than the 7500F, with simple built-in graphics.'
        },
        {
            id: '9600x',
            name: 'AMD Ryzen 5 9600X (6 cores)',
            price: 1989,
            url: page('1400635'),
            socket: 'AM5',
            watts: 88,
            graphics: true,
            cooler: false,
            zen5: true,
            note: 'Newer 6-core that runs cool.'
        },
        {
            id: '9700x',
            name: 'AMD Ryzen 7 9700X (8 cores)',
            price: 2916,
            url: page('1400638-amd-ryzen-7-9700x'),
            socket: 'AM5',
            watts: 88,
            graphics: true,
            cooler: false,
            zen5: true,
            note: '8 cores for gaming and everyday work, with low power use.'
        },
        {
            id: '7800x3d',
            name: 'AMD Ryzen 7 7800X3D (8 cores)',
            price: 3367,
            url: page('1373601-amd-ryxen-7-7800x3d'),
            socket: 'AM5',
            watts: 162,
            graphics: true,
            cooler: false,
            note: 'Very strong for games, thanks to its large cache.'
        },
        {
            id: '9900x',
            name: 'AMD Ryzen 9 9900X (12 cores)',
            price: 4000,
            url: page('1400641-amd-ryzen-9-9900x'),
            socket: 'AM5',
            watts: 162,
            graphics: true,
            cooler: false,
            zen5: true,
            note: 'For editing, rendering and compiling.'
        },
        {
            id: '9800x3d',
            name: 'AMD Ryzen 7 9800X3D (8 cores)',
            price: 4099,
            url: page('1404445-amd-ryzen-7-9800x3d'),
            socket: 'AM5',
            watts: 162,
            graphics: true,
            cooler: false,
            zen5: true,
            note: 'One of the fastest gaming processors.'
        },
        {
            id: '9950x3d',
            name: 'AMD Ryzen 9 9950X3D (16 cores)',
            price: 6525,
            url: page('1435622-amd-ryzen-9-9950x3d'),
            socket: 'AM5',
            watts: 230,
            graphics: true,
            cooler: false,
            zen5: true,
            note: 'Top gaming and heavy work in one.'
        },
        {
            id: '225',
            name: 'Intel Core Ultra 5 225 (10 cores)',
            price: 2176,
            url: page('1428442-intel-core-ultra-5-225-3-3-ghz-42mb'),
            socket: 'LGA1851',
            watts: 121,
            graphics: true,
            cooler: true,
            note: 'Comes with a cooler. Suits everyday work more than gaming.'
        },
        {
            id: '250kplus',
            name: 'Intel Core Ultra 5 250K Plus',
            price: 2449,
            url: page('1468355-intel-core-ultra-7-250k-plus'),
            socket: 'LGA1851',
            watts: 159,
            graphics: true,
            cooler: false,
            note: 'Newer Intel mid-range with many cores.'
        },
        {
            id: '265k',
            name: 'Intel Core Ultra 7 265K (20 cores)',
            price: 3790,
            url: page('1403553-intel-core-ultra-7-265k'),
            socket: 'LGA1851',
            watts: 250,
            graphics: true,
            cooler: false,
            note: 'Many cores for heavy work. Draws a lot of power.'
        }
    ],
    cooler: [
        {
            id: 'pa120se',
            name: 'Thermalright Peerless Assassin 120 SE',
            price: 449,
            url: page('1379099-thermalright-peerless-assasin-120-se-kj-ler-sort'),
            height: 155,
            sockets: ['AM5', 'AM4', 'LGA1851', 'LGA1700', 'LGA1200'],
            note: 'Two towers and two fans. Great for the price.'
        },
        {
            id: 'pa120argb',
            name: 'Thermalright Peerless Assassin 120 ARGB',
            price: 458,
            url: page('1379102-thermalright-peerless-assasin-120-se-argb-kylare-svart'),
            height: 155,
            sockets: ['AM5', 'AM4', 'LGA1851', 'LGA1700', 'LGA1200'],
            rgb: true,
            note: 'The same cooler with RGB fans.'
        },
        {
            id: 'ak400g2',
            name: 'DeepCool AK400 G2 (white)',
            price: 446,
            url: page('1467759-deepcool-ak400-g2-wh'),
            height: 156,
            sockets: ['AM5', 'AM4', 'LGA1851', 'LGA1700', 'LGA1200'],
            note: 'One tower. Simpler to fit around the memory.'
        },
        {
            id: 'lf360',
            name: 'Arctic Liquid Freezer III Pro 360 (liquid)',
            price: 863,
            url: page('1437055-arctic-liquid-freezer-iii-pro-360'),
            height: 55,
            sockets: ['AM5', 'AM4', 'LGA1851', 'LGA1700'],
            radiator: 360,
            note: 'Liquid cooling with a 360 mm radiator, for the hottest processors.'
        }
    ],
    board: [
        {
            id: 'b650m-hdv',
            name: 'ASRock B650M-HDV/M.2',
            price: 1099,
            url: page('1371138-asrock-b650m-hdv-m-2'),
            socket: 'AM5',
            size: 'mATX',
            wifi: false,
            chipset: 'B650',
            ram: 'DDR5',
            slots: 2,
            note: 'The cheapest board here. Two memory slots, no Wi-Fi.'
        },
        {
            id: 'b650e-max',
            name: 'ASUS B650E Max Gaming WiFi',
            price: 1369,
            url: page('1409213-asus-b650e-max-gaming-wifi'),
            socket: 'AM5',
            size: 'ATX',
            wifi: true,
            chipset: 'B650E',
            ram: 'DDR5',
            slots: 4,
            note: 'Cheap for a full-size board with Wi-Fi and three M.2 slots.'
        },
        {
            id: 'd3hp',
            name: 'Gigabyte B850M D3HP',
            price: 1399,
            url: page('1428436-gigabyte-b850m-d3hp'),
            socket: 'AM5',
            size: 'mATX',
            wifi: false,
            chipset: 'B850',
            ram: 'DDR5',
            slots: 4,
            note: 'Small board, four memory slots, no Wi-Fi.'
        },
        {
            id: 'b850m-proa',
            name: 'ASRock B850M Pro-A',
            price: 1598,
            url: page('1429646-asrock-b850m-pro-a'),
            socket: 'AM5',
            size: 'mATX',
            wifi: false,
            chipset: 'B850',
            ram: 'DDR5',
            slots: 4,
            note: 'Small board with three M.2 slots, no Wi-Fi.'
        },
        {
            id: 'b850-gaming',
            name: 'MSI B850 Gaming Plus WiFi',
            price: 1999,
            url: page('1428455-msi-b850-gaming-plus-wifi'),
            socket: 'AM5',
            size: 'ATX',
            wifi: true,
            chipset: 'B850',
            ram: 'DDR5',
            slots: 4,
            note: 'Newer chipset, Wi-Fi 7 and three M.2 slots.'
        },
        {
            id: 'z890',
            name: 'ASUS TUF Gaming Z890-Plus WiFi',
            price: 2936,
            url: page('1403568-asus-tuf-gaming-z890-plus-wifi'),
            socket: 'LGA1851',
            size: 'ATX',
            wifi: true,
            chipset: 'Z890',
            ram: 'DDR5',
            slots: 4,
            note: 'For the Intel processors. Four M.2 slots.'
        }
    ],
    ram: [
        {
            id: 'fury16',
            name: 'Kingston Fury Beast 16 GB (2×8) DDR5-6000 CL30',
            price: 4689,
            url: page('1394331-kingston-fury-beast-ddr5-6000'),
            gb: 16,
            type: 'DDR5',
            modules: 2,
            note: 'Works, but is getting tight for new games.'
        },
        {
            id: 'vengeance32',
            name: 'Corsair Vengeance 32 GB (2×16) DDR5-6000 CL30',
            price: 7990,
            url: page('1382033-corsair-vengeance-ddr5-6000-c30-dc'),
            gb: 32,
            type: 'DDR5',
            modules: 2,
            note: 'The comfortable amount. Memory is unusually expensive right now.'
        },
        {
            id: 'furyrgb32',
            name: 'Kingston Fury Beast RGB 32 GB (2×16) DDR5-6000 CL30',
            price: 9332,
            url: page('1394151-kingston-32gb-2x16gb-ddr5-6000mhz-cl30-fury-beast-rgb-vit-amd-expo-xmp-3-0'),
            gb: 32,
            type: 'DDR5',
            modules: 2,
            rgb: true,
            note: 'The same amount, with lights.'
        },
        {
            id: 'fury64',
            name: 'Kingston Fury Beast 64 GB (2×32) DDR5-6000 CL30',
            price: 18990,
            url: page('1394150-kingston-64gb-2x32gb-ddr5-6000mhz-cl30-fury-beast-vit-amd-expo-xmp-3-0'),
            gb: 64,
            type: 'DDR5',
            modules: 2,
            note: 'For video editing and virtual machines. Not needed for games.'
        }
    ],
    fans: [
        {
            id: 'p12pro5',
            name: 'Arctic P12 Pro PST (5 × 120 mm)',
            price: 221,
            url: page('1443889-arctic-p12-pro-pst-5-pack'),
            size: 120,
            count: 5,
            rgb: false,
            note: 'Five fans for little money. Enough for any case here.'
        },
        {
            id: 'tlc12c3',
            name: 'Thermalright TL-C12C-S ARGB (3 × 120 mm)',
            price: 249,
            url: page('1379106-thermalright-tl-c12c-s-argb-black-3-pack'),
            size: 120,
            count: 3,
            rgb: true,
            note: 'Three fans with lights.'
        }
    ],
    // Chosen cards from the catalogue are added here
    gpu: [...RECOMMENDED_CARDS],
    ssd: [
        {
            id: 'nv3-1',
            name: 'Kingston NV3 1 TB',
            price: 1699,
            url: page('1400662-kingston-nv3-m-2-nvme-gen-4-1tb'),
            note: 'Enough to start with.'
        },
        {
            id: 'nv3',
            name: 'Kingston NV3 2 TB',
            price: 3292,
            url: page('1400661-kingston-nv3-m-2-nvme-gen-4-2tb'),
            note: 'Fast enough for games and everyday use.'
        },
        {
            id: 'sn7100',
            name: 'WD Black SN7100 2 TB',
            price: 4490,
            url: page('1429029-wd-black-sn7100'),
            note: 'Faster; the difference is small in games.'
        }
    ],
    psu: [
        {
            id: 'cx650',
            name: 'Corsair CX650 (650 W, Bronze)',
            price: 599,
            url: page('1390698-corsair-cx650-650w'),
            watts: 650,
            length: 125,
            note: 'Cheap and older design. Fine for low and mid-range cards.'
        },
        {
            id: 'a750gl',
            name: 'MSI MAG A750GL (750 W, Gold)',
            price: 1400,
            watts: 750,
            note: 'Rough estimate from an older price.'
        },
        {
            id: 'a850gl',
            name: 'MSI MAG A850GL (850 W, Gold)',
            price: 1500,
            watts: 850,
            note: 'Rough estimate from an older price.'
        },
        {
            id: 'focus1000',
            name: 'Seasonic Focus GX 1000 (1000 W, Gold)',
            price: 1850,
            watts: 1000,
            note: 'Rough estimate from an older price. For the biggest graphics cards.'
        }
    ],
    case: [
        {
            id: 'o11mini',
            name: 'Lian Li O11 Dynamic Mini V2',
            price: 1229,
            url: page('1447178-lian-li-o11d-mini-v2-svart'),
            sizes: ['ATX', 'mATX', 'ITX'],
            maxGpu: 400,
            maxCooler: 160,
            radiator: 360,
            fans: false,
            note: 'Compact showcase with glass front and side. Buy fans separately.'
        },
        {
            id: 'h5',
            name: 'NZXT H5 Flow RGB (white)',
            price: 899,
            url: page('1401436-nzxt-h5-flow-2024-rgb-vit'),
            sizes: ['ATX', 'mATX', 'ITX'],
            maxGpu: 410,
            maxCooler: 170,
            radiator: 360,
            fans: true,
            note: 'Airy front, room for long cards.'
        },
        {
            id: 'popsilent',
            name: 'Fractal Design Pop Silent',
            price: 1099,
            url: page('1324845-fractal-design-pop-silent-black-solid'),
            sizes: ['ATX', 'mATX', 'ITX'],
            maxGpu: 380,
            maxCooler: 170,
            radiator: 280,
            fans: true,
            note: 'Closed, sound-damped front, for a quiet computer.'
        },
        {
            id: 'northxl',
            name: 'Fractal Design North XL',
            price: 1880,
            url: page('1393207-fractal-design-north-xl'),
            sizes: ['EATX', 'ATX', 'mATX', 'ITX'],
            maxGpu: 413,
            maxCooler: 185,
            radiator: 420,
            fans: true,
            note: 'Big, with a wood front. The most room for large cards and radiators.'
        }
    ]
};

export const SLOTS: Record<Slot, string> = {
    case: 'Case',
    board: 'Motherboard',
    gpu: 'Graphics card',
    cpu: 'Processor',
    ram: 'Memory',
    ssd: 'Storage',
    psu: 'Power supply',
    cooler: 'CPU cooler',
    fans: 'Case fans'
};

export type Picks = Partial<Record<Slot, string>>;

export const PRESETS: { name: string; picks: Picks }[] = [
    {
        name: '<17,000 SEK',
        picks: {
            cpu: '7500f',
            cooler: 'pa120se',
            board: 'b650m-hdv',
            ram: 'fury16',
            gpu: 'od-6c9f1588-ddd4-4471-89ed-e2856cdb053d',
            ssd: 'nv3-1',
            psu: 'cx650',
            case: 'h5'
        }
    },
    {
        name: '<20,000 SEK',
        picks: {
            cpu: '7500f',
            cooler: 'pa120se',
            board: 'b650e-max',
            ram: 'fury16',
            gpu: 'od-8c6489d1-69b1-489a-861f-8e9e681c472f',
            ssd: 'nv3-1',
            psu: 'cx650',
            case: 'h5'
        }
    },
    {
        name: '<25,000 SEK',
        picks: {
            cpu: '7800x3d',
            cooler: 'pa120se',
            board: 'b650e-max',
            ram: 'fury16',
            gpu: 'od-9815cb78-c1e7-49a8-b006-0635269d73cd',
            ssd: 'nv3-1',
            psu: 'a750gl',
            case: 'h5'
        }
    },
    {
        name: '<35,000 SEK',
        picks: {
            cpu: '9800x3d',
            cooler: 'pa120se',
            board: 'b850-gaming',
            ram: 'vengeance32',
            gpu: 'od-f7a5a4a1-b0cd-4715-a43a-775899d17039',
            ssd: 'nv3',
            psu: 'a850gl',
            case: 'h5'
        }
    }
];
