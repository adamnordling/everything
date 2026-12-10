// =============================================================================
// SWEDISH CALENDAR, VERIFIED NAME DAYS (2022-2027) & KEYBOARD/WHEEL ENGINE
// =============================================================================

import { internationalDays } from './internationalDays';
import { COMPACT_LAYOUT } from '../../../core/dom';

export interface SwedishDayIntel {
    isRedDay: boolean;
    isKlamdag: boolean;
    isFlagDay: boolean;
    holidayName: string | null;
    namedays: string | null;
}

// -----------------------------------------------------------------------------
// 1. OFFICIAL SVENSKA AKADEMIENS NAMNSDAGAR (2022–2026 BASELINE)
//    Note: Jan 1, Feb 2, Feb 29, Jun 24, Nov 1, Dec 25 & Dec 28 have NO personal
//    name day in the Swedish almanac and intentionally return null.
// -----------------------------------------------------------------------------
const SWEDISH_NAMNSDAGAR: Record<string, string | undefined> = {
    '01-02': 'Svea',
    '01-03': 'Alfred, Alfrida',
    '01-04': 'Rut',
    '01-05': 'Hanna, Hannele',
    '01-06': 'Kasper, Melker, Baltsar',
    '01-07': 'August, Augusta',
    '01-08': 'Erland',
    '01-09': 'Gunnar, Gunder',
    '01-10': 'Sigurd, Sigbritt',
    '01-11': 'Jan, Jannike',
    '01-12': 'Frideborg, Fridolf',
    '01-13': 'Knut',
    '01-14': 'Felix, Felicia',
    '01-15': 'Laura, Lorentz',
    '01-16': 'Hjalmar, Helmer',
    '01-17': 'Anton, Tony',
    '01-18': 'Hilda, Hildur',
    '01-19': 'Henrik, Henry',
    '01-20': 'Fabian, Sebastian',
    '01-21': 'Agnes, Agneta',
    '01-22': 'Vincent, Viktor',
    '01-23': 'Frej, Freja',
    '01-24': 'Erika',
    '01-25': 'Paul, Pål',
    '01-26': 'Bodil, Boel',
    '01-27': 'Göte, Göta',
    '01-28': 'Karl, Karla',
    '01-29': 'Diana',
    '01-30': 'Gunilla, Gunhild',
    '01-31': 'Ivar, Joar',

    '02-01': 'Max, Maximilian',
    '02-03': 'Disa, Hjördis',
    '02-04': 'Ansgar, Anselm',
    '02-05': 'Agata, Agda',
    '02-06': 'Dorotea, Doris',
    '02-07': 'Rikard, Dick',
    '02-08': 'Berta, Bert',
    '02-09': 'Fanny, Franciska',
    '02-10': 'Iris',
    '02-11': 'Yngve, Inge',
    '02-12': 'Evelina, Evy',
    '02-13': 'Agne, Ove',
    '02-14': 'Valentin',
    '02-15': 'Sigfrid',
    '02-16': 'Julia, Julius',
    '02-17': 'Alexandra, Sandra',
    '02-18': 'Frida, Fritiof',
    '02-19': 'Gabriella, Ella',
    '02-20': 'Vivianne',
    '02-21': 'Hilding',
    '02-22': 'Pia',
    '02-23': 'Torsten, Torun',
    '02-24': 'Mattias, Mats',
    '02-25': 'Sigvard, Sivert',
    '02-26': 'Torgny, Torkel',
    '02-27': 'Lage',
    '02-28': 'Maria, Maja',

    '03-01': 'Albin, Elvira',
    '03-02': 'Ernst, Erna',
    '03-03': 'Gunborg, Gunvor',
    '03-04': 'Adrian, Adriana',
    '03-05': 'Tora, Tove',
    '03-06': 'Ebba, Ebbe',
    '03-07': 'Camilla',
    '03-08': 'Siv, Saga',
    '03-09': 'Torbjörn, Torleif',
    '03-10': 'Edla, Ada',
    '03-11': 'Edvin, Egon',
    '03-12': 'Viktoria, Regina',
    '03-13': 'Greger',
    '03-14': 'Matilda, Maud',
    '03-15': 'Kristoffer, Christel',
    '03-16': 'Herbert, Gilbert',
    '03-17': 'Gertrud',
    '03-18': 'Edvard, Edmund',
    '03-19': 'Josef, Josefina',
    '03-20': 'Joakim, Kim',
    '03-21': 'Bengt',
    '03-22': 'Kennet, Kent',
    '03-23': 'Gerda, Gerd',
    '03-24': 'Gabriel, Rafael',
    '03-25': 'Mary, Marion',
    '03-26': 'Emanuel',
    '03-27': 'Rudolf, Ralf',
    '03-28': 'Malkolm, Morgan',
    '03-29': 'Jonas, Jens',
    '03-30': 'Holger, Holmfrid',
    '03-31': 'Ester, Noa',

    '04-01': 'Harald, Hervor',
    '04-02': 'Gudmund, Ingemund',
    '04-03': 'Ferdinand, Nanna',
    '04-04': 'Marianne, Marlene',
    '04-05': 'Irene, Irja',
    '04-06': 'Vilhelm, William',
    '04-07': 'Irma, Irmelin',
    '04-08': 'Nadja, Tanja',
    '04-09': 'Otto, Ottilia',
    '04-10': 'Ingvar, Ingvor',
    '04-11': 'Ulf, Ylva',
    '04-12': 'Liv',
    '04-13': 'Artur, Douglas',
    '04-14': 'Tiburtius',
    '04-15': 'Olivia, Oliver',
    '04-16': 'Patrik, Patricia',
    '04-17': 'Elias, Elis',
    '04-18': 'Valdemar, Volmar',
    '04-19': 'Olaus, Ola',
    '04-20': 'Amalia, Amelie',
    '04-21': 'Anneli, Annika',
    '04-22': 'Allan, Glenn',
    '04-23': 'Georg, Göran',
    '04-24': 'Vega',
    '04-25': 'Markus',
    '04-26': 'Teresia, Terese',
    '04-27': 'Engelbrekt',
    '04-28': 'Ture, Tyra',
    '04-29': 'Tyko',
    '04-30': 'Mariana',

    '05-01': 'Valborg',
    '05-02': 'Filip, Filippa',
    '05-03': 'John, Jane',
    '05-04': 'Monika, Mona',
    '05-05': 'Gotthard, Erhard',
    '05-06': 'Marit, Rita',
    '05-07': 'Carina, Carita',
    '05-08': 'Åke',
    '05-09': 'Reidar, Reidun',
    '05-10': 'Esbjörn, Styrbjörn',
    '05-11': 'Märta, Märit',
    '05-12': 'Charlotta, Lotta',
    '05-13': 'Linnea, Linn',
    '05-14': 'Halvard, Halvar',
    '05-15': 'Sofia, Sonja',
    '05-16': 'Ronald, Ronny',
    '05-17': 'Rebecka, Ruben',
    '05-18': 'Erik',
    '05-19': 'Maj, Majken',
    '05-20': 'Karolina, Carola',
    '05-21': 'Konstantin, Conny',
    '05-22': 'Hemming, Henning',
    '05-23': 'Desideria, Desirée',
    '05-24': 'Ivan, Vanja',
    '05-25': 'Urban',
    '05-26': 'Vilhelmina, Helmy',
    '05-27': 'Beda, Blenda',
    '05-28': 'Ingeborg, Gittan',
    '05-29': 'Jeanette, Jenny',
    '05-30': 'Vera, Veronika',
    '05-31': 'Petronella, Pernilla',

    '06-01': 'Gun, Gunnel',
    '06-02': 'Rutger, Roger',
    '06-03': 'Ingemar, Gudmar',
    '06-04': 'Solbritt, Solveig',
    '06-05': 'Bo',
    '06-06': 'Gustav, Gösta',
    '06-07': 'Robert, Robin',
    '06-08': 'Evert, Eilert',
    '06-09': 'Börje, Birger',
    '06-10': 'Svante, Boris',
    '06-11': 'Bertil, Berthold',
    '06-12': 'Eskil',
    '06-13': 'Aina, Aino',
    '06-14': 'Håkan, Hakon',
    '06-15': 'Margit, Margot',
    '06-16': 'Axel, Axelina',
    '06-17': 'Torborg, Torvald',
    '06-18': 'Björn, Bjarne',
    '06-19': 'Germund, Görel',
    '06-20': 'Linda',
    '06-21': 'Alf, Alvar',
    '06-22': 'Paulina, Paula',
    '06-23': 'Adolf, Alice',
    '06-25': 'David, Salomon',
    '06-26': 'Rakel, Lea',
    '06-27': 'Selma, Fingal',
    '06-28': 'Leo',
    '06-29': 'Peter, Petra',
    '06-30': 'Elof, Leif',

    '07-01': 'Aron, Mirjam',
    '07-02': 'Rosa, Rosita',
    '07-03': 'Aurora',
    '07-04': 'Ulrika, Ulla',
    '07-05': 'Laila, Ritva',
    '07-06': 'Esaias, Jessika',
    '07-07': 'Klas',
    '07-08': 'Kjell',
    '07-09': 'Jörgen, Örjan',
    '07-10': 'André, Andrea',
    '07-11': 'Eleonora, Ellinor',
    '07-12': 'Herman, Hermine',
    '07-13': 'Joel, Judit',
    '07-14': 'Folke',
    '07-15': 'Ragnhild, Ragnvald',
    '07-16': 'Reinhold, Reine',
    '07-17': 'Bruno',
    '07-18': 'Fredrik, Fritz',
    '07-19': 'Sara',
    '07-20': 'Margareta, Greta',
    '07-21': 'Johanna',
    '07-22': 'Magdalena, Madeleine',
    '07-23': 'Emma, Emmy',
    '07-24': 'Kristina, Kerstin',
    '07-25': 'Jakob',
    '07-26': 'Jesper, Jasmine',
    '07-27': 'Marta',
    '07-28': 'Botvid, Seved',
    '07-29': 'Olof, Olle',
    '07-30': 'Algot',
    '07-31': 'Helena, Elin',

    '08-01': 'Per',
    '08-02': 'Karin, Kajsa',
    '08-03': 'Tage',
    '08-04': 'Arne, Arnold',
    '08-05': 'Ulrik, Alrik',
    '08-06': 'Alfons, Inez',
    '08-07': 'Dennis, Denise',
    '08-08': 'Silvia, Sylvia',
    '08-09': 'Roland',
    '08-10': 'Lars',
    '08-11': 'Susanna',
    '08-12': 'Klara',
    '08-13': 'Kaj',
    '08-14': 'Uno',
    '08-15': 'Stella, Estelle',
    '08-16': 'Brynolf',
    '08-17': 'Verner, Valter',
    '08-18': 'Ellen, Lena',
    '08-19': 'Magnus, Måns',
    '08-20': 'Bernhard, Bernt',
    '08-21': 'Jon, Jonna',
    '08-22': 'Henrietta, Henrika',
    '08-23': 'Signe, Signhild',
    '08-24': 'Bartolomeus',
    '08-25': 'Lovisa, Louise',
    '08-26': 'Östen',
    '08-27': 'Rolf, Raoul',
    '08-28': 'Fatima, Leila',
    '08-29': 'Hans, Hampus',
    '08-30': 'Albert, Albertina',
    '08-31': 'Arvid, Vidar',

    '09-01': 'Sam, Samuel',
    '09-02': 'Justus, Justina',
    '09-03': 'Alfhild, Alva',
    '09-04': 'Gisela',
    '09-05': 'Adela, Heidi',
    '09-06': 'Lilian, Lilly',
    '09-07': 'Kevin, Roy',
    '09-08': 'Alma, Hulda',
    '09-09': 'Anita, Annette',
    '09-10': 'Tord, Turid',
    '09-11': 'Dagny, Helny',
    '09-12': 'Åsa, Åslög',
    '09-13': 'Sture',
    '09-14': 'Ida, Ronja',
    '09-15': 'Sigrid, Siri',
    '09-16': 'Dag, Daga',
    '09-17': 'Hildegard, Magnhild',
    '09-18': 'Orvar',
    '09-19': 'Fredrika',
    '09-20': 'Elise, Lisa',
    '09-21': 'Matteus',
    '09-22': 'Maurits, Moritz',
    '09-23': 'Tekla, Tea',
    '09-24': 'Gerhard, Gert',
    '09-25': 'Tryggve',
    '09-26': 'Enar, Einar',
    '09-27': 'Dagmar, Rigmor',
    '09-28': 'Lennart, Leonard',
    '09-29': 'Mikael, Mikaela',
    '09-30': 'Helge',

    '10-01': 'Ragnar, Ragna',
    '10-02': 'Ludvig, Love',
    '10-03': 'Evald, Osvald',
    '10-04': 'Frans, Frank',
    '10-05': 'Bror',
    '10-06': 'Jenny, Jennifer',
    '10-07': 'Birgitta, Britta',
    '10-08': 'Nils',
    '10-09': 'Ingrid, Inger',
    '10-10': 'Harry, Harriet',
    '10-11': 'Erling, Jarl',
    '10-12': 'Valfrid, Manfred',
    '10-13': 'Berit, Birgit',
    '10-14': 'Stellan',
    '10-15': 'Hedvig, Hillevi',
    '10-16': 'Finn',
    '10-17': 'Antonia, Toini',
    '10-18': 'Lukas',
    '10-19': 'Tore, Tor',
    '10-20': 'Sibylla',
    '10-21': 'Ursula, Yrsa',
    '10-22': 'Marika, Marita',
    '10-23': 'Severin, Sören',
    '10-24': 'Evert, Evald',
    '10-25': 'Inga, Ingalill',
    '10-26': 'Amanda, Rasmus',
    '10-27': 'Sabina',
    '10-28': 'Simon, Simone',
    '10-29': 'Viola',
    '10-30': 'Elsa, Isabella',
    '10-31': 'Edit, Edgar',

    '11-02': 'Tobias, Tim',
    '11-03': 'Hubert, Hugo',
    '11-04': 'Sverker',
    '11-05': 'Eugen, Eugenia',
    '11-06': 'Gustav Adolf',
    '11-07': 'Ingegerd, Ingela',
    '11-08': 'Vendela',
    '11-09': 'Teodor, Teodora',
    '11-10': 'Martin, Martina',
    '11-11': 'Mårten',
    '11-12': 'Konrad, Kurt',
    '11-13': 'Kristian, Krister',
    '11-14': 'Emil, Emilia',
    '11-15': 'Leopold',
    '11-16': 'Vibeke, Viveka',
    '11-17': 'Naemi, Naima',
    '11-18': 'Lillemor, Moa',
    '11-19': 'Elisabet, Lisbet',
    '11-20': 'Pontus, Marina',
    '11-21': 'Helga, Olga',
    '11-22': 'Cecilia, Sissela',
    '11-23': 'Klemens',
    '11-24': 'Gudrun, Rune',
    '11-25': 'Katarina, Katja',
    '11-26': 'Linus',
    '11-27': 'Astrid, Asta',
    '11-28': 'Malte',
    '11-29': 'Sune',
    '11-30': 'Andreas, Anders',

    '12-01': 'Oskar, Ossian',
    '12-02': 'Beata, Beatrice',
    '12-03': 'Lydia, Cornelia',
    '12-04': 'Barbara, Barbro',
    '12-05': 'Sven',
    '12-06': 'Nikolaus, Niklas',
    '12-07': 'Angela, Angelika',
    '12-08': 'Virginia',
    '12-09': 'Anna',
    '12-10': 'Malin, Malena',
    '12-11': 'Daniel, Daniela',
    '12-12': 'Alexander, Alexis',
    '12-13': 'Lucia',
    '12-14': 'Sten, Sixten',
    '12-15': 'Gottfrid',
    '12-16': 'Assar',
    '12-17': 'Stig',
    '12-18': 'Abraham',
    '12-19': 'Isak',
    '12-20': 'Israel, Moses',
    '12-21': 'Tomas',
    '12-22': 'Natanael, Jonatan',
    '12-23': 'Adam',
    '12-24': 'Eva',
    '12-26': 'Stefan, Staffan',
    '12-27': 'Johannes, Johan',
    '12-29': 'Natalia, Natalie',
    '12-30': 'Abel, Set',
    '12-31': 'Sylvester'
};

