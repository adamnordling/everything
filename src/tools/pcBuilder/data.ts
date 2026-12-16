/**
 * Parts and price estimates, mostly the lowest store price on komponentkoll.se on the CHECKED date. A few power
 * supplies are from older listings, as their notes say. Radiator sizes are not from those pages.
 */
export const CHECKED = '2026-12-16';

export type Slot = 'cpu' | 'cooler' | 'board' | 'ram' | 'gpu' | 'ssd' | 'psu' | 'case';
export type Socket = 'AM5' | 'LGA1851';
export type Size = 'ATX' | 'mATX';

interface Base {
    id: string;
    name: string;
    /** An estimate in SEK. */
    price: number;
    /** The product's page; without it the link searches for the name. */
    url?: string;
    note: string;
}

export interface Parts {
    /** `watts` is the most the chip draws under load, which is above its TDP on AMD. */
    cpu: Base & { socket: Socket; watts: number; graphics: boolean; cooler: boolean; zen5?: boolean };
    /** `radiator` is set on liquid coolers, in mm. */
    cooler: Base & { height: number; sockets: Socket[]; radiator?: number; rgb?: boolean };
    board: Base & { socket: Socket; size: Size; wifi: boolean; chipset: string };
    ram: Base & { gb: number; rgb?: boolean };
    gpu: Base & { watts: number; length: number; vram: number };
    ssd: Base;
    psu: Base & { watts: number };
    case: Base & { sizes: Size[]; maxGpu: number; maxCooler: number; radiator: number; fans: boolean };
}

const page = (slug: string): string => `https://komponentkoll.se/produkt/${slug}`;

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
            sockets: ['AM5', 'LGA1851'],
            note: 'Two towers and two fans. Great for the price.'
        },
        {
            id: 'pa120argb',
            name: 'Thermalright Peerless Assassin 120 ARGB',
            price: 458,
            url: page('1379102-thermalright-peerless-assasin-120-se-argb-kylare-svart'),
            height: 155,
            sockets: ['AM5', 'LGA1851'],
            rgb: true,
            note: 'The same cooler with RGB fans.'
        },
        {
            id: 'ak400g2',
            name: 'DeepCool AK400 G2 (white)',
            price: 446,
            url: page('1467759-deepcool-ak400-g2-wh'),
            height: 156,
            sockets: ['AM5', 'LGA1851'],
            note: 'One tower. Simpler to fit around the memory.'
        },
        {
            id: 'lf360',
            name: 'Arctic Liquid Freezer III Pro 360 (liquid)',
            price: 863,
            url: page('1437055-arctic-liquid-freezer-iii-pro-360'),
            height: 55,
            sockets: ['AM5', 'LGA1851'],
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
            note: 'Works, but is getting tight for new games.'
        },
        {
            id: 'vengeance32',
            name: 'Corsair Vengeance 32 GB (2×16) DDR5-6000 CL30',
            price: 7990,
            url: page('1382033-corsair-vengeance-ddr5-6000-c30-dc'),
            gb: 32,
            note: 'The comfortable amount. Memory is unusually expensive right now.'
        },
        {
            id: 'furyrgb32',
            name: 'Kingston Fury Beast RGB 32 GB (2×16) DDR5-6000 CL30',
            price: 9332,
            url: page('1394151-kingston-32gb-2x16gb-ddr5-6000mhz-cl30-fury-beast-rgb-vit-amd-expo-xmp-3-0'),
            gb: 32,
            rgb: true,
            note: 'The same amount, with lights.'
        },
        {
            id: 'fury64',
            name: 'Kingston Fury Beast 64 GB (2×32) DDR5-6000 CL30',
            price: 18990,
            url: page('1394150-kingston-64gb-2x32gb-ddr5-6000mhz-cl30-fury-beast-vit-amd-expo-xmp-3-0'),
            gb: 64,
            note: 'For video editing and virtual machines. Not needed for games.'
        }
    ],
    gpu: [
        {
            id: '5060',
            name: 'Zotac RTX 5060 Solo 8 GB',
            price: 5087,
            url: page('1441562-zotac-geforce-rtx-5060-solo'),
            watts: 145,
            length: 165,
            vram: 8,
            note: 'Short, low-power card for 1080p.'
        },
        {
            id: '5060ti',
            name: 'Gainward RTX 5060 Ti Ghost 8 GB',
            price: 7890,
            url: page('1441534-gainward-geforce-rtx-5060-ti-ghost'),
            watts: 180,
            length: 262,
            vram: 8,
            note: 'Faster, but the 9060 XT has twice the memory for a little more.'
        },
        {
            id: '9060xt',
            name: 'ASUS Dual RX 9060 XT 16 GB',
            price: 8290,
            url: page('1449155-asus-radeon-rx-9060-xt-dual'),
            watts: 182,
            length: 202,
            vram: 16,
            note: 'Good 1080p and entry 1440p card.'
        },
        {
            id: '5070',
            name: 'ASUS Dual RTX 5070 OC 12 GB',
            price: 9899,
            url: page('1441486-asus-geforce-rtx-5070-12gb-dual-oc'),
            watts: 250,
            length: 249,
            vram: 12,
            note: 'A solid 1440p card.'
        },
        {
            id: '5060ti16',
            name: 'Gigabyte RTX 5060 Ti Windforce 16 GB',
            price: 9990,
            url: page('1440593-gigabyte-geforce-rtx-5060-ti-windforce-oc'),
            watts: 180,
            length: 208,
            vram: 16,
            note: 'Plenty of memory, but the 5070 is faster for the same money.'
        },
        {
            id: '9070',
            name: 'XFX RX 9070 Swift 16 GB',
            price: 10101,
            url: page('1443411-xfx-radeon-rx-9070-swift-triple-90mm-fan-black'),
            watts: 220,
            length: 290,
            vram: 16,
            note: '1440p with memory to spare.'
        },
        {
            id: '9070xt',
            name: 'PowerColor Hellhound RX 9070 XT 16 GB',
            price: 13790,
            url: page('1434570-powercolor-radeon-rx-9070-xt-16gb-hellhound'),
            watts: 317,
            length: 327,
            vram: 16,
            note: 'Strong 1440p card. Long, so check the case.'
        },
        {
            id: '5070ti',
            name: 'PNY RTX 5070 Ti OC 16 GB',
            price: 16490,
            url: page('1431531-pny-geforce-rtx-5070-ti-16gb-oc'),
            watts: 300,
            length: 300,
            vram: 16,
            note: 'For 1440p and up, with DLSS and better ray tracing.'
        },
        {
            id: '5080',
            name: 'MSI RTX 5080 Gaming Trio OC 16 GB',
            price: 24990,
            url: page('1428969-msi-geforce-rtx-5080-16gb-gaming-trio-oc-white'),
            watts: 360,
            length: 338,
            vram: 16,
            note: 'For 4K gaming.'
        },
        {
            id: '5090',
            name: 'ASUS TUF RTX 5090 OC 32 GB',
            price: 97990,
            url: page('1429715-asus-tuf-gaming-geforce-rtx-5090-oc-32gb'),
            watts: 575,
            length: 348,
            vram: 32,
            note: 'The fastest there is, at an extreme price.'
        }
    ],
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
            sizes: ['ATX', 'mATX'],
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
            sizes: ['ATX', 'mATX'],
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
            sizes: ['ATX', 'mATX'],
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
            sizes: ['ATX', 'mATX'],
            maxGpu: 413,
            maxCooler: 185,
            radiator: 420,
            fans: true,
            note: 'Big, with a wood front. The most room for large cards and radiators.'
        }
    ]
};

