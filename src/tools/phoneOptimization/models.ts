// Every model per make, newest release first. Models that need the same steps share a set of traits.
import type { BrandId } from './data';

/** What a model has that changes the advice. */
export type Trait =
    | 'fold'
    | 'flip'
    | 'spen'
    | 'ai'
    | 'budget'
    | 'gaming'
    | 'chargeLimit'
    | 'actionButton'
    | 'cameraControl'
    | 'alwaysOn'
    | 'homeButton'
    | 'sideTouchId'
    | 'lcd'
    | 'noNight'
    | 'ios16'
    | 'legacy'
    | 'android14'
    | 'noGoogle'
    | 'glyph'
    | 'essentialKey'
    | 'harmony'
    | 'old';

/** What is known about the end of software updates. */
interface Support {
    ended: boolean;
    text: string;
}

export interface Model {
    id: string;
    name: string;
    traits: Trait[];
    support?: Support;
}

/** Model names separated by `|`, followed by what they share. */
type Group = [names: string, traits?: Trait[], support?: Support];

const slug = (name: string): string =>
    name
        .toLowerCase()
        .replace(/\+/g, ' plus')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-$/, '');

const build = (...groups: Group[]): Model[] =>
    groups.flatMap(([names, traits = [], support]) =>
        names.split('|').map(name => ({ id: slug(name), name, traits, ...(support && { support }) }))
    );

const PIXEL_OLD: Support = { ended: true, text: 'This phone no longer gets security updates.' };
const GALAXY_OLD: Support = { ended: true, text: 'This phone no longer gets routine security updates.' };
const GALAXY_REPORTED: Support = {
    ended: true,
    text: 'Reported to be off Samsung’s update list as of 2026. Check Software update for your latest patch date.'
};
const IOS_OLD: Support = { ended: true, text: 'No new iOS versions: at most occasional security fixes.' };

