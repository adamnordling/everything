// Sweden's places: names from Arbetsförmedlingen's taxonomy, positions and population order from Wikidata (both CC0).

const COUNTIES = [
    'Blekinge',
    'Dalarna',
    'Gävleborg',
    'Halland',
    'Jämtland',
    'Jönköpings län',
    'Kalmar län',
    'Kronoberg',
    'Norrbotten',
    'Skåne',
    'Stockholms län',
    'Södermanland',
    'Uppsala län',
    'Värmland',
    'Västerbotten',
    'Västernorrland',
    'Västmanland',
    'Västra Götaland',
    'Örebro län',
    'Östergötland'
];

/** "name,latitude,longitude,county" per municipality, the most populous first. */
const DATA =
    'Stockholm,59.33,18.05,10;Göteborg,57.70,11.93,17;Malmö,55.56,13.02,9;Uppsala,59.87,17.63,12;Linköping,58.40,15.62,19;' +
    'Västerås,59.62,16.53,16;Örebro,59.27,15.21,18;Helsingborg,56.05,12.72,9;Jönköping,57.78,14.20,5;Norrköping,58.59,16.19,19;' +
    'Umeå,63.83,20.25,14;Lund,55.70,13.20,9;Huddinge,59.23,17.98,10;Borås,57.72,12.93,17;Nacka,59.32,18.17,10;' +
    'Eskilstuna,59.37,16.51,11;Halmstad,56.67,12.85,3;Gävle,60.67,17.17,2;Södertälje,59.10,17.52,10;Haninge,59.17,18.13,10;' +
    'Karlstad,59.38,13.53,13;Växjö,56.88,14.80,7;Sundsvall,62.40,17.32,15;Botkyrka,59.20,17.83,10;Järfälla,59.43,17.83,10;' +
    'Solna,59.37,18.02,10;Kungsbacka,57.48,12.07,3;Kristianstad,56.03,14.15,9;Luleå,65.58,22.15,8;Täby,59.44,18.07,10;' +
    'Sollentuna,59.45,17.92,10;Skellefteå,64.75,20.95,14;Kalmar,56.67,16.37,6;Mölndal,57.65,12.02,17;Varberg,57.10,12.25,3;' +
    'Norrtälje,59.77,18.70,10;Karlskrona,56.18,15.65,0;Östersund,63.18,14.67,4;Gotland,57.62,18.28,-1;Falun,60.60,15.63,1;' +
    'Trollhättan,58.28,12.28,17;Skövde,58.38,13.85,17;Nyköping,58.75,17.01,11;Sundbyberg,59.36,17.97,10;Uddevalla,58.35,11.92,17;' +
    'Örnsköldsvik,63.28,18.73,15;Sigtuna,59.63,17.88,10;Hässleholm,56.17,13.77,9;Borlänge,60.48,15.44,1;Upplands Väsby,59.52,17.90,10;' +
    'Kungälv,57.87,11.97,17;Österåker,59.50,18.45,10;Tyresö,59.23,18.22,10;Enköping,59.64,17.08,12;Lidingö,59.36,18.15,10;' +
    'Landskrona,55.87,12.85,9;Trelleborg,55.37,13.17,9;Falkenberg,56.92,12.50,3;Värmdö,59.32,18.57,10;Ängelholm,56.25,12.85,9;' +
    'Lerum,57.77,12.30,17;Alingsås,57.93,12.53,17;Motala,58.54,15.04,19;Piteå,65.33,21.50,8;Partille,57.73,12.10,17;' +
    'Lidköping,58.50,13.18,17;Vänersborg,58.38,12.32,17;Härryda,57.67,12.12,17;Strängnäs,59.38,17.04,11;Vellinge,55.47,13.02,9;' +
    'Sandviken,60.62,16.78,2;Hudiksvall,61.73,17.12,2;Västervik,57.75,16.63,6;Vallentuna,59.58,18.20,10;Eslöv,55.83,13.30,9;' +
    'Mark,57.52,12.68,17;Värnamo,57.18,14.03,5;Katrineholm,59.00,16.21,11;Upplands-Bro,59.53,17.67,10;Falköping,58.17,13.55,17;' +
    'Danderyd,59.40,18.08,10;Kävlinge,55.80,13.12,9;Ale,57.92,12.09,17;Ystad,55.42,13.83,9;Karlshamn,56.17,14.85,0;' +
    'Nässjö,57.65,14.68,5;Nynäshamn,58.93,17.88,10;Karlskoga,59.33,14.53,18;Ekerö,59.35,17.68,10;Boden,65.83,21.72,8;' +
    'Mjölby,58.33,15.13,19;Ronneby,56.20,15.28,0;Gislaved,57.30,13.53,5;Höganäs,56.20,12.57,9;Ljungby,56.83,13.93,7;' +
    'Stenungsund,58.08,11.82,17;Staffanstorp,55.63,13.20,9;Vetlanda,57.43,15.07,5;Ludvika,60.13,15.18,1;Oskarshamn,57.27,16.45,6;' +
    'Laholm,56.52,13.03,3;Bollnäs,61.35,16.40,2;Köping,59.51,16.00,16;Arvika,59.65,12.58,13;Ulricehamn,57.79,13.41,17;' +
    'Lomma,55.67,13.08,9;Mariestad,58.70,13.82,17;Härnösand,62.63,17.93,15;Söderhamn,61.30,17.08,2;Svedala,55.50,13.23,9;' +
    'Kristinehamn,59.30,14.12,13;Håbo,59.57,17.53,12;Lindesberg,59.58,15.25,18;Kumla,59.12,15.13,18;Sala,59.92,16.61,16;' +
    'Kiruna,67.85,20.22,8;Avesta,60.15,16.17,1;Östhammar,60.26,18.37,12;Knivsta,59.72,17.80,12;Finspång,58.71,15.79,19;' +
    'Tierp,60.34,17.51,12;Burlöv,55.63,13.07,9;Mora,61.02,14.53,1;Nybro,56.73,15.90,6;Alvesta,56.90,14.55,7;' +
    'Sjöbo,55.63,13.70,9;Skara,58.38,13.43,17;Simrishamn,55.55,14.35,9;Tranås,58.03,14.97,5;Ljusdal,61.83,16.08,2;' +
    'Sollefteå,63.17,17.27,15;Höör,55.93,13.55,9;Klippan,56.13,13.13,9;Eksjö,57.67,14.97,5;Älmhult,56.55,14.13,7;' +
    'Sölvesborg,56.05,14.58,0;Timrå,62.50,17.33,15;Salem,59.23,17.68,10;Kramfors,62.93,17.78,15;Skurup,55.48,13.50,9;' +
    'Gällivare,67.13,20.65,8;Hammarö,59.33,13.43,13;Hallstahammar,59.62,16.25,16;Åstorp,56.13,12.95,9;Mörbylånga,56.52,16.38,6;' +
    'Leksand,60.73,15.00,1;Båstad,56.42,12.87,9;Bjuv,56.08,12.92,9;Vara,58.27,12.95,17;Hallsberg,59.07,15.12,18;' +
    'Tjörn,58.00,11.55,17;Krokom,63.32,14.50,4;Hörby,55.85,13.65,9;Orust,58.23,11.68,17;Kalix,65.85,23.17,8;' +
    'Vimmerby,57.67,15.85,6;Hedemora,60.28,15.98,1;Vaggeryd,57.50,14.12,5;Flen,59.06,16.59,11;Trosa,58.89,17.55,11;' +
    'Söderköping,58.48,16.32,19;Säffle,59.13,12.93,13;Svalöv,55.92,13.12,9;Lilla Edet,58.13,12.13,17;Heby,59.93,16.88,12;' +
    'Arboga,59.40,15.83,16;Lysekil,58.27,11.44,17;Tomelilla,55.55,13.95,9;Östra Göinge,56.25,14.07,9;Strömstad,58.93,11.17,17;' +
    'Habo,57.92,14.07,5;Hultsfred,57.48,15.83,6;Sunne,59.83,13.13,13;Götene,58.53,13.48,17;Mönsterås,57.03,16.45,6;' +
    'Öckerö,57.71,11.65,17;Fagersta,60.00,15.82,16;Osby,56.37,13.98,9;Tidaholm,58.18,13.95,17;Olofström,56.27,14.53,0;' +
    'Åre,63.35,13.47,4;Tanum,58.72,11.32,17;Vårgårda,58.03,12.80,17;Bromölla,56.05,14.47,9;Nykvarn,59.18,17.40,10;' +
    'Lycksele,64.60,18.67,14;Kil,59.50,13.32,13;Oxelösund,58.67,17.12,11;Tingsryd,56.53,14.98,7;Tranemo,57.48,13.35,17;' +
    'Vaxholm,59.40,18.28,10;Åmål,59.05,12.70,17;Sävsjö,57.40,14.67,5;Åtvidaberg,58.20,16.00,19;Forshaga,59.53,13.47,13;' +
    'Askersund,58.88,14.90,18;Hagfors,60.03,13.65,13;Gnesta,59.05,17.31,11;Tibro,58.42,14.17,17;Torsby,60.13,13.00,13;' +
    'Säter,60.35,15.75,1;Ovanåker,61.38,15.82,2;Rättvik,60.88,15.13,1;Strömsund,63.85,15.58,4;Smedjebacken,60.13,15.42,1;' +
    'Borgholm,56.88,16.66,6;Nora,59.52,15.03,18;Svenljunga,57.50,13.12,17;Gagnef,60.55,15.13,1;Munkedal,58.48,11.68,17;' +
    'Örkelljunga,56.28,13.28,9;Malung-Sälen,60.68,13.73,1;Härjedalen,62.03,14.35,4;Hylte,57.00,13.25,3;Kinda,57.99,15.63,19;' +
    'Markaryd,56.47,13.60,7;Bollebygd,57.67,12.57,17;Årjäng,59.38,12.13,13;Surahammar,59.72,16.22,16;Filipstad,59.72,14.17,13;' +
    'Älvkarleby,60.62,17.42,12;Herrljunga,58.08,13.03,17;Hjo,58.30,14.28,17;Nordanstig,61.98,17.07,2;Vännäs,63.92,19.75,14;' +
    'Degerfors,59.23,14.43,18;Töreboda,58.72,14.13,17;Hofors,60.55,16.28,2;Mellerud,58.70,12.47,17;Sotenäs,58.37,11.25,17;' +
    'Gnosjö,57.37,13.73,5;Haparanda,65.83,24.13,8;Ånge,62.52,15.62,15;Bengtsfors,59.03,12.22,17;Grums,59.35,13.11,13;' +
    'Uppvidinge,57.17,15.33,7;Emmaboda,56.62,15.55,6;Lekeberg,59.17,14.87,18;Vingåker,59.03,15.87,11;Kungsör,59.42,16.08,16;' +
    'Eda,59.88,12.28,13;Lessebo,56.75,15.27,7;Älvsbyn,65.68,21.02,8;Mullsjö,57.92,13.88,5;Vadstena,58.45,14.89,19;' +
    'Valdemarsvik,58.21,16.60,19;Perstorp,56.13,13.38,9;Berg,62.77,14.45,4;Karlsborg,58.53,14.52,17;Nordmaling,63.57,19.50,14;' +
    'Orsa,61.12,14.62,1;Torsås,56.40,16.00,6;Aneby,57.83,14.80,5;Älvdalen,61.23,14.03,1;Vansbro,60.52,14.22,1;' +
    'Robertsfors,64.20,20.85,14;Hällefors,59.77,14.52,18;Färgelanda,58.57,11.98,17;Vilhelmina,64.62,16.65,14;Arvidsjaur,65.58,19.12,8;' +
    'Bräcke,62.75,15.42,4;Ockelbo,60.88,16.72,2;Pajala,67.18,23.37,8;Grästorp,58.33,12.67,17;Storuman,65.10,17.10,14;' +
    'Essunga,58.18,12.72,17;Boxholm,58.20,15.05,19;Vindeln,64.20,19.72,14;Laxå,58.99,14.62,18;Norberg,60.08,15.95,16;' +
    'Ödeshög,58.23,14.65,19;Ragunda,63.10,16.35,4;Högsby,57.17,16.03,6;Gullspång,58.98,14.12,17;Jokkmokk,66.62,19.83,8;' +
    'Dals-Ed,58.92,11.92,17;Ljusnarsberg,59.87,14.98,18;Skinnskatteberg,59.83,15.68,16;Övertorneå,66.38,23.67,8;Norsjö,64.92,19.48,14;' +
    'Storfors,59.53,14.27,13;Munkfors,59.83,13.53,13;Ydre,57.83,15.27,19;Överkalix,66.35,22.88,8;Åsele,64.15,17.35,14;' +
    'Arjeplog,66.03,17.95,8;Sorsele,65.53,17.53,14;Bjurholm,63.92,19.22,14;Dorotea,64.27,16.42,14;Malå,65.19,18.74,14;';