export const SLOTS: Record<Slot, string> = {
    cpu: 'Processor',
    cooler: 'CPU cooler',
    board: 'Motherboard',
    ram: 'Memory',
    gpu: 'Graphics card',
    ssd: 'Storage',
    psu: 'Power supply',
    case: 'Case'
};

export type Picks = Partial<Record<Slot, string>>;

export const PRESETS: { name: string; picks: Picks }[] = [
    {
        name: 'Budget',
        picks: {
            cpu: '7500f',
            cooler: 'pa120se',
            board: 'b650e-max',
            ram: 'fury16',
            gpu: '5060',
            ssd: 'nv3',
            psu: 'cx650',
            case: 'h5'
        }
    },
    {
        name: 'Balanced',
        picks: {
            cpu: '7600x',
            cooler: 'pa120se',
            board: 'b650e-max',
            ram: 'vengeance32',
            gpu: '9060xt',
            ssd: 'nv3',
            psu: 'cx650',
            case: 'h5'
        }
    },
    {
        name: 'High end',
        picks: {
            cpu: '9800x3d',
            cooler: 'pa120se',
            board: 'b850-gaming',
            ram: 'vengeance32',
            gpu: '9070xt',
            ssd: 'sn7100',
            psu: 'a850gl',
            case: 'h5'
        }
    },
    {
        name: 'Extreme',
        picks: {
            cpu: '9950x3d',
            cooler: 'lf360',
            board: 'b850-gaming',
            ram: 'fury64',
            gpu: '5090',
            ssd: 'sn7100',
            psu: 'focus1000',
            case: 'northxl'
        }
    }
];
