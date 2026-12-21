/** The order the decks are suggested in, everyday tools first, with names short enough for a tile. */
export const DECK_PATH: ReadonlyArray<{ id: string; name: string }> = [
    { id: 'windows-power', name: 'Windows' },
    { id: 'chromium-browser', name: 'Browser' },
    { id: 'terminal-tmux', name: 'Terminal' },
    { id: 'neovim-lazyvim', name: 'Vim' },
    { id: 'claude-code-shortcuts', name: 'Claude Keys' },
    { id: 'claude-code-concepts', name: 'Claude Code' },
    { id: 'languages-universal', name: 'Languages' },
    { id: 'cs-algo-ds', name: 'Algorithms' },
    { id: 'cs-compilers-memory', name: 'Compilers' },
    { id: 'cs-os-arch', name: 'OS & Data' },
    { id: 'sql-queries', name: 'SQL' },
    { id: 'devops-git', name: 'Git & Docker' },
    { id: 'cloud-k8s', name: 'Cloud & K8s' },
    { id: 'sec-net', name: 'Networking' },
    { id: 'sec-web', name: 'AppSec' },
    { id: 'sec-soc-blue', name: 'Blue Team' },
    { id: 'sec-practice', name: 'Pentest & Law' },
    { id: 'sys-design', name: 'System Design' },
    { id: 'software-design', name: 'OOP & Testing' },
    { id: 'ai-engineering', name: 'AI Engineering' },
    { id: 'workplace-interviews', name: 'Interviews' }
];
