/** When in the day it fits best; drives the daily schedule. */
export const SLOTS = ['Breakfast', 'Lunch or dinner', 'Evening', 'Any time'] as const;

export type Evidence = 'Strong' | 'Good' | 'Moderate';

/** The facts about one vitamin or mineral, each a short box on the page. */
export interface Facts {
    /** Why most people fall short, honestly worded where the science is contested. */
    why: string;
    dose: string;
    /** The form to look for, and the one to skip. */
    best: string;
    skip: string;
    /** What to take it with. */
    with: string;
    /** What not to take at the same time. */
    apart: string;
    caution: string;
}

export interface Supplement extends Facts {
    id: string;
    name: string;
    /** One line: what it does for you. */
    tagline: string;
    solubility: 'Fat-soluble' | 'Water-soluble' | 'Mineral' | 'Amino acid' | 'Vitamins and minerals' | 'Fibre';
    evidence: Evidence;
    slot: (typeof SLOTS)[number];
    /** Where studies disagree, so the reader hears more than one side. */
    debate: string;
    /** What to divide a price by to compare products fairly: an amount and its name, such as 100 mg magnesium. Left out when picks are ranked on the cost of a day. */
    metric?: { per: number; label: string };
    /** The active ingredients, and the unit a day's total is shown in. */
    parts: ReadonlyArray<{ key: string; unit: string }>;
    /** Extra boxes of advice that do not fit the standard facts, such as how to store it. */
    extra?: ReadonlyArray<{ title: string; text: string }>;
    /** Show a full label table of what a day gives, instead of a line of totals. */
    table?: boolean;
    /** Products that were checked and left out, and why. */
    leftOut?: readonly string[];
    /** For a pair of vitamins: the title of the facts above, and a second set with its own title. */
    lead?: string;
    also?: Facts & { title: string };
}

/** A nutrient on a full label: the EU label reference intake, and the EU/EFSA upper limit for adults from all sources, where one exists. */
export interface Nutrient {
    name: string;
    unit: string;
    ref?: number;
    limit?: number;
}

/** In the order a label lists them. Limits are for adults; vitamin A's limit is for ready-made retinol only. */
export const NUTRIENTS: Readonly<Record<string, Nutrient>> = {
    a: { name: 'Vitamin A, retinol', unit: 'µg', ref: 800, limit: 3000 },
    bc: { name: 'Vitamin A, from beta-carotene', unit: 'µg', ref: 800 },
    vitd: { name: 'Vitamin D3', unit: 'µg', ref: 5, limit: 100 },
    e: { name: 'Vitamin E', unit: 'mg', ref: 12, limit: 300 },
    k: { name: 'Vitamin K', unit: 'µg', ref: 75 },
    c: { name: 'Vitamin C', unit: 'mg', ref: 80 },
    b1: { name: 'Vitamin B1', unit: 'mg', ref: 1.1 },
    b2: { name: 'Vitamin B2', unit: 'mg', ref: 1.4 },
    b3: { name: 'Niacin (B3)', unit: 'mg', ref: 16, limit: 900 },
    b5: { name: 'Vitamin B5', unit: 'mg', ref: 6 },
    b6: { name: 'Vitamin B6', unit: 'mg', ref: 1.4, limit: 12 },
    b7: { name: 'Biotin (B7)', unit: 'µg', ref: 50 },
    b9: { name: 'Folate (B9)', unit: 'µg', ref: 200 },
    b12: { name: 'Vitamin B12', unit: 'µg', ref: 2.5 },
    ca: { name: 'Calcium', unit: 'mg', ref: 800 },
    mg: { name: 'Magnesium', unit: 'mg', ref: 375 },
    fe: { name: 'Iron', unit: 'mg', ref: 14 },
    zn: { name: 'Zinc', unit: 'mg', ref: 10, limit: 25 },
    cu: { name: 'Copper', unit: 'mg', ref: 1, limit: 5 },
    mn: { name: 'Manganese', unit: 'mg', ref: 2 },
    se: { name: 'Selenium', unit: 'µg', ref: 55, limit: 255 },
    cr: { name: 'Chromium', unit: 'µg', ref: 40 },
    mo: { name: 'Molybdenum', unit: 'µg', ref: 50, limit: 600 },
    i: { name: 'Iodine', unit: 'µg', ref: 150, limit: 600 }
};

