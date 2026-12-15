/** Ways to earn money online and how it reaches a Swedish bank account. A guide, not tax advice. */

export type Reality = 'yes' | 'maybe' | 'no';

export interface Step {
    title: string;
    text: string;
}

export interface Question {
    question: string;
    answer: string;
    url?: string;
}

export interface Method {
    name: string;
    reality: Reality;
    /** One line on what it is. */
    summary: string;
    /** What people honestly make. */
    earnings: string;
    cost: string;
    tools: readonly string[];
    howItWorks: readonly string[];
    /** How the money gets from the platform to the bank. */
    payout: string;
    watchOut: readonly string[];
}

export const REALITY_LABELS: Record<Reality, string> = { yes: 'Real', maybe: 'Slow or crowded', no: 'Mostly hype' };

export const PROCESS: readonly Step[] = [
    {
        title: 'Earn it on a platform',
        text: 'YouTube, Fiverr, Etsy and the like hold your money in an account with them until it passes their payout minimum. Nothing is in your bank yet.'
    },
    {
        title: 'Set up how you get paid',
        text: 'Platforms pay out to a bank account, PayPal, Stripe or Wise. Add your tax details (YouTube and Google AdSense ask for them) or the platform may withhold tax from foreign viewers before paying you.'
    },
    {
        title: 'Decide: hobby or business',
        text: 'A one-off sale of your own used things is usually not income. Doing it again and again to make a profit is a business, and so is a channel or shop you run for money. Hobby income is still taxable.'
    },
    {
        title: 'Register with Skatteverket',
        text: 'The simplest way to run a business alone is an enskild firma. Registering is free and gives you F-skatt (a business tax status). Without it, companies that pay you must withhold tax and pay fees on top.'
    },
    {
        title: 'Keep every receipt and record',
        text: 'Save invoices, payout statements and receipts for the tools you pay for. Bookkeeping is required for a business, and you need the records to claim deductions.'
    },
    {
        title: 'Check if you must charge moms (VAT)',
        text: 'Small businesses with a yearly turnover below 120 000 kr can be exempt from VAT. Above that you register for moms and report it. Selling to customers in other countries has its own VAT rules, so read up before you sell abroad.'
    },
    {
        title: 'Pay tax along the way',
        text: 'With F-skatt nobody withholds tax for you. You pay a preliminary tax (and fees on the profit) to Skatteverket each month, based on what you expect to earn.'
    },
    {
        title: 'File your tax return',
        text: 'Each spring you file the Income Tax Return with a NE-bilaga: income minus costs gives your profit. Your profit is taxed like salary, plus egenavgifter (about 29 % at most) that pay for your pension and sickness cover. What you paid in advance is deducted.'
    },
    {
        title: 'What you keep is yours',
        text: 'Move what is left after tax and the money you set aside for the next bills into your own account. Saving a share of every payout for tax is the habit that stops a big bill in spring.'
    }
];

export const QUESTIONS: readonly Question[] = [
    {
        question: 'Do I pay tax on money I make online?',
        answer: 'Yes. In Sweden income is taxable wherever it comes from, even a few hundred kronor and even when a foreign platform pays you. Selling your own used belongings is the main exception: it is not taxed unless you do it to make a business of it.'
    },
    {
        question: 'Enskild firma or aktiebolag?',
        answer: 'Enskild firma is free, quick and fine to start with: you and the business are the same person, and you are personally responsible for debts. An aktiebolag costs about 25 000 kr in share capital to start and needs more paperwork. It makes sense once profits are high or the risk is.',
        url: 'https://www.verksamt.se'
    },
    {
        question: 'What is F-skatt and do I need it?',
        answer: 'F-skatt shows that you pay your own tax. If you invoice companies you almost always need it, and it takes Skatteverket a few weeks to approve. Platforms that pay you directly may not ask, but you still owe the tax.'
    },
    {
        question: 'What are egenavgifter?',
        answer: 'The fees a self-employed person pays instead of the employer. They are about 29 % of your profit and build your pension and sickness benefit. They come on top of income tax, so a business profit is taxed more than the same amount as salary.'
    },
    {
        question: 'What can I deduct?',
        answer: 'Costs that the business really has: software, editing tools, stock footage, a part of your phone and internet, ads, fees to the platform. Keep the receipt. Costs for your private life do not count, and a computer used for both is split.'
    },
    {
        question: 'Do I need to charge moms?',
        answer: 'Not while your turnover stays below 120 000 kr a year, if you are exempt. Above that, you must register, add VAT to what you sell at the right rate, and report it. Platforms like Gumroad and Lemon Squeezy handle VAT for digital products on your behalf.',
        url: 'https://www.skatteverket.se/foretag/moms'
    },
    {
        question: 'Does Skatteverket know about my payouts?',
        answer: 'Increasingly, yes. Platforms in the EU must report what sellers earn, and banks report what comes in. Treat every payout as something Skatteverket can see, and declare all of it.'
    },
    {
        question: 'I earn from a job and online. Do I need a business?',
        answer: 'You can have both. The job is taxed as before, and the online income is a business with its own profit, taxed on top. Start with a small amount: you can keep your F-skatt registered even if the income is small.'
    }
];