// Official 2027 Swedish Academy Additions
const SWEDISH_NAMNSDAGAR_2027_ADDITIONS: Record<string, string | undefined> = {
    '01-24': 'Erika, Eira',
    '06-05': 'Bo, Mio',
    '07-30': 'Algot, Vilgot',
    '10-20': 'Sibylla, Cassandra',
    '10-29': 'Viola, Flora',
    '12-19': 'Isak, Zackarias'
};

// -----------------------------------------------------------------------------
// 2. SWEDISH FLAG DAYS, TRADITIONS & CULTURAL DAYS (IN ENGLISH)
// -----------------------------------------------------------------------------
const SWEDISH_SPECIAL_DAYS: Record<string, { name: string; isFlagDay: boolean } | undefined> = {
    '01-01': { name: "New Year's Day", isFlagDay: true },
    '01-05': { name: 'Twelfth Night', isFlagDay: false },
    '01-06': { name: 'Epiphany', isFlagDay: false },
    '01-13': { name: "St. Knut's Day (End of Christmas)", isFlagDay: false },
    '01-27': { name: 'Holocaust Remembrance Day', isFlagDay: false },
    '01-28': { name: "King's Name Day", isFlagDay: true },

    '02-02': { name: 'Candlemas', isFlagDay: false },
    '02-06': { name: 'Sámi National Day', isFlagDay: true },
    '02-14': { name: "Valentine's Day", isFlagDay: false },
    '02-24': { name: 'Sweden Finns Day', isFlagDay: false },
    '02-29': { name: 'Leap Day', isFlagDay: false },

    '03-08': { name: "International Women's Day", isFlagDay: false },
    '03-12': { name: "Crown Princess's Name Day", isFlagDay: true },
    '03-14': { name: 'Pi Day', isFlagDay: false },
    '03-20': { name: 'Vernal Equinox', isFlagDay: false },
    '03-25': { name: 'Waffle Day', isFlagDay: false },

    '04-01': { name: "April Fools' Day", isFlagDay: false },
    '04-22': { name: 'Earth Day', isFlagDay: false },
    '04-30': { name: "Walpurgis Night · King's Birthday", isFlagDay: true },

    '05-01': { name: "International Workers' Day (May Day)", isFlagDay: true },
    '05-09': { name: 'Europe Day', isFlagDay: false },
    '05-29': { name: "Veterans' Day", isFlagDay: true },

    '06-06': { name: 'National Day of Sweden', isFlagDay: true },
    '06-21': { name: 'Summer Solstice', isFlagDay: false },
    '06-24': { name: "St. John's Day", isFlagDay: false },

    '07-14': { name: "Crown Princess's Birthday", isFlagDay: true },

    '08-08': { name: "Queen's Name Day", isFlagDay: true },

    '09-23': { name: 'Autumn Equinox', isFlagDay: false },

    '10-04': { name: 'Cinnamon Bun Day', isFlagDay: false },
    '10-24': { name: 'United Nations Day', isFlagDay: true },
    '10-31': { name: 'Halloween', isFlagDay: false },

    '11-01': { name: "All Saints' Day (Traditional Date)", isFlagDay: false },
    '11-06': { name: 'Gustavus Adolphus Day', isFlagDay: true },

    '12-10': { name: 'Nobel Day', isFlagDay: true },
    '12-13': { name: "St. Lucia's Day", isFlagDay: false },
    '12-21': { name: 'Winter Solstice', isFlagDay: false },
    '12-23': { name: "Queen's Birthday", isFlagDay: true },
    '12-24': { name: 'Christmas Eve', isFlagDay: false },
    '12-25': { name: 'Christmas Day', isFlagDay: true },
    '12-26': { name: 'Boxing Day', isFlagDay: false },
    '12-28': { name: "Holy Innocents' Day", isFlagDay: false },
    '12-31': { name: "New Year's Eve", isFlagDay: false }
};