export const MODELS: Record<BrandId, Model[]> = {
    samsung: build(
        ['Galaxy Z Fold8 Ultra|Galaxy Z Fold8', ['fold', 'ai']],
        ['Galaxy Z Flip8', ['flip', 'ai']],
        ['Galaxy A57|Galaxy A37'],
        ['Galaxy S26 Ultra', ['spen', 'ai']],
        ['Galaxy S26+|Galaxy S26|Galaxy S25 FE', ['ai']],
        ['Galaxy A17', ['budget']],
        ['Galaxy Z Fold7', ['fold', 'ai']],
        ['Galaxy Z Flip7|Galaxy Z Flip7 FE', ['flip', 'ai']],
        ['Galaxy S25 Edge', ['ai']],
        ['Galaxy A56|Galaxy A36'],
        ['Galaxy A26', ['budget']],
        ['Galaxy S25 Ultra', ['spen', 'ai']],
        ['Galaxy S25+|Galaxy S25', ['ai']],
        ['Galaxy A16', ['budget']],
        ['Galaxy S24 FE', ['ai']],
        ['Galaxy Z Fold6', ['fold', 'ai']],
        ['Galaxy Z Flip6', ['flip', 'ai']],
        ['Galaxy A55|Galaxy A35'],
        ['Galaxy S24 Ultra', ['spen', 'ai']],
        ['Galaxy S24+|Galaxy S24', ['ai']],
        ['Galaxy A15', ['budget']],
        ['Galaxy S23 FE', ['ai']],
        ['Galaxy Z Fold5', ['fold', 'ai']],
        ['Galaxy Z Flip5', ['flip', 'ai']],
        ['Galaxy A54|Galaxy A34'],
        ['Galaxy A14', ['budget']],
        ['Galaxy S23 Ultra', ['spen', 'ai']],
        ['Galaxy S23+|Galaxy S23', ['ai']],
        ['Galaxy Z Fold4', ['fold']],
        ['Galaxy Z Flip4', ['flip']],
        ['Galaxy A53|Galaxy A33', ['old']],
        ['Galaxy S22 Ultra', ['spen', 'ai']],
        ['Galaxy S22+|Galaxy S22', ['ai']],
        ['Galaxy S21 FE', ['old']],
        ['Galaxy Z Fold3', ['fold', 'old'], GALAXY_REPORTED],
        ['Galaxy Z Flip3', ['flip', 'old'], GALAXY_REPORTED],
        ['Galaxy A52s|Galaxy A52', ['old'], GALAXY_REPORTED],
        ['Galaxy S21 Ultra', ['spen', 'old'], GALAXY_OLD],
        ['Galaxy S21+|Galaxy S21', ['old'], GALAXY_OLD],
        ['Galaxy S20 FE', ['old', 'legacy'], GALAXY_OLD],
        ['Galaxy Note20 Ultra|Galaxy Note20', ['spen', 'old', 'legacy'], GALAXY_OLD],
        ['Galaxy S20 Ultra|Galaxy S20+|Galaxy S20', ['old', 'legacy'], GALAXY_OLD],
        ['Galaxy Note10+|Galaxy Note10', ['spen', 'old', 'legacy'], GALAXY_OLD],
        ['Galaxy S10+|Galaxy S10', ['old', 'legacy'], GALAXY_OLD]
    ),
    pixel: build(
        ['Pixel 11 Pro Fold', ['fold', 'ai', 'chargeLimit']],
        ['Pixel 11 Pro XL|Pixel 11 Pro|Pixel 11|Pixel 10a', ['ai', 'chargeLimit']],
        ['Pixel 10 Pro Fold', ['fold', 'ai', 'chargeLimit']],
        ['Pixel 10 Pro XL|Pixel 10 Pro|Pixel 10|Pixel 9a', ['ai', 'chargeLimit']],
        ['Pixel 9 Pro Fold', ['fold', 'ai', 'chargeLimit']],
        ['Pixel 9 Pro XL|Pixel 9 Pro|Pixel 9|Pixel 8a|Pixel 8 Pro|Pixel 8', ['ai', 'chargeLimit']],
        ['Pixel Fold', ['fold', 'chargeLimit']],
        ['Pixel 7a', ['chargeLimit'], { ended: false, text: 'Updates run to about May 2028.' }],
        ['Pixel 7 Pro|Pixel 7', ['chargeLimit'], { ended: false, text: 'Updates run to October 2027.' }],
        ['Pixel 6a', ['chargeLimit'], { ended: false, text: 'Updates end in July 2027.' }],
        ['Pixel 6 Pro|Pixel 6', ['old'], { ended: true, text: 'Updates ended in October 2026.' }],
        ['Pixel 5a|Pixel 5|Pixel 4a|Pixel 4', ['old', 'android14'], PIXEL_OLD]
    ),
    iphone: build(
        ['iPhone Duo', ['fold', 'ai', 'chargeLimit', 'sideTouchId', 'cameraControl', 'alwaysOn']],
        ['iPhone 18 Pro Max|iPhone 18 Pro', ['ai', 'chargeLimit', 'actionButton', 'cameraControl', 'alwaysOn']],
        ['iPhone 17e', ['ai', 'chargeLimit', 'actionButton']],
        [
            'iPhone Air|iPhone 17 Pro Max|iPhone 17 Pro|iPhone 17',
            ['ai', 'chargeLimit', 'actionButton', 'cameraControl', 'alwaysOn']
        ],
        ['iPhone 16e', ['ai', 'chargeLimit', 'actionButton']],
        ['iPhone 16 Pro Max|iPhone 16 Pro', ['ai', 'chargeLimit', 'actionButton', 'cameraControl', 'alwaysOn']],
        ['iPhone 16 Plus|iPhone 16', ['ai', 'chargeLimit', 'actionButton', 'cameraControl']],
        ['iPhone 15 Pro Max|iPhone 15 Pro', ['ai', 'chargeLimit', 'actionButton', 'alwaysOn']],
        ['iPhone 15 Plus|iPhone 15', ['chargeLimit']],
        ['iPhone 14 Pro Max|iPhone 14 Pro', ['alwaysOn']],
        ['iPhone 14 Plus|iPhone 14'],
        ['iPhone SE (3rd generation)', ['homeButton', 'lcd', 'noNight']],
        ['iPhone 13 Pro Max|iPhone 13 Pro|iPhone 13|iPhone 13 mini'],
        ['iPhone 12 Pro Max|iPhone 12 mini|iPhone 12 Pro|iPhone 12', ['old']],
        ['iPhone SE (2nd generation)', ['homeButton', 'lcd', 'noNight', 'old']],
        ['iPhone 11 Pro Max|iPhone 11 Pro', ['old']],
        ['iPhone 11', ['lcd', 'old']],
        ['iPhone XR', ['lcd', 'noNight', 'old'], IOS_OLD],
        ['iPhone XS Max|iPhone XS', ['noNight', 'old'], IOS_OLD],
        ['iPhone X', ['noNight', 'ios16', 'old'], IOS_OLD],
        ['iPhone 8 Plus|iPhone 8', ['homeButton', 'lcd', 'noNight', 'ios16', 'old'], IOS_OLD]
    ),
    xiaomi: build(
        ['Xiaomi 17 Ultra|Xiaomi 17|POCO F8 Ultra', ['ai']],
        ['POCO F8 Pro', ['ai', 'gaming']],
        ['Redmi Note 15 Pro+|Redmi Note 15'],
        ['Xiaomi 15T Pro|Xiaomi 15T', ['ai']],
        ['Redmi 15', ['budget']],
        ['POCO F7', ['gaming']],
        ['Xiaomi 15 Ultra|Xiaomi 15', ['ai']],
        ['POCO X7 Pro|POCO X7|Redmi Note 14 Pro+|Redmi Note 14'],
        ['Xiaomi MIX Flip', ['flip', 'ai']],
        ['Xiaomi 14T Pro|Xiaomi 14T', ['ai']],
        ['POCO F6', ['gaming']],
        ['Xiaomi 14 Ultra|Xiaomi 14', ['ai']],
        ['Redmi Note 13'],
        ['Redmi 13C', ['budget']],
        ['Xiaomi 13T|POCO F5|Xiaomi 13'],
        ['Redmi Note 12|Xiaomi 12|Redmi Note 11', ['old']]
    ),
    oneplus: build(
        ['OnePlus 15R|OnePlus 15', ['ai']],
        ['OnePlus Nord 5|OnePlus Nord CE5'],
        ['OnePlus 13R|OnePlus 13', ['ai']],
        ['OnePlus Nord 4|OnePlus 12R|OnePlus 12'],
        ['OnePlus Open', ['fold']],
        ['OnePlus Nord 3|OnePlus 11'],
        ['OnePlus 10T|OnePlus 10 Pro|OnePlus 9 Pro|OnePlus 9|OnePlus 8T', ['old']]
    ),
    oppo: build(
        ['OPPO Reno15|realme GT 8 Pro|OPPO Find X9 Pro|OPPO Find X9', ['ai']],
        ['OPPO A5', ['budget']],
        ['OPPO Find N5', ['fold', 'ai']],
        ['OPPO Find X8 Pro|OPPO Find X8|realme GT 7 Pro', ['ai']],
        ['OPPO Reno14|OPPO Reno13|OPPO Reno12'],
        ['OPPO Find N3 Flip', ['flip']],
        ['OPPO Find N3', ['fold']],
        ['OPPO Reno11'],
        ['OPPO Find X5 Pro', ['old']]
    ),
    vivo: build(
        ['vivo X300 Pro|vivo X300', ['ai']],
        ['iQOO 15', ['gaming']],
        ['vivo V60'],
        ['vivo X Fold5', ['fold', 'ai']],
        ['vivo X200 Pro|vivo X200', ['ai']],
        ['iQOO 13', ['gaming']],
        ['vivo V50|vivo V40'],
        ['vivo X Fold3 Pro', ['fold']],
        ['iQOO 12', ['gaming']],
        ['vivo X100 Pro|vivo V30']
    ),
    motorola: build(
        ['razr ultra 2026|razr 2026', ['flip', 'ai']],
        ['edge 2026'],
        ['moto g stylus 2026|moto g power 2026', ['budget']],
        ['razr ultra 2025|razr 2025', ['flip', 'ai']],
        ['edge 60 pro|edge 60'],
        ['moto g 2025', ['budget']],
        ['razr 50 ultra|razr 50', ['flip', 'ai']],
        ['edge 50 ultra|edge 50 pro'],
        ['moto g84', ['budget']],
        ['razr 40 ultra', ['flip']],
        ['edge 40']
    ),
    nothing: build(
        ['Phone (4a) Pro|Phone (4a)', ['glyph', 'essentialKey']],
        ['Phone (3)', ['glyph', 'essentialKey', 'ai']],
        ['CMF Phone 2 Pro', ['budget', 'essentialKey']],
        ['Phone (3a) Pro|Phone (3a)', ['glyph', 'essentialKey']],
        ['Phone (2a) Plus', ['glyph']],
        ['CMF Phone 1', ['budget']],
        ['Phone (2a)|Phone (2)|Phone (1)', ['glyph']]
    ),
    honor: build(
        ['HONOR Magic8 Pro', ['ai']],
        ['HONOR Magic V5', ['fold', 'ai']],
        ['HONOR 400 Pro|HONOR 400'],
        ['HONOR Magic7 Pro', ['ai']],
        ['HONOR Magic V3', ['fold', 'ai']],
        ['HONOR 200'],
        ['HONOR Magic6 Pro', ['ai']],
        ['HONOR X8 series', ['budget']]
    ),
    huawei: build(
        ['Mate 80|Pura 80|Mate 70', ['harmony']],
        ['Pura 70|Mate 60 Pro|nova 12|P60 Pro|Mate 50|P50|P40', ['noGoogle']],
        ['P30 Pro|Mate 20', ['old']]
    ),
    sony: build(
        ['Xperia 1 VII'],
        ['Xperia 10 VII', ['budget']],
        ['Xperia 1 VI'],
        ['Xperia 10 VI', ['budget']],
        ['Xperia 1 V|Xperia 5 V'],
        ['Xperia 10 V', ['budget']],
        ['Xperia 1 IV|Xperia 5 IV', ['old']]
    ),
    asus: build(
        ['Zenfone 12 Ultra'],
        ['ROG Phone 9 Pro|ROG Phone 9', ['gaming']],
        ['Zenfone 11 Ultra'],
        ['ROG Phone 8', ['gaming']],
        ['Zenfone 10'],
        ['ROG Phone 7', ['gaming']],
        ['Zenfone 9|ROG Phone 6', ['old']]
    ),
    fairphone: build(['Fairphone (Gen. 6)|Fairphone 5|Fairphone 4'], ['Fairphone 3+', ['old']]),
    android: []
};