export const SUPPLEMENTS: readonly Supplement[] = [
    {
        id: 'multi',
        name: 'Multivitamin',
        tagline: 'A daily safety net for the small gaps in what you eat.',
        solubility: 'Vitamins and minerals',
        evidence: 'Moderate',
        slot: 'Breakfast',
        table: true,
        why: 'Food should come first, but few people eat perfectly every day. A multivitamin covers the usual gaps: iodine and selenium (Swedish soil holds little of either), vitamin B12 for those who eat little meat or dairy, zinc, and vitamin D in winter. Think of it as insurance, not a cure.',
        dose: 'One tablet or two capsules a day, as the pack says. Look for about 100% of the label reference for iodine (150 µg), selenium (55 µg) and zinc (10 mg), and stay under every upper limit in the table. The limits are EU/EFSA levels for adults from all sources, so food adds a little on top. More is not better.',
        best: 'Doses stated for every ingredient, none over its limit; vitamin D3 (not D2); iodine as potassium iodide; selenium as selenomethionine; B6 as P-5-P; vitamin K as K2 (MK-7); minerals bonded to amino acids (bisglycinate) if you can afford them.',
        skip: 'Iron, unless you menstruate heavily or a blood test found you low: men and older adults get plenty, and extra iron builds up. Skip retinol-based vitamin A above about 1,500 µg, B6 above 12 mg, selenium above 200 µg, and "blends" that hide the amounts. Beta-carotene in high doses is a problem for smokers.',
        with: 'Breakfast or lunch, with food. The fat-soluble vitamins (A, D, E, K) need fat to be absorbed, and many people feel sick taking one on an empty stomach.',
        apart: 'Keep 4 hours from thyroid medicine (levothyroxine). Zinc, calcium and iron compete for absorption, so a high-dose zinc or iron pill is better taken at a different meal. Tetracycline and quinolone antibiotics need a 2 hour gap.',
        caution:
            'Count what the multivitamin already gives before you add separate D3, zinc, selenium, iodine or B6, since they overlap. Any K vitamin works against warfarin, so ask your doctor first. Ask a doctor if you are pregnant: too much retinol harms the baby.',
        debate: 'Large trials find little proof that a multivitamin protects well-fed adults. The 2022 US task force called the evidence insufficient for preventing heart disease or cancer, and the COSMOS trial found no clear effect on either. COSMOS did find a small benefit for memory in older adults, which is not yet settled. The case for a multivitamin is therefore a cheap gap-filler for people who eat poorly, avoid food groups or live where the soil is poor, not a way to stay healthy on its own. The common selling point of "methylated" B vitamins is also unproven: most people convert plain folic acid and B12 fine.',
        leftOut: [
            'Swedish Supplements Vitamin & Mineral Complex: 300 µg selenium (above the 255 µg limit), 20 mg B6 (limit 12 mg), 10 mg iron, 1,500 µg retinol and 100 mg vitamin E, plus guarana and ginseng.',
            'Närokällan Metyl Multivitamin: 25 mg B6, twice the limit, in a single capsule.',
            'Terranova Living Multivitamin Man: 20 mg B6 and the dearest at about 14 kr a day, with only 5 µg of vitamin D.',
            'Rawpowder Bioaktiv: 200 µg selenium and 400 µg chromium a day, which leaves little room under the selenium limit once you eat, and only 40% of iodine, at 5.60 kr a day.',
            'Terranova Multinutrient Complex, Bulk Complete Multivitamin Complex and OmniVegan Multi: all hold 14–15 mg of iron. Fine if you menstruate, not otherwise.'
        ],
        parts: []
    },
    {
        id: 'd3k2',
        name: 'Vitamin D3 + K2',
        tagline: 'Bones, immune system and muscle, with the calcium sent where it belongs.',
        solubility: 'Fat-soluble',
        evidence: 'Good',
        slot: 'Lunch or dinner',
        why: 'At Sweden’s latitude the sun is too low to make vitamin D from about October to March, and food gives little. In summer midday sun, bare skin can make thousands of IE in minutes (an old estimate puts it at 10,000–25,000 IE for a whole body just short of burning), so supplements matter mainly in the dark months. Not a soil problem.',
        dose: 'Official intake advice is 10–20 µg (400–800 IE), but that only prevents deficiency. A common winter dose in Sweden is 25–50 µg (1,000–2,000 IE), and people who start low, weigh more, have dark skin or are over 50 often need 50–100 µg (2,000–4,000 IE) to reach a good blood level. 1,000 IE raises the blood level by roughly 10 nmol/L. The EU upper limit is 100 µg (4,000 IE) a day. A blood test is the only way to know your dose.',
        best: 'D3 (cholecalciferol), ideally dissolved in oil. It raises blood levels more than D2 does. Vegans can pick lichen- or algae-based D3.',
        skip: 'D2 (ergocalciferol): weaker and shorter-lived.',
        with: 'The meal with the most fat, because vitamin D dissolves in fat. Magnesium is needed to activate it.',
        apart: 'Orlistat and bile-acid binders cut absorption. Do not add high-dose calcium without a blood test.',
        caution:
            'Very high doses over months can raise blood calcium. A 25(OH)D blood test (target roughly 75–125 nmol/L) tells you your dose.',
        debate: 'Large trials of healthy adults (VITAL, D-Health) found no drop in fractures, cancer or heart disease from D3, and many doctors read that as proof that supplements are pointless for people who are not low. Others point out that most volunteers already had enough, and that benefits show up in people who start low, in the elderly and in winter. K2 is less settled: one three-year MK-7 trial slowed bone loss in postmenopausal women while others found no effect on fractures, and trials on artery stiffness are small. No strong trial shows that D3 and K2 work better together than D3 alone, so the pairing is a common recommendation but not a proven need.',
        parts: [
            { key: 'd3', unit: 'IE D3' },
            { key: 'k2', unit: 'µg K2' }
        ],
        lead: 'Vitamin D3',
        also: {
            title: 'Vitamin K2',
            why: 'It comes from natto, hard cheese and animal fats, which are rare in a Swedish diet, and a higher D3 dose raises the need for it. Not a soil problem.',
            dose: '100–200 µg of MK-7 a day. Each list entry is priced for at least 2,000 IE of D3 and 100 µg of K2 a day.',
            best: 'All-trans MK-7: it stays in the blood for about 3 days, so one small daily dose is enough.',
            skip: 'MK-4 at microgram doses: it is gone within hours and only works in large multi-milligram doses several times a day.',
            with: 'The meal with the most fat, together with your D3.',
            apart: 'Nothing important in the diet.',
            caution:
                'Warfarin and similar blood thinners work against vitamin K, so ask your doctor first. Newer ones (apixaban, rivaroxaban) are not affected.'
        }
    },
    {
        id: 'magnesium',
        name: 'Magnesium',
        tagline: 'Sleep, muscles and nerves, and hundreds of enzymes.',
        solubility: 'Mineral',
        evidence: 'Good',
        slot: 'Evening',
        why: 'Magnesium helps over 300 enzymes by the classic textbook count, and a 2012 computer study predicts about 3,750 human proteins that bind it, so almost every cell uses it. Refined grains and processed food have lost most of their magnesium, and some studies find lower levels in modern crops. How much of that is soil is debated, but low intake is common.',
        dose: '200–400 mg of elemental magnesium a day. Check which number the label shows: "magnesium bisglycinate 500 mg" may hold only 100 mg of actual magnesium.',
        best: 'Bisglycinate (glycinate): gentle on the stomach and well absorbed. Citrate also absorbs well but loosens the bowels.',
        skip: 'Magnesium oxide: only a few percent is absorbed, and it mostly acts as a laxative. Also be wary of labels that claim far more magnesium than the compound can hold: pure bisglycinate is only about 12–14% magnesium.',
        with: 'Food if your stomach is sensitive. In the evening it helps many people wind down. D3 needs it to work.',
        apart: 'Keep 2 hours from zinc and calcium supplements, and 2–4 hours from thyroid pills (levothyroxine), bisphosphonates and tetracycline or quinolone antibiotics.',
        caution: 'Ask your doctor first if you have kidney disease.',
        debate: 'Blood tests barely show magnesium status, so deficiency is hard to prove either way. Evidence is decent for blood pressure (a small drop) and weak for night cramps in older adults. The claim that bisglycinate beats citrate rests mostly on small studies and manufacturers; head-to-head human data is thin. Pick the form you tolerate and will take.',
        metric: { per: 100, label: '100 mg of magnesium' },
        parts: [{ key: 'magnesium', unit: 'mg magnesium' }]
    },
    {
        id: 'omega3',
        name: 'Omega-3 (EPA + DHA)',
        tagline: 'Heart, brain, eyes and inflammation control.',
        solubility: 'Fat-soluble',
        evidence: 'Good',
        slot: 'Lunch or dinner',
        why: 'The body makes almost no EPA or DHA. Most of us eat fatty fish less than the two portions a week that would cover it.',
        dose: '1–2 g of EPA + DHA combined a day, not 1–2 g of fish oil. The label states the real EPA and DHA per capsule. Skip it if you eat fatty fish twice a week.',
        best: 'Triglyceride form (rTG or natural TG) from small fish, with a freshness figure (TOTOX) or a third-party test. Algae oil for vegans.',
        skip: 'Ethyl-ester oils, which are cheaper and absorbed worse, especially without fat in the meal. Anything that smells rancid.',
        with: 'Your largest meal of the day, since it is a fat.',
        apart: 'Nothing, but heat, light and air spoil it: see how to store it below.',
        caution:
            'High doses (above 3 g) add to blood thinners and may raise heart-rhythm risk. Talk to your doctor if you take them.',
        debate: 'Results conflict. REDUCE-IT (4 g of a purified EPA drug) cut heart events, but STRENGTH (EPA + DHA) and VITAL did not, and the placebo used in REDUCE-IT is debated. Intake above about 1 g a day has been linked to a higher risk of atrial fibrillation in some analyses. Fatty fish twice a week has the best record. Fish oil is mostly a stand-in for it.',
        extra: [
            {
                title: 'Why it goes bad',
                text: 'EPA and DHA have five or six double bonds, which react with oxygen. The oil first forms peroxides, then breaks down into aldehydes, which smell and taste rancid. Heat, light and air speed this up. Freshness is measured with the peroxide value (PV), the anisidine value (AV) and TOTOX (2 × PV + AV), and the industry body GOED asks for PV of 5 or less, AV of 20 or less and TOTOX of 26 or less. In a 2020 test of 44 shop-bought fish oils, 27% were over the TOTOX limit, and a North American test of 171 products found about half over a recommended limit, with flavoured oils doing worse than plain capsules. Whether eating mildly oxidised oil harms you is not settled, but it tastes bad and you pay for oil that has partly broken down.'
            },
            {
                title: 'How to store it',
                text: 'Keep it cool, dark and closed. In a small Swedish student test, capsules were kept for four weeks at 5 °C, at room temperature in the dark, at room temperature in sunlight and at 37 °C: the fridge protected best, and 37 °C and sunlight did worst. So put the bottle in the fridge once opened, never leave it in a car, on a windowsill or by the cooker, close the lid at once, and buy a size you will finish within two to three months (my rule of thumb). Write the date you opened it on the bottle. Liquid oils such as cod-liver oil meet more air each time you open them, so keep them in the fridge and finish them within a few weeks. The test was small, so the exact gain from the fridge is unproven, but the direction matches how oils behave.'
            },
            {
                title: 'How to check it',
                text: 'Pierce or bite one capsule: fresh oil smells faint and clean, like the sea. A sharp, paint-like or burnt-fish smell means it has turned, so throw the bottle away, and a strong fish taste when you burp is a warning too. Smell is not proof, though: in the same test the smell did not track the lab numbers neatly, and flavouring hides it. On the label look for an antioxidant (tocopherols or rosemary extract), a best-before date well ahead, and a third-party freshness certificate (IFOS, or a published TOTOX below 26).'
            }
        ],
        metric: { per: 1000, label: '1 g of EPA + DHA' },
        parts: [{ key: 'omega3', unit: 'mg EPA + DHA' }]
    },
    {
        id: 'fibre',
        name: 'Fibre (psyllium)',
        tagline: 'Soluble fibre that lowers LDL cholesterol and keeps you regular.',
        solubility: 'Fibre',
        evidence: 'Good',
        slot: 'Evening',
        why: 'Most Swedes eat less than the 25–35 g of fibre a day that is advised (from my memory of the national surveys, not looked up here), and fibre is the one nutrient a supplement can top up cheaply. Psyllium husk is the best-studied fibre supplement. Not a soil problem.',
        dose: '5–10 g of psyllium husk a day, with at least 250 ml of water per dose. Start with 5 g (2 teaspoons) for a week and build up, since too much too fast gives gas and bloating. The trials that lowered LDL used about 10 g a day, which is what the lists are priced for.',
        best: 'Plain psyllium husk with nothing added and the fibre content on the label (85–90 g per 100 g). Organic is optional.',
        skip: 'Mixes with sugar, flavouring or extras, and capsules: 10 g is 20 capsules of 500 mg. Never swallow the powder dry.',
        with: 'Stir it into a full glass of water and drink it straight away, before a meal, then drink more water through the day. The powder thickens in under a minute.',
        apart: 'Take it 2 hours apart from medicines (thyroid tablets, diabetes drugs and many others), since fibre can slow how much you absorb, and to be safe from iron, zinc and calcium pills.',
        caution:
            'Psyllium swells, so take it with plenty of water: dry or with too little liquid it can block the throat or gut, especially if you have trouble swallowing or a bowel narrowing. It can lower blood sugar a little, so tell your doctor if you take diabetes drugs. Allergy is rare.',
        debate: 'The cholesterol effect is solid: a 2018 meta-analysis of 28 trials found about 10 g a day lowered LDL by about 0.33 mmol/L (moderate-quality evidence), and a 2024 analysis found a dose-response from 3 to 20 g a day. But none of the trials counted heart attacks or strokes, so the benefit for your heart is inferred. The “prebiotic” story is weaker: psyllium is only slightly fermented by gut bacteria, so its effects are mostly physical (gel and bulk), and the claim that it feeds good bacteria is less proven than the cholesterol and regularity results. Fermentable fibres such as inulin fit the prebiotic idea better but cause more gas.',
        extra: [
            {
                title: 'What about probiotics?',
                text: 'I removed the probiotics card. For healthy adults with no gut complaint I found no good evidence of benefit, and any benefit belongs to a named strain, not to “probiotics”. Two cases have some support: during antibiotics, the yeast Saccharomyces boulardii has the best record against C. difficile diarrhoea (the American gastroenterology association’s technical review), and Lactiplantibacillus plantarum 299v, sold in Sweden as Probi Original, showed some benefit for IBS-type bloating in the 2025 Seoul consensus. If one of those fits you, buy a product that names its strain.'
            }
        ],
        metric: { per: 10, label: '10 g of psyllium husk' },
        parts: [{ key: 'husk', unit: 'g psyllium husk' }]
    },
    {
        id: 'creatine',
        name: 'Creatine monohydrate',
        tagline: 'Strength, muscle and, in studies, memory and mood under stress.',
        solubility: 'Amino acid',
        evidence: 'Strong',
        slot: 'Any time',
        why: 'Meat and fish give about 1 g a day, and the body makes another 1 g. Muscles hold more when topped up, and vegetarians start lowest.',
        dose: '3–5 g a day, every day. A loading phase is optional.',
        best: 'Plain monohydrate. Creapure® is a purity brand from Germany, and any third-party-tested monohydrate is just as effective.',
        skip: 'Creatine HCl, ethyl ester and buffered versions: they cost more and show no benefit over monohydrate.',
        with: 'Water. Timing does not matter, so pick one you will remember. Drink fluids through the day.',
        apart: 'Nothing proven.',
        caution:
            'It can raise creatinine in blood tests without harming your kidneys. Tell your doctor. Check with them first if you have kidney disease.',
        debate: 'This is the best-studied supplement here and the debate is small. The hair-loss fear comes from one 2009 study of a hormone marker that nobody has repeated. Weight gain is water inside the muscle. Memory benefits show up mostly in vegetarians and in sleep-deprived people, and are modest.',
        metric: { per: 5, label: '5 g of creatine' },
        parts: [{ key: 'creatine', unit: 'g creatine' }]
    },
    {
        id: 'zinc',
        name: 'Zinc',
        tagline: 'Immune system, skin, testosterone and wound healing.',
        solubility: 'Mineral',
        evidence: 'Good',
        slot: 'Evening',
        why: 'Zinc is low in many soils worldwide, and the phytates in grains and legumes block absorption. Plant-based eaters and heavy sweaters need more.',
        dose: '10–15 mg a day. The EU upper limit is 25 mg.',
        best: 'Zinc bisglycinate (chelate) or picolinate.',
        skip: 'Zinc oxide, which is poorly absorbed. Zinc lozenges are for colds only, not daily use.',
        with: 'A small meal. On an empty stomach it can cause nausea.',
        apart: 'Keep 2 hours from iron, calcium and high-dose magnesium. They compete for the same transport.',
        caution: 'Above 25 mg a day for months drains copper. Take a copper-containing product or keep to 15 mg.',
        debate: 'Zinc lozenges taken early in a cold shorten it in some analyses, though trials differ in dose and form. For daily use, benefit is clear in people who are low and unclear in those who are not. Chelates such as bisglycinate are said to absorb better than other forms, but human comparisons are few.',
        metric: { per: 10, label: '10 mg of zinc' },
        parts: [{ key: 'zinc', unit: 'mg zinc' }]
    },
    {
        id: 'b12',
        name: 'Vitamin B12',
        tagline: 'Nerves, blood cells and energy metabolism.',
        solubility: 'Water-soluble',
        evidence: 'Strong',
        slot: 'Breakfast',
        why: 'Only animal food contains it. Absorption drops with age, with stomach-acid drugs (PPIs) and metformin, and vegans need a supplement.',
        dose: '250–1,000 µg a day. At high doses only about 1% is absorbed passively, which is enough.',
        best: 'Methylcobalamin or cyanocobalamin. Studies show no clear winner, so choose by price and a daily dose you will remember.',
        skip: 'Injections, unless a blood test shows a deficiency or you cannot absorb it from the gut.',
        with: 'Breakfast, with or without food. Water-soluble, so extra is passed in the urine.',
        apart: 'PPIs and metformin lower absorption, so a supplement matters more with them.',
        caution: 'If you have symptoms (numbness, fatigue), get a blood test instead of guessing.',
        debate: 'Methylcobalamin is sold as the more natural form, but no trial shows it beats cyanocobalamin, which is cheaper and more stable. Supplements clearly help people who are low (vegans, older adults, metformin or PPI users). For everyone else there is no proven benefit for energy or mood.',
        metric: { per: 1000, label: '1,000 µg of B12' },
        parts: [{ key: 'b12', unit: 'µg B12' }]
    },
    {
        id: 'iodine',
        name: 'Iodine',
        tagline: 'Builds thyroid hormones, which set your energy and metabolism.',
        solubility: 'Mineral',
        evidence: 'Strong',
        slot: 'Breakfast',
        why: 'The main sources are fish, dairy, eggs and iodised table salt. People who avoid dairy and fish, eat plant-based or use sea or rock salt can fall short. Swedish soil and water hold little iodine, so food depends on added iodine and seafood.',
        dose: '150 µg a day is the recommended intake for adults, and more in pregnancy and while breastfeeding. Supplement only what your food does not give. The EU upper limit is 600 µg a day.',
        best: 'Potassium iodide, or kelp with the amount stated per dose. A steady 100–150 µg is the aim.',
        skip: 'Kelp products that do not state their iodine, since seaweed varies a lot from batch to batch, and doses far above 150 µg.',
        with: 'Breakfast, with food. Selenium helps your thyroid use it.',
        apart: 'Keep 4 hours from thyroid medicine (levothyroxine), and from iron and calcium pills.',
        caution:
            'Too much can harm the thyroid as well as too little. Ask your doctor first if you have thyroid disease, and skip it if you eat fish or dairy daily and use iodised salt.',
        debate: 'Iodine is among the best-proven needs, since deficiency causes goitre and harms a baby’s brain development. The dispute is whether healthy Swedes who eat dairy and fish need a pill: surveys find most adults get enough, while some groups (teenage girls, vegans, pregnant women) fall short. Kelp is a debated source because its iodine content varies and a capsule can hold several times the stated amount.',
        metric: { per: 100, label: '100 µg of iodine' },
        parts: [{ key: 'iodine', unit: 'µg iodine' }]
    },
    {
        id: 'selenium',
        name: 'Selenium',
        tagline: 'Thyroid function and antioxidant enzymes.',
        solubility: 'Mineral',
        evidence: 'Good',
        slot: 'Breakfast',
        why: 'Swedish soil is low in selenium, and Sweden does not add it to fertiliser the way Finland does, so locally grown food gives less than imported food.',
        dose: '50–100 µg a day. The EU upper limit is 255 µg from all sources.',
        best: 'L-selenomethionine or selenium-enriched yeast, which the body stores. Two Brazil nuts a day also cover it.',
        skip: 'Doses of 200 µg and above without a reason. The safe range is narrow.',
        with: 'Food.',
        apart: 'Do not double up with a multivitamin that already contains selenium.',
        caution:
            'Long-term excess causes hair and nail loss and a garlic smell on the breath. Count what your multivitamin gives.',
        debate: 'Benefit is clearest where intake is low. The large SELECT trial found that 200 µg a day did not prevent prostate cancer, and some analyses hint at higher diabetes risk at high intake. The effect is U-shaped: too little and too much both do harm, which is why the dose here is modest.',
        metric: { per: 100, label: '100 µg of selenium' },
        parts: [{ key: 'selenium', unit: 'µg selenium' }]
    },
    {
        id: 'glycine',
        name: 'Glycine',
        tagline: 'Deeper sleep, collagen building and the body’s calming signal.',
        solubility: 'Amino acid',
        evidence: 'Moderate',
        slot: 'Evening',
        why: 'The body makes glycine, but modern diets rarely include skin, bones and cartilage, the richest sources. Some researchers say the output falls short of need.',
        dose: '3 g about 30–60 minutes before bed. Up to 10 g a day is used in studies.',
        best: 'Pure glycine powder. It tastes sweet and dissolves in water.',
        skip: 'Capsules: 3 g needs about six 500 mg capsules.',
        with: 'Water, before bed.',
        apart: 'Nothing known.',
        caution: 'Tell your doctor if you take clozapine. It can lower its effect.',
        debate: 'Sleep studies (3 g before bed) are small and short, and benefits for deep sleep and daytime tiredness are modest. The idea that people do not make enough glycine is a hypothesis, not a proven deficiency. GlyNAC results (glycine with NAC) come from small trials, not large ones.',
        metric: { per: 3, label: '3 g of glycine' },
        parts: [{ key: 'glycine', unit: 'g glycine' }]
    },
    {
        id: 'nac',
        name: 'NAC (N-acetylcysteine)',
        tagline: 'Builds glutathione, the body’s main antioxidant.',
        solubility: 'Amino acid',
        evidence: 'Moderate',
        slot: 'Breakfast',
        why: 'Glutathione needs cysteine, which is the limiting part, and levels fall with age and stress. NAC supplies cysteine and has a long record as a medicine. Studied together with glycine as "GlyNAC".',
        dose: '600 mg once or twice a day.',
        best: 'Plain NAC, 600 mg per capsule.',
        skip: 'Blends with many other ingredients, which hide the real NAC dose.',
        with: 'Water, with or without food. A sulphur smell is normal.',
        apart: 'Activated charcoal binds it. Do not combine with nitroglycerin, because it strengthens the blood-pressure drop.',
        caution: 'Large doses can upset the stomach. Ask your doctor if you have asthma.',
        debate: 'Only a small part of oral NAC reaches the blood, and raising glutathione in people is shown in some studies and not others. Trials for lung and mood conditions are promising but mixed. Large doses over long periods are not well studied. Part of its record is as a medicine, not as a daily supplement.',
        metric: { per: 600, label: '600 mg of NAC' },
        parts: [{ key: 'nac', unit: 'mg NAC' }]
    },
    {
        id: 'boron',
        name: 'Boron',
        tagline: 'Bone strength and vitamin D and magnesium handling.',
        solubility: 'Mineral',
        evidence: 'Moderate',
        slot: 'Any time',
        why: 'Boron is low in leached and acidic soils, so crops from them carry little. Plants like nuts, avocados and prunes contain it, and no official intake level exists, so it is easy to miss.',
        dose: '3 mg a day, as in most studies. The EU upper limit is 10 mg.',
        best: 'Boron glycinate or fructoborate. Plain boric acid works too, and is cheaper.',
        skip: 'Doses over 10 mg a day. More is not better.',
        with: 'Anything. Cheap and easy to take at breakfast.',
        apart: 'Nothing known.',
        caution: 'The research is smaller than for D3 or magnesium. Avoid in pregnancy and with kidney disease.',
        debate: 'The evidence is thin. Claims about testosterone come from very small studies (one with eight men over a week) and bone data is mostly animal and observational. Boron fructoborate has a few small trials on joint pain. It is cheap and low-risk at 3 mg, but it is the least proven supplement on this list.',
        metric: { per: 1, label: '1 mg of boron' },
        parts: [{ key: 'boron', unit: 'mg boron' }]
    },
    {
        id: 'taurine',
        name: 'Taurine',
        tagline: 'An amino acid for muscles, heart and nerves.',
        solubility: 'Amino acid',
        evidence: 'Moderate',
        slot: 'Any time',
        why: 'Your body makes some, and meat, fish and dairy give the rest, so vegans and people who eat little animal food get the least. Some studies find that levels fall with age. Not a soil problem.',
        dose: '1–3 g a day; most trials use 1–3 g. The lists below are priced for 2 g.',
        best: 'Plain taurine powder: it dissolves in water, and a 1 g scoop is easy to dose.',
        skip: 'Energy drinks, which add caffeine and sugar to a small dose of taurine. Capsules of 500 mg need several a day.',
        with: 'Water. Timing does not matter, so pick one you will remember.',
        apart: 'Nothing known.',
        caution:
            'Safe at these doses for healthy adults. Ask your doctor first if you have kidney disease or take blood pressure medicine, since taurine can lower blood pressure a little.',
        debate: 'A 2023 paper in Science linked falling taurine levels to ageing and reported longer, healthier lives in mice and monkeys, which started the boom. Later work on people has been mixed on whether taurine levels fall with age, and ageing benefits in humans are unproven. Small trials show modest effects on blood pressure and on endurance exercise, and no clear harm at 1–3 g.',
        metric: { per: 1, label: '1 g of taurine' },
        parts: [{ key: 'taurine', unit: 'g taurine' }]
    },
    {
        id: 'citrulline',
        name: 'L-Citrulline',
        tagline: 'An amino acid that raises nitric oxide: blood flow, pump and a little strength.',
        solubility: 'Amino acid',
        evidence: 'Moderate',
        slot: 'Any time',
        why: 'Your kidneys turn citrulline into arginine, which makes nitric oxide, and it raises blood arginine more than arginine itself because the gut does not break it down. Watermelon is the main food source, so the usual diet gives little. It is a training aid more than a fix for a shortfall.',
        dose: '3–6 g of L-citrulline, or 6–8 g of citrulline malate (2:1), 30–60 minutes before training. The lists are priced for 3 g of citrulline a day. Malate is two-thirds citrulline, so 4.5 g of malate powder holds 3 g.',
        best: 'Pure L-citrulline, or citrulline malate 2:1 with the ratio on the label. Compare the price per gram of actual citrulline, not per gram of powder.',
        skip: 'Pre-workouts that hide a small dose in a “proprietary blend”, and 1:1 or “DL-malate” products, which hold much less citrulline per scoop.',
        with: 'Water, 30–60 minutes before training. On rest days any time.',
        apart: 'Nothing known.',
        caution:
            'It lowers blood pressure a little, so ask a doctor first if you take blood pressure medicine or nitrates, or drugs for erectile dysfunction. Stomach upset at high doses.',
        debate: 'The marketing promises big pumps and more endurance, and the meta-analyses are modest. A 2023 meta-analysis of young healthy adults found no endurance benefit, a 2022 one reached the same for aerobic performance, and a 2019 one found a small effect on strength and power (an effect size of 0.20, barely different from zero). Blood pressure trials show small drops in some groups. So it is a cheap, safe extra for people who lift, not a foundation.',
        metric: { per: 3000, label: '3 g of L-citrulline' },
        parts: [{ key: 'citrulline', unit: 'mg L-citrulline' }]
    }
];
