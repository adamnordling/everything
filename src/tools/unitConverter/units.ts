/** `size` is how many base units one of these is. Temperature is not a ratio and is handled apart. */
export interface Unit {
    id: string;
    name: string;
    size: number;
}

export interface Category {
    id: string;
    name: string;
    units: Unit[];
    from: string;
    to: string;
}

const u = (id: string, name: string, size: number): Unit => ({ id, name, size });

export const CATEGORIES: Category[] = [
    {
        id: 'length',
        name: 'Length',
        from: 'km',
        to: 'mi',
        units: [
            u('mm', 'Millimetres', 0.001),
            u('cm', 'Centimetres', 0.01),
            u('m', 'Metres', 1),
            u('km', 'Kilometres', 1000),
            u('mil', 'Swedish mil', 10000),
            u('in', 'Inches', 0.0254),
            u('ft', 'Feet', 0.3048),
            u('yd', 'Yards', 0.9144),
            u('mi', 'Miles', 1609.344),
            u('nmi', 'Nautical miles', 1852)
        ]
    },
    {
        id: 'weight',
        name: 'Weight',
        from: 'kg',
        to: 'lb',
        units: [
            u('mg', 'Milligrams', 0.000001),
            u('g', 'Grams', 0.001),
            u('hg', 'Hectograms', 0.1),
            u('kg', 'Kilograms', 1),
            u('t', 'Tonnes', 1000),
            u('oz', 'Ounces', 0.028349523125),
            u('lb', 'Pounds', 0.45359237),
            u('st', 'Stones', 6.35029318)
        ]
    },
    {
        id: 'temperature',
        name: 'Temperature',
        from: 'c',
        to: 'f',
        units: [u('c', '°C Celsius', 1), u('f', '°F Fahrenheit', 1), u('k', 'K Kelvin', 1)]
    },
    {
        id: 'volume',
        name: 'Volume',
        from: 'dl',
        to: 'cup',
        units: [
            u('ml', 'Millilitres', 0.001),
            u('cl', 'Centilitres', 0.01),
            u('dl', 'Decilitres', 0.1),
            u('l', 'Litres', 1),
            u('m3', 'Cubic metres', 1000),
            u('krm', 'Krm (pinch, 1 ml)', 0.001),
            u('tsk', 'Tsk (teaspoon, 5 ml)', 0.005),
            u('msk', 'Msk (tablespoon, 15 ml)', 0.015),
            u('floz', 'US fluid ounces', 0.0295735295625),
            u('cup', 'US cups', 0.2365882365),
            u('pt', 'UK pints', 0.56826125),
            u('gal', 'US gallons', 3.785411784),
            u('ukgal', 'UK gallons', 4.54609)
        ]
    },
    {
        id: 'area',
        name: 'Area',
        from: 'm2',
        to: 'ft2',
        units: [
            u('cm2', 'Square centimetres', 0.0001),
            u('m2', 'Square metres', 1),
            u('ha', 'Hectares', 10000),
            u('km2', 'Square kilometres', 1000000),
            u('ft2', 'Square feet', 0.09290304),
            u('ac', 'Acres', 4046.8564224),
            u('mi2', 'Square miles', 2589988.110336)
        ]
    },
    {
        id: 'speed',
        name: 'Speed',
        from: 'kmh',
        to: 'mph',
        units: [
            u('ms', 'Metres per second', 1),
            u('kmh', 'Kilometres per hour', 1 / 3.6),
            u('mph', 'Miles per hour', 0.44704),
            u('kn', 'Knots', 1852 / 3600)
        ]
    },
    {
        id: 'data',
        name: 'Data',
        from: 'gb',
        to: 'gib',
        units: [
            u('bit', 'Bits', 0.125),
            u('mbit', 'Megabits', 125000),
            u('b', 'Bytes', 1),
            u('kb', 'KB (1000)', 1e3),
            u('mb', 'MB (1000²)', 1e6),
            u('gb', 'GB (1000³)', 1e9),
            u('tb', 'TB (1000⁴)', 1e12),
            u('kib', 'KiB (1024)', 1024),
            u('mib', 'MiB (1024²)', 1024 ** 2),
            u('gib', 'GiB (1024³)', 1024 ** 3),
            u('tib', 'TiB (1024⁴)', 1024 ** 4)
        ]
    },
    {
        id: 'time',
        name: 'Time',
        from: 'h',
        to: 'min',
        units: [
            u('ms', 'Milliseconds', 0.001),
            u('s', 'Seconds', 1),
            u('min', 'Minutes', 60),
            u('h', 'Hours', 3600),
            u('d', 'Days', 86400),
            u('w', 'Weeks', 604800),
            u('y', 'Years (365.25 days)', 31557600)
        ]
    }
];

const toCelsius: Record<string, (v: number) => number> = {
    c: v => v,
    f: v => ((v - 32) * 5) / 9,
    k: v => v - 273.15
};
const fromCelsius: Record<string, (v: number) => number> = {
    c: v => v,
    f: v => (v * 9) / 5 + 32,
    k: v => v + 273.15
};

export function convert(category: Category, value: number, from: Unit, to: Unit): number {
    if (category.id === 'temperature') {
        return (fromCelsius[to.id] as (v: number) => number)((toCelsius[from.id] as (v: number) => number)(value));
    }
    return (value * from.size) / to.size;
}

/** Reads "1 234,5" as well as "1234.5"; NaN for anything that is not a number. */
export function parseNumber(text: string): number {
    const clean = text.replace(/\s/g, '').replace(',', '.');
    return clean === '' ? Number.NaN : Number(clean);
}

/** Ten significant digits hides floating-point noise such as 0.30000000000000004. */
export function format(value: number): string {
    return Number.isFinite(value) ? String(Number(value.toPrecision(10))) : '–';
}