export const METHODS: readonly Method[] = [
    {
        name: 'Faceless YouTube and Shorts',
        reality: 'maybe',
        summary:
            'Channels with no host on camera: stock clips, screen recordings or AI visuals with a voice-over. The common version posts many short videos a day.',
        earnings:
            'Slow. The Partner Programme needs 1 000 subscribers and 4 000 watch hours, or 10 million Shorts views in 90 days. Shorts pay a small part of what long videos pay per view, so most channels earn little.',
        cost: 'Free to start. Tools run from 0 to a few hundred kronor a month.',
        tools: [
            'ChatGPT or Claude for scripts and ideas',
            'ElevenLabs for voices',
            'CapCut or DaVinci Resolve for editing',
            'Pexels and Pixabay for free stock clips',
            'Canva for thumbnails',
            'vidIQ or TubeBuddy for topic research'
        ],
        howItWorks: [
            'Pick one niche with steady interest and a lot of possible topics.',
            'Write a script, record the voice, add clips and captions, then post.',
            'Study which videos hold viewers and make more like them.',
            'Join the Partner Programme when you qualify and fill in your tax information in AdSense.'
        ],
        payout:
            'AdSense pays by bank transfer once your balance reaches the payout limit (about 100 USD). Brand deals and affiliate links are paid by the brand directly, and that is a separate income to declare.',
        watchOut: [
            'YouTube demonetises mass-produced, repetitive or reused content. Spamming near-identical videos is the way to lose a channel.',
            'Do not use music, clips or voices you do not have the right to use. Copyright claims take the money.',
            'Label realistic AI content as YouTube requires.',
            'Most course sellers earn more from the course than from the channel.'
        ]
    },
    {
        name: 'Freelancing',
        reality: 'yes',
        summary: 'Sell a skill by the job: writing, editing, design, translation, programming, voice work, support.',
        earnings: 'The fastest of these to start earning. Pay depends on skill and ranges from small gigs to a full salary.',
        cost: 'Free. Platforms keep a share, for example about 20 % on Fiverr.',
        tools: ['Fiverr', 'Upwork', 'Malt', 'LinkedIn', 'A simple portfolio page'],
        howItWorks: [
            'Pick one clear service and show 3 to 5 samples.',
            'Reach out to clients or list your service on a platform.',
            'Deliver, ask for a review, and raise your price as the reviews come.'
        ],
        payout:
            'The platform pays out to PayPal, Wise or the bank after the job clears. Direct clients pay on an invoice you write yourself, which needs F-skatt and, above the limit, moms.',
        watchOut: [
            'Never work outside the platform with someone who wants you to pay first.',
            'Invoices to clients in other EU countries follow special VAT rules.',
            'Regular client work often means you must be registered as a business.'
        ]
    },
    {
        name: 'Digital products',
        reality: 'maybe',
        summary: 'Make something once and sell it many times: templates, presets, planners, guides, small tools.',
        earnings:
            'Most products sell little. A few with a clear audience pay well over time. Your earnings depend on having an audience to sell to.',
        cost: 'Almost free: your time, and design tools such as Canva.',
        tools: ['Gumroad', 'Lemon Squeezy', 'Payhip', 'Etsy', 'Notion', 'Canva'],
        howItWorks: [
            'Solve one small problem for a group you already know.',
            'Build the product, write a plain page that says what it does, and list it.',
            'Bring people in with short videos, posts or search.'
        ],
        payout:
            'Gumroad and Lemon Squeezy act as the seller of record: they collect and pay the VAT, and pay you the rest by bank or PayPal. You still report your income.',
        watchOut: [
            'Do not resell other people’s templates or AI output you cannot show you own.',
            'No audience means no sales, however good it is.'
        ]
    },
    {
        name: 'Print on demand',
        reality: 'maybe',
        summary: 'Put designs on shirts, mugs or posters. A partner prints and ships each order, so you hold no stock.',
        earnings: 'Margins are thin and the niches are crowded. A few shops do well; many sell nothing.',
        cost: 'Free to list. You pay the print cost when something sells.',
        tools: ['Printful', 'Printify', 'Etsy', 'Redbubble', 'Canva'],
        howItWorks: [
            'Find a niche with passionate buyers, such as a hobby or profession.',
            'Make designs, add them to products and write good titles for search.',
            'Test several designs and keep what sells.'
        ],
        payout:
            'The sale price minus the print cost lands in Etsy Payments, PayPal or your shop, and is paid on to your bank.',
        watchOut: [
            'Do not use logos, characters or quotes you do not own: shops are taken down for it.',
            'Selling to EU customers brings VAT rules and shipping costs.'
        ]
    },
    {
        name: 'Affiliate marketing and blogs',
        reality: 'maybe',
        summary: 'Recommend products with a tracked link and earn a commission when someone buys.',
        earnings: 'It takes months for search traffic to build. Then it pays slowly and steadily, if the content stays useful.',
        cost: 'A domain and hosting, or free on social media.',
        tools: ['Adtraction', 'Awin', 'Amazon Associates', 'Google Search Console', 'WordPress'],
        howItWorks: [
            'Write honest guides, reviews and comparisons on one subject.',
            'Join an affiliate network and apply to the shops you actually recommend.',
            'Place your links where a reader is ready to decide.'
        ],
        payout:
            'The network collects the commission and pays you monthly, once you pass its minimum. It counts as business income.',
        watchOut: [
            'Swedish law requires ads to be clearly marked. Say that a link is a paid one.',
            'Networks cancel commissions on returns.'
        ]
    },
    {
        name: 'Reselling',
        reality: 'yes',
        summary: 'Buy cheap, sell for more: thrifted clothes, electronics, tickets, collectables.',
        earnings: 'Small but real per item. It needs time for sourcing, photos, packing and posting.',
        cost: 'The stock you buy.',
        tools: ['Vinted', 'Tradera', 'Blocket', 'eBay'],
        howItWorks: [
            'Learn what sells for more than it costs, using sold listings.',
            'Buy it, photograph it well, write an honest description.',
            'Ship fast and keep your ratings high.'
        ],
        payout: 'The marketplace pays your balance to your bank account.',
        watchOut: [
            'Selling what you used yourself is one thing. Buying to resell at a profit is a business and is taxed as one.',
            'Marketplaces report sellers to Skatteverket.'
        ]
    },
    {
        name: 'UGC creator',
        reality: 'yes',
        summary: 'Brands pay for short videos in a customer’s voice, filmed on a phone and posted on their own channels.',
        earnings: 'Per video, often a few hundred kronor to start. It is paid work, not a wait for views.',
        cost: 'A phone, good light and a quiet room.',
        tools: ['Billo', 'Insense', 'Collabstr', 'CapCut'],
        howItWorks: [
            'Film 2 or 3 sample videos of products you already use.',
            'Apply on a marketplace or pitch brands directly.',
            'Follow the brief, deliver on time and ask for more work.'
        ],
        payout:
            'The marketplace pays after the brand accepts the video. Direct deals are invoiced by you, which needs a business.',
        watchOut: ['Check who owns the videos and how long the brand may use them.']
    },
    {
        name: 'Newsletters and memberships',
        reality: 'maybe',
        summary: 'Readers or fans pay a monthly fee for what you write, make or teach.',
        earnings: 'Takes a loyal audience first. A few hundred paying readers can add up, but most take a year or more to get there.',
        cost: 'Free to start. The platform keeps a share.',
        tools: ['Substack', 'Patreon', 'Ghost', 'Buy Me a Coffee'],
        howItWorks: [
            'Publish for free on a regular schedule until readers ask for more.',
            'Add a paid tier with something extra.',
            'Keep the free posts coming so that new readers find you.'
        ],
        payout: 'Payments run through Stripe or PayPal to your bank, monthly after the platform’s cut.',
        watchOut: ['Sweden treats this as business income from the first krona.']
    }
];

/** Things sold as easy money that mostly are not. */
export const HYPE: readonly Question[] = [
    {
        question: 'Dropshipping',
        answer: 'It does work for a few, but the market is crowded, ad costs are high and refunds and slow shipping eat the profit. Most people lose the money they put into ads.'
    },
    {
        question: '"AI makes money for you while you sleep"',
        answer: 'The tools are real, but when anyone can post a hundred AI videos or products a day the market floods, and platforms act against low-effort mass content. Use AI to save time, not to replace judgment.'
    },
    {
        question: 'Trading bots and signal groups',
        answer: 'If a bot reliably made money, it would not be sold to you for a monthly fee. Treat guaranteed returns as a warning sign.'
    },
    {
        question: 'Paying to start (courses, "mentors", job fees)',
        answer: 'Real freelance and gig platforms do not charge you to get paid. Be wary of anyone whose main income is selling the method.'
    },
    {
        question: 'Survey and tiny-task apps',
        answer: 'They pay cents per hour and take a long time to reach any payout. They are not worth it as an income.'
    }
];
