// Days from outside the Swedish almanac: national days and international observances.

const FIXED: Record<string, string | undefined> = {
    '01-26': 'Australia Day · India’s Republic Day',
    '02-04': 'World Cancer Day',
    '02-11': 'Day of Women and Girls in Science · Japan’s Foundation Day',
    '02-13': 'World Radio Day',
    '02-16': 'Lithuania’s Independence Day',
    '02-21': 'International Mother Language Day',
    '02-24': 'Estonia’s Independence Day',
    '03-03': 'World Wildlife Day',
    '03-17': "St. Patrick's Day (Ireland)",
    '03-20': 'International Day of Happiness',
    '03-21': 'World Down Syndrome Day · World Poetry Day',
    '03-22': 'World Water Day',
    '03-25': 'Greece’s Independence Day',
    '03-31': 'World Backup Day',
    '04-02': 'World Autism Awareness Day',
    '04-07': 'World Health Day',
    '04-12': 'International Day of Human Space Flight',
    '04-23': 'World Book Day',
    '05-03': 'World Press Freedom Day · Poland’s Constitution Day',
    '05-04': 'Star Wars Day',
    '05-05': 'Liberation Day (Denmark, Netherlands)',
    '05-08': 'Victory in Europe Day',
    '05-12': 'International Nurses Day',
    '05-17': 'Norway’s Constitution Day',
    '05-25': 'Towel Day · Africa Day',
    '06-01': 'International Children’s Day',
    '06-02': 'Italy’s Republic Day',
    '06-05': 'World Environment Day · Denmark’s Constitution Day',
    '06-08': 'World Oceans Day',
    '06-10': 'Portugal Day',
    '06-14': 'World Blood Donor Day',
    '06-17': 'Iceland’s National Day',
    '06-20': 'World Refugee Day',
    '06-21': 'International Yoga Day · World Music Day',
    '07-01': 'Canada Day',
    '07-04': 'US Independence Day',
    '07-11': 'World Population Day',
    '07-14': 'Bastille Day (France)',
    '07-18': 'Nelson Mandela Day',
    '07-20': 'Moon Landing Day',
    '07-21': 'Belgium’s National Day',
    '08-01': 'Switzerland’s National Day',
    '08-09': 'Day of the World’s Indigenous Peoples',
    '08-12': 'International Youth Day',
    '08-13': 'Left-Handers Day',
    '08-15': 'India’s Independence Day',
    '08-19': 'World Humanitarian Day · World Photography Day',
    '08-24': 'Ukraine’s Independence Day',
    '09-07': 'Brazil’s Independence Day',
    '09-08': 'International Literacy Day',
    '09-15': 'International Day of Democracy',
    '09-16': 'Mexico’s Independence Day',
    '09-21': 'International Day of Peace',
    '09-27': 'World Tourism Day',
    '10-01': 'International Day of Older Persons · China’s National Day',
    '10-03': 'German Unity Day',
    '10-05': 'World Teachers’ Day',
    '10-10': 'World Mental Health Day',
    '10-11': 'International Day of the Girl Child',
    '10-12': 'Spain’s National Day',
    '10-16': 'World Food Day',
    '10-26': 'Austria’s National Day',
    '11-09': 'Fall of the Berlin Wall',
    '11-11': 'Armistice Day · Poland’s Independence Day',
    '11-14': 'World Diabetes Day',
    '11-18': 'Latvia’s Independence Day',
    '11-19': 'International Men’s Day',
    '11-20': 'World Children’s Day',
    '11-25': 'Day for the Elimination of Violence against Women',
    '12-01': 'World AIDS Day',
    '12-02': 'UAE National Day',
    '12-03': 'International Day of Persons with Disabilities',
    '12-05': 'International Volunteer Day',
    '12-06': 'Finland’s Independence Day',
    '12-10': 'Human Rights Day'
};

/** Names for the days that move from year to year. */
function movable(d: Date): string[] {
    const year = d.getFullYear();
    const month = d.getMonth();
    const date = d.getDate();
    const names: string[] = [];

    // Advent: the four Sundays before Christmas Day
    const christmas = new Date(year, 11, 25);
    const fourth = 25 - (christmas.getDay() || 7);
    const advent = [fourth - 21, fourth - 14, fourth - 7, fourth].map(day => new Date(year, 11, day).toDateString());
    const sunday = advent.indexOf(d.toDateString());
    if (sunday >= 0) names.push(`${['First', 'Second', 'Third', 'Fourth'][sunday] ?? ''} Sunday of Advent`);

    // US Thanksgiving is the fourth Thursday of November, Black Friday the day after
    const thanksgiving = 22 + ((11 - new Date(year, 10, 1).getDay()) % 7);
    if (month === 10 && date === thanksgiving) names.push('Thanksgiving (US)');
    if (month === 10 && date === thanksgiving + 1) names.push('Black Friday');

    // Programmers' Day is the 256th day of the year
    const programmers = new Date(year, 0, 256);
    if (d.toDateString() === programmers.toDateString()) names.push('Programmers’ Day');

    return names;
}

export function internationalDays(d: Date): string[] {
    const key = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fixed = FIXED[key];
    return [...(fixed ? [fixed] : []), ...movable(d)];
}
