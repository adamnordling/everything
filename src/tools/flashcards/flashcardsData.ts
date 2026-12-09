import { AI_ENGINEERING_DECK } from './decks/aiEngineeringDeck';
import { ALGOS_NEETCODE_DECK } from './decks/algosNeetcodeDeck';
import { APPSEC_CRYPTO_DECK } from './decks/appSecCryptoDeck';
import { CLAUDE_CODE_DECK, CLAUDE_SHORTCUTS_DECK } from './decks/claudeCodeDeck';
import { CHROMIUM_DECK } from './decks/chromiumDeck';
import { COMPILERS_MEMORY_DECK } from './decks/compilersMemoryDeck';
import { DEVOPS_CLOUD_DECK } from './decks/devopsCloudDeck';
import { INTERVIEWS_DECK } from './decks/interviewsDeck';
import { LANGUAGES_UNIVERSAL_DECK } from './decks/languagesUniversalDeck';
import { LINUX_TERMINAL_DECK } from './decks/linuxTerminalDeck';
import { NETWORKING_IT_DECK } from './decks/networkingItDeck';
import { OS_CONCURRENCY_DB_DECK } from './decks/osConcurrencyDbDeck';
import { SOC_BLUE_TEAM_DECK } from './decks/socBlueTeamDeck';
import { SYSTEM_DESIGN_DECK } from './decks/systemDesignDeck';
import { VIM_DECK } from './decks/vimDeck';
import { WINDOWS_DECK } from './decks/windowsDeck';
import type { FlashcardDeck } from './types';

export const FLASHCARD_DECKS: FlashcardDeck[] = [
    // HOTKEYS & KEYBINDS
    VIM_DECK,
    CHROMIUM_DECK,
    WINDOWS_DECK,
    LINUX_TERMINAL_DECK,

    // AI CODING
    CLAUDE_SHORTCUTS_DECK,
    CLAUDE_CODE_DECK,

    // CS UNDER-THE-HOOD
    COMPILERS_MEMORY_DECK,
    ALGOS_NEETCODE_DECK,
    OS_CONCURRENCY_DB_DECK,

    // LANGUAGES, SYSTEMS & AI
    LANGUAGES_UNIVERSAL_DECK,
    SYSTEM_DESIGN_DECK,
    AI_ENGINEERING_DECK,

    // SECURITY & NETWORKING
    NETWORKING_IT_DECK,
    APPSEC_CRYPTO_DECK,
    SOC_BLUE_TEAM_DECK,

    // DEVOPS, GIT & INTERVIEWS
    DEVOPS_CLOUD_DECK,
    INTERVIEWS_DECK
];
