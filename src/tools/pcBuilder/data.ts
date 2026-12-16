/**
 * Parts and prices, read from komponentkoll.se on the CHECKED date: the lowest store price on each product page.
 * A null price means no current one could be confirmed.
 */
export const CHECKED = '2026-12-16';

export type Slot = 'cpu' | 'cooler' | 'board' | 'ram' | 'gpu' | 'ssd' | 'psu' | 'case';
export type Socket = 'AM5' | 'LGA1851';
export type Size = 'ATX' | 'mATX';

interface Base {
    id: string;
    name: string;
    price: number | null;
    /** The product's page; without it the link searches for the name. */
    url?: string;
    note: string;
}

export interface Parts {
    /** `watts` is the most the chip draws under load, which is above its TDP on AMD. */
    cpu: Base & { socket: Socket; watts: number; graphics: boolean; cooler: boolean };
    cooler: Base & { height: number; sockets: Socket[] };
    board: Base & { socket: Socket; size: Size; wifi: boolean; chipset: string };
    ram: Base & { gb: number };
    gpu: Base & { watts: number; length: number; vram: number };
    ssd: Base;
    psu: Base & { watts: number };
    case: Base & { sizes: Size[]; maxGpu: number; maxCooler: number };
}

const page = (slug: string): string => `https://komponentkoll.se/produkt/${slug}`;

export const PARTS: { [S in Slot]: Parts[S][] } = {
    cpu: [
        {
            id: '7500f',
            name: 'AMD Ryzen 5 7500F (tray)',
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
            name: 'AMD Ryzen 5 7600X (tray)',
            price: 1899,
            url: page('1350218-amd-ryzen-5-7600x'),
            socket: 'AM5',
            watts: 142,
            graphics: true,
            cooler: false,
            note: 'A little faster than the 7500F, with simple built-in graphics.'
        },
        {
            id: '225',
            name: 'Intel Core Ultra 5 225',
            price: 2176,
            url: page('1428442-intel-core-ultra-5-225-3-3-ghz-42mb'),
            socket: 'LGA1851',
            watts: 121,
            graphics: true,
            cooler: true,
            note: 'Comes with a cooler. Suits everyday work more than gaming.'
        },
        {
            id: '7800x3d',
            name: 'AMD Ryzen 7 7800X3D',
            price: 3367,
            url: page('1373601-amd-ryxen-7-7800x3d'),
            socket: 'AM5',
            watts: 162,
            graphics: true,
            cooler: false,
            note: 'Very strong for games, thanks to its large cache.'
        },
        {
            id: '9800x3d',
            name: 'AMD Ryzen 7 9800X3D',
            price: 4099,
            url: page('1404445-amd-ryzen-7-9800x3d'),
            socket: 'AM5',
            watts: 162,
            graphics: true,
            cooler: false,
            note: 'The fastest gaming processor in this list.'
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
            note: 'Two towers and two fans. Enough for every processor here.'
        },
        {
            id: 'ak400g2',
            name: 'DeepCool AK400 G2 (white)',
            price: 446,
            url: page('1467759-deepcool-ak400-g2-wh'),
            height: 156,
            sockets: ['AM5', 'LGA1851'],
            note: 'One tower. Simpler to fit around the memory.'
        }
    ],
    board: [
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
            note: 'For the Intel processor. Four M.2 slots.'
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
            note: 'Faster, but check the 9060 XT: it has twice the memory for a little more.'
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
        }
    ],
    ssd: [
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
            price: null,
            watts: 750,
            note: 'No current price confirmed. Type the one you find.'
        },
        {
            id: 'a850gl',
            name: 'MSI MAG A850GL (850 W, Gold)',
            price: null,
            watts: 850,
            note: 'No current price confirmed. Type the one you find.'
        }
    ],
    case: [
        {
            id: 'h5',
            name: 'NZXT H5 Flow RGB (white)',
            price: 899,
            url: page('1401436-nzxt-h5-flow-2024-rgb-vit'),
            sizes: ['ATX', 'mATX'],
            maxGpu: 410,
            maxCooler: 170,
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
            note: 'Closed, sound-damped front.'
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
    }
];
