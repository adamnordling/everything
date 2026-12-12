/**
 * Trusted Types: the browser passes every string headed for `innerHTML` and the like through this policy.
 * It refuses what the CSP already forbids, as a second lock in case that header is ever lost or loosened.
 */

interface PolicyRules {
    createHTML: (input: string, type: string, sink: string) => string;
    createScriptURL: (input: string) => string;
}

interface PolicyFactory {
    createPolicy: (name: 'default', rules: PolicyRules) => unknown;
}

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/';

const SCRIPT = /<script\b/i;
const HANDLER = /<[a-z][^<>]*\son[a-z]+\s*=/i;
const SCRIPT_URL = /<[a-z][^<>]*\s(?:href|src|action|formaction)\s*=\s*["']?\s*javascript:/i;

function createHTML(input: string, _type: string, sink: string): string {
    // DOMParser builds a detached document where nothing runs; the SVG and CSP tools need to read scripts there
    if (sink.startsWith('DOMParser')) return input;
    // Quoted values are emptied so their text is not mistaken for an attribute
    if (SCRIPT.test(input) || SCRIPT_URL.test(input) || HANDLER.test(input.replace(/"[^"<>]*"/g, '""'))) {
        throw new TypeError(`Blocked unsafe HTML for ${sink}`);
    }
    return input;
}

/** Workers and the map library are the only scripts loaded by address. */
function createScriptURL(input: string): string {
    if (new URL(input, location.href).origin === location.origin || input.startsWith(LEAFLET)) return input;
    throw new TypeError(`Blocked script from ${input}`);
}

/** Each window has its own policy, so frames the site writes into need one too. */
export function installTrustedTypes(target: Window): void {
    const factory = (target as unknown as { trustedTypes?: PolicyFactory }).trustedTypes;
    try {
        factory?.createPolicy('default', { createHTML, createScriptURL });
    } catch (err) {
        console.warn('Trusted Types policy was not created:', err);
    }
}

installTrustedTypes(window);
