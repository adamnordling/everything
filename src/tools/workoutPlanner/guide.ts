const card = (title: string, text: string): string => `<div><h3>${title}</h3><p>${text}</p></div>`;

export const GUIDE = [
    card('Effort', 'End sets with 1–3 good reps left; take the last set of small exercises to failure.'),
    card('Progress', 'When every set reaches the top of the rep range, add a little weight. Write it down.'),
    card('Volume', 'About 10 hard sets per muscle a week. More grows more, with shrinking returns.'),
    card('Save time', 'Drop sets, supersets of unrelated muscles, or ten reps, a hold in the stretch, ten more.'),
    card('Recover', '1.6 g protein per kg body weight, 7–9 hours of sleep. Pain or injury: see a physio.')
].join('');
