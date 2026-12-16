const card = (title: string, text: string): string => `<div><h3>${title}</h3><p>${text}</p></div>`;

export const GUIDE = [
    card('Effort', 'Finish sets with 1–3 good reps left.'),
    card('Progress', 'Top of the rep range on every set? Add a little weight.'),
    card('Sets', 'About 10 a week per muscle. After a year or so, 12–16.'),
    card('Strength', 'Do the big lifts for 3–6 reps and rest 3–5 minutes.'),
    card('Recover', '1.6 g protein per kg body weight and 7–9 hours of sleep. Pain: see a physio.')
].join('');