// -----------------------------------------------------------------------------
// 3. ASTRONOMICAL EASTER & MOVABLE SWEDISH HOLIDAYS (IN ENGLISH)
// -----------------------------------------------------------------------------
function getEasterSunday(year: number): Date {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
}

function formatMonthDayKey(d: Date): string {
    return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatFullDateStr(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface DynamicHolidays {
    redDays: Map<string, string>;
    specialDays: Map<string, { name: string; isFlagDay: boolean }>;
}

function computeDynamicHolidaysForYear(year: number): DynamicHolidays {
    const redDays = new Map<string, string>();
    const specialDays = new Map<string, { name: string; isFlagDay: boolean }>();

    // Fixed Swedish Red Days & De-Facto Bank Holidays (Julafton/Nyårsafton)
    redDays.set('01-01', "New Year's Day");
    redDays.set('01-06', 'Epiphany');
    redDays.set('05-01', "International Workers' Day");
    redDays.set('06-06', 'National Day of Sweden');
    redDays.set('12-24', 'Christmas Eve');
    redDays.set('12-25', 'Christmas Day');
    redDays.set('12-26', 'Boxing Day');
    redDays.set('12-31', "New Year's Eve");

    const easter = getEasterSunday(year);
    const addDays = (base: Date, days: number): Date => new Date(base.getTime() + days * 86400000);

    const shroveTuesday = addDays(easter, -47);
    specialDays.set(formatMonthDayKey(shroveTuesday), { name: 'Shrove Tuesday (Semla Day)', isFlagDay: false });

    const maundyThursday = addDays(easter, -3);
    specialDays.set(formatMonthDayKey(maundyThursday), { name: 'Maundy Thursday', isFlagDay: false });

    const goodFriday = addDays(easter, -2);
    redDays.set(formatMonthDayKey(goodFriday), 'Good Friday');

    const easterEve = addDays(easter, -1);
    specialDays.set(formatMonthDayKey(easterEve), { name: 'Easter Eve', isFlagDay: false });

    redDays.set(formatMonthDayKey(easter), 'Easter Sunday');
    specialDays.set(formatMonthDayKey(easter), { name: 'Easter Sunday', isFlagDay: true });

    const easterMonday = addDays(easter, 1);
    redDays.set(formatMonthDayKey(easterMonday), 'Easter Monday');

    const ascensionDay = addDays(easter, 39);
    redDays.set(formatMonthDayKey(ascensionDay), 'Ascension Day');

    const pentecostEve = addDays(easter, 48);
    specialDays.set(formatMonthDayKey(pentecostEve), { name: 'Pentecost Eve', isFlagDay: false });

    const whitSunday = addDays(easter, 49);
    redDays.set(formatMonthDayKey(whitSunday), 'Whit Sunday (Pentecost)');
    specialDays.set(formatMonthDayKey(whitSunday), { name: 'Whit Sunday (Pentecost)', isFlagDay: true });

    // Mother's Day (Last Sunday in May)
    for (let day = 31; day >= 25; day--) {
        const testD = new Date(year, 4, day);
        if (testD.getDay() === 0) {
            specialDays.set(formatMonthDayKey(testD), { name: "Mother's Day", isFlagDay: false });
            break;
        }
    }

    // Father's Day (Second Sunday in November)
    let sundayCount = 0;
    for (let day = 1; day <= 14; day++) {
        const testD = new Date(year, 10, day);
        if (testD.getDay() === 0) {
            sundayCount++;
            if (sundayCount === 2) {
                specialDays.set(formatMonthDayKey(testD), { name: "Father's Day", isFlagDay: false });
                break;
            }
        }
    }

    // Midsummer (Saturday between June 20 and June 26)
    for (let day = 20; day <= 26; day++) {
        const testD = new Date(year, 5, day);
        if (testD.getDay() === 6) {
            redDays.set(formatMonthDayKey(testD), 'Midsummer Day');
            specialDays.set(formatMonthDayKey(testD), { name: 'Midsummer Day', isFlagDay: true });

            const eve = addDays(testD, -1);
            redDays.set(formatMonthDayKey(eve), 'Midsummer Eve');
            specialDays.set(formatMonthDayKey(eve), { name: 'Midsummer Eve', isFlagDay: false });
            break;
        }
    }

    // All Saints' Day (Saturday between October 31 and November 6)
    for (let day = 31; day <= 37; day++) {
        const testD = day === 31 ? new Date(year, 9, 31) : new Date(year, 10, day - 31);
        if (testD.getDay() === 6) {
            redDays.set(formatMonthDayKey(testD), "All Saints' Day");
            const eve = addDays(testD, -1);
            specialDays.set(formatMonthDayKey(eve), { name: "All Saints' Eve", isFlagDay: false });
            break;
        }
    }

    return { redDays, specialDays };
}

// -----------------------------------------------------------------------------
// 4. DAY INTELLIGENCE QUERY
// -----------------------------------------------------------------------------
const holidaysCache = new Map<number, DynamicHolidays>();

function getHolidaysForYear(year: number): DynamicHolidays {
    let data = holidaysCache.get(year);
    if (!data) {
        data = computeDynamicHolidaysForYear(year);
        holidaysCache.set(year, data);
    }
    return data;
}

export function isRedDayDate(d: Date): boolean {
    if (d.getDay() === 0) return true;
    const data = getHolidaysForYear(d.getFullYear());
    return data.redDays.has(formatMonthDayKey(d));
}

export function getDayInfo(d: Date): SwedishDayIntel {
    const y = d.getFullYear();
    const key = formatMonthDayKey(d);
    const data = getHolidaysForYear(y);

    const isSunday = d.getDay() === 0;
    const holidayFromMap = data.redDays.get(key) ?? null;
    const isRedDay = Boolean(holidayFromMap) || isSunday;

    // Bridge Day (Klämdag) Detection
    let isKlamdag = false;
    if (!isRedDay) {
        const dow = d.getDay();
        if (dow === 5 && isRedDayDate(new Date(d.getTime() - 86400000))) {
            isKlamdag = true;
        } else if (dow === 1 && isRedDayDate(new Date(d.getTime() + 86400000))) {
            isKlamdag = true;
        }
    }

    const specialEntry = data.specialDays.get(key) ?? SWEDISH_SPECIAL_DAYS[key];
    const isFlagDay = Boolean(specialEntry?.isFlagDay);
    const namedays =
        (y >= 2027 ? SWEDISH_NAMNSDAGAR_2027_ADDITIONS[key] : undefined) ?? SWEDISH_NAMNSDAGAR[key] ?? null;

    let headline: string | null = null;
    if (holidayFromMap !== null) {
        headline = isFlagDay ? `${holidayFromMap} 🇸🇪` : holidayFromMap;
    } else if (isKlamdag) {
        headline = 'Bridge Day';
    } else if (specialEntry !== undefined) {
        headline = isFlagDay ? `${specialEntry.name} 🇸🇪` : specialEntry.name;
    }

    // The Swedish day leads; days from elsewhere follow it
    const names = [headline, ...internationalDays(d)].filter(Boolean);

    return {
        isRedDay,
        isKlamdag,
        isFlagDay,
        holidayName: names.join(' · ') || null,
        namedays
    };
}

// -----------------------------------------------------------------------------
// 5. CALENDAR COMPONENT (WHEEL MONTH SCROLL + KEYBOARD ARROWS + TODAY RING)
// -----------------------------------------------------------------------------
export function initCalendar(onSelectDate: (dateStr: string, activeDeadlines: string[]) => void): () => void {
    const grid = document.getElementById('cal-days-grid');
    const calendarBox = document.querySelector<HTMLElement>('.calendar-agenda-item');
    const headerTitle = document.getElementById('cal-header-title');
    const prevBtn = document.getElementById('cal-prev');
    const nextBtn = document.getElementById('cal-next');
    const selectedLabel = document.getElementById('cal-selected-label');

    const months = [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December'
    ];
    const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const viewDate = new Date();
    viewDate.setDate(1);
    let selectedDate = new Date();
    selectedDate.setHours(0, 0, 0, 0);

    function loadDeadlineMap(): Record<string, string[] | undefined> {
        const deadlineMap: Record<string, string[] | undefined> = {};
        const saved = localStorage.getItem('everything:deadlines:v1');
        if (saved) {
            try {
                const list = JSON.parse(saved) as Array<{ title: string; dueDate: string }>;
                list.forEach(item => {
                    const currentList = deadlineMap[item.dueDate] ?? [];
                    currentList.push(item.title);
                    deadlineMap[item.dueDate] = currentList;
                });
            } catch {
                // Ignore parse errors
            }
        }
        return deadlineMap;
    }

    function loadRoutineMap(): Record<string, { done: number; total: number } | undefined> {
        const map: Record<string, { done: number; total: number } | undefined> = {};
        const saved = localStorage.getItem('everything:routines:v1');
        if (!saved) return map;
        try {
            const parsed: unknown = JSON.parse(saved);
            if (!Array.isArray(parsed) || parsed.length === 0) return map;
            const total = parsed.length;
            for (const item of parsed) {
                if (typeof item !== 'object' || item === null) continue;
                const hist = (item as { history?: Record<string, boolean> }).history;
                if (!hist || typeof hist !== 'object') continue;
                for (const [dateKey, isDone] of Object.entries(hist)) {
                    if (!isDone) continue;
                    const entry = map[dateKey] ?? { done: 0, total };
                    entry.done += 1;
                    map[dateKey] = entry;
                }
            }
        } catch {
            // Ignore parse errors
        }
        return map;
    }

    function notifySelection(deadlineMap?: Record<string, string[] | undefined>): void {
        const map = deadlineMap ?? loadDeadlineMap();
        const dateStr = formatFullDateStr(selectedDate);
        const dayDeadlines = map[dateStr] ?? [];

        if (selectedLabel) {
            selectedLabel.textContent = `${monthsShort[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`;
        }

        onSelectDate(dateStr, dayDeadlines);

        window.dispatchEvent(
            new CustomEvent('calendar-date-selected', {
                detail: {
                    year: selectedDate.getFullYear(),
                    month: selectedDate.getMonth() + 1,
                    day: selectedDate.getDate(),
                    dateStr
                }
            })
        );
    }

    function createDayCell(date: Date, className: string): HTMLDivElement {
        const cell = document.createElement('div');
        cell.id = `cal-day-${formatFullDateStr(date)}`;
        cell.className = className;
        cell.textContent = String(date.getDate());
        cell.setAttribute('role', 'option');
        cell.setAttribute('aria-selected', 'false');
        cell.setAttribute(
            'aria-label',
            date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        );
        return cell;
    }

    function selectAndRender(nextDate: Date, focusGrid = false): void {
        selectedDate = new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
        viewDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        const map = loadDeadlineMap();
        render(map);
        notifySelection(map);
        if (focusGrid && grid) {
            grid.focus({ preventScroll: true });
        }
    }

    function render(existingMap?: Record<string, string[] | undefined>): void {
        if (!grid || !headerTitle) return;
        grid.innerHTML = '';

        const y = viewDate.getFullYear();
        const m = viewDate.getMonth();
        headerTitle.textContent = `${months[m]} ${y}`;

        const deadlineMap = existingMap ?? loadDeadlineMap();
        const routineMap = loadRoutineMap();
        const today = new Date();
        const todayStr = formatFullDateStr(today);
        const selectedStr = formatFullDateStr(selectedDate);

        const firstDayIdx = (new Date(y, m, 1).getDay() + 6) % 7;
        const daysInCurrent = new Date(y, m + 1, 0).getDate();
        const daysInPrev = new Date(y, m, 0).getDate();

        // In-memory container: puts all 42 buttons into 1 pass instead of 42 screen touches
        const fragment = document.createDocumentFragment();

        // Leading previous-month cells (clickable!)
        for (let i = firstDayIdx; i > 0; i--) {
            const dayNum = daysInPrev - i + 1;
            const prevDate = new Date(y, m - 1, dayNum);
            const cell = createDayCell(prevDate, 'cal-cell outside-month');
            cell.addEventListener('click', (): void => {
                selectAndRender(prevDate, true);
            });
            fragment.appendChild(cell);
        }

        // Current month days
        for (let i = 1; i <= daysInCurrent; i++) {
            const thisDate = new Date(y, m, i);
            const dateStr = formatFullDateStr(thisDate);
            const intel = getDayInfo(thisDate);
            const dayDeadlines = deadlineMap[dateStr] ?? [];

            const cell = createDayCell(thisDate, 'cal-cell');
            if (intel.holidayName) cell.title = intel.holidayName;

            if (intel.isRedDay) {
                cell.classList.add('red-day');
            } else if (intel.isKlamdag) {
                cell.classList.add('klam-day');
            }

            if (intel.isFlagDay) {
                cell.classList.add('flag-day');
            }

            if (dayDeadlines.length > 0) {
                cell.classList.add('has-deadline');
                const due = `Deadlines: ${dayDeadlines.join(', ')}`;
                cell.title = cell.title ? `${cell.title} · ${due}` : due;
            }

            const rStats = routineMap[dateStr];
            if (rStats && rStats.total > 0 && rStats.done > 0) {
                const pct = Math.min(100, Math.round((rStats.done / rStats.total) * 100));
                const tier = pct >= 100 ? 4 : pct >= 70 ? 3 : pct >= 40 ? 2 : 1;
                cell.classList.add(`routine-tier-${tier}`);
                const routineNote = `Routine: ${rStats.done}/${rStats.total} (${pct}%)`;
                cell.title = cell.title ? `${cell.title} · ${routineNote}` : routineNote;
            }

            if (dateStr === todayStr) {
                cell.classList.add('is-today');
            }

            if (dateStr === selectedStr) {
                cell.classList.add('active-day');
            }

            cell.addEventListener('click', (): void => {
                selectAndRender(thisDate, true);
            });

            fragment.appendChild(cell);
        }

        // Trailing next-month cells to complete the week row (clickable!)
        const totalRendered = firstDayIdx + daysInCurrent;
        const remainder = totalRendered % 7;
        const trailingCount = remainder === 0 ? 0 : 7 - remainder;
        for (let i = 1; i <= trailingCount; i++) {
            const nextDate = new Date(y, m + 1, i);
            const cell = createDayCell(nextDate, 'cal-cell outside-month');
            cell.addEventListener('click', (): void => {
                selectAndRender(nextDate, true);
            });
            fragment.appendChild(cell);
        }

        // Single DOM insert: 1 layout pass instead of 42
        grid.appendChild(fragment);

        // Focus stays on the grid; this tells screen readers which day the arrows are on
        const active = grid.querySelector('.active-day');
        active?.setAttribute('aria-selected', 'true');
        if (active) grid.setAttribute('aria-activedescendant', active.id);
        else grid.removeAttribute('aria-activedescendant');

        if (selectedLabel) {
            selectedLabel.textContent = `${monthsShort[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`;
        }
    }

    if (grid) {
        grid.tabIndex = 0;
        grid.setAttribute('role', 'listbox');
        grid.setAttribute('aria-label', 'Interactive Calendar Grid. Use arrow keys to change date.');
    }

    const shiftMonth = (delta: number): void => {
        viewDate.setDate(1);
        viewDate.setMonth(viewDate.getMonth() + delta);
        render();
    };

    prevBtn?.addEventListener('click', (): void => {
        shiftMonth(-1);
        grid?.focus({ preventScroll: true });
    });

    nextBtn?.addEventListener('click', (): void => {
        shiftMonth(1);
        grid?.focus({ preventScroll: true });
    });

    // Mouse wheel while hovering Calendar flips months smoothly (with trackpad throttle)
    let lastWheelAt = 0;
    calendarBox?.addEventListener(
        'wheel',
        (e: WheelEvent): void => {
            if (window.matchMedia(COMPACT_LAYOUT).matches) return;
            const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (Math.abs(primaryDelta) < 4) return;
            e.preventDefault();

            const now = performance.now();
            if (now - lastWheelAt < 160) return;
            lastWheelAt = now;

            shiftMonth(primaryDelta > 0 ? 1 : -1);
        },
        { passive: false }
    );

    // Touch: horizontal swipe flips months (like the weather strip); vertical drags keep scrolling the page.
    let touchX = 0;
    let touchY = 0;
    calendarBox?.addEventListener(
        'touchstart',
        (e: TouchEvent): void => {
            touchX = e.touches[0].clientX;
            touchY = e.touches[0].clientY;
        },
        { passive: true }
    );
    calendarBox?.addEventListener(
        'touchend',
        (e: TouchEvent): void => {
            const dx = e.changedTouches[0].clientX - touchX;
            const dy = e.changedTouches[0].clientY - touchY;
            // Long right swipes (>= 110px) belong to the drawer gesture.
            if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5 || dx >= 110) return;
            shiftMonth(dx < 0 ? 1 : -1);
        },
        { passive: true }
    );

    // Arrow key navigation when Calendar has focus (auto-rolls into next/prev month!)
    calendarBox?.addEventListener('keydown', (e: KeyboardEvent): void => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

        if (e.key.toLowerCase() === 't' || e.key === 'Home') {
            e.preventDefault();
            selectAndRender(new Date(), true);
            return;
        }

        let deltaDays: number;
        if (e.key === 'ArrowRight') deltaDays = 1;
        else if (e.key === 'ArrowLeft') deltaDays = -1;
        else if (e.key === 'ArrowDown') deltaDays = 7;
        else if (e.key === 'ArrowUp') deltaDays = -7;
        else return;

        e.preventDefault();
        const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + deltaDays);
        selectAndRender(next, true);
    });

    // Initial Render & Boot Notification for Today
    const initialMap = loadDeadlineMap();
    render(initialMap);
    notifySelection(initialMap);

    return (): void => {
        render();
    };
}