const TOWNS = DATA.split(';')
    .filter(Boolean)
    .map(row => {
        const [name = '', lat, lon, county] = row.split(',');
        return { name, lat: Number(lat) || null, lon: Number(lon) || null, county: COUNTIES[Number(county)] };
    });

export const PLACES: string[] = [...TOWNS.map(t => t.name), ...COUNTIES];

/** Towns closest to the chosen ones; a chosen county offers its largest towns. */
export function nearby(picked: string[], count = 8): string[] {
    const chosen = TOWNS.filter(t => picked.includes(t.name));
    const others = TOWNS.filter(t => !picked.includes(t.name));
    const inCounties = others.filter(t => t.county && picked.includes(t.county));
    // A degree of longitude is about half as long as one of latitude this far north
    const distance = (town: (typeof TOWNS)[number]): number =>
        Math.min(
            ...chosen.map(c =>
                town.lat === null || c.lat === null
                    ? Infinity
                    : Math.hypot(town.lat - c.lat, ((town.lon ?? 0) - (c.lon ?? 0)) * 0.52)
            )
        );
    const close = chosen.length ? [...others].sort((a, b) => distance(a) - distance(b)) : [];
    return [...new Set([...close.slice(0, count), ...inCounties].map(t => t.name))].slice(0, count);
}
