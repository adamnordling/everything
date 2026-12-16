const card = (title: string, text: string): string => `<div><h3>${title}</h3><p>${text}</p></div>`;

export const GUIDE = [
    card('Effort', 'End sets with 1–3 good reps left; take the last set of small exercises to failure.'),
    card('Progress', 'When every set reaches the top of the rep range, add a little weight. Write it down.'),
    card('Volume', 'About 10 hard sets per muscle a week. More grows more, with shrinking returns.'),
    card('Save time', 'Drop sets, supersets of unrelated muscles, or ten reps, a hold in the stretch, ten more.'),
    card('Strength', 'To get stronger, do the big lifts for 3–6 reps and rest 3–5 minutes between sets.'),
    card('Experience', 'Start with fewer sets. After a year or so, 12–16 a week per muscle keeps you growing.'),
    card('Weak spots', 'Want more of a muscle? Press a faded exercise in your week to add it.'),
    card('Recover', '1.6 g protein per kg body weight, 7–9 hours of sleep. Pain or injury: see a physio.')
].join('');
