/** Which pictures belong to which deck. */
import type { Kit } from '../sim/kit';
import { AI_SCENES, INTERVIEW_SCENES } from './ai';
import { CLAUDE_SCENES, CLAUDE_SHORTCUT_SCENES } from './claude';
import { CLOUD_SCENES, DEVOPS_SCENES } from './devops';
import { sceneKit, type Scene } from './kit';
import { ALGO_SCENES } from './algos';
import { NETWORK_SCENES } from './network';
import { APPSEC_SCENES, SEC_PRACTICE_SCENES, SOC_SCENES } from './security';
import { DESIGN_SCENES, LANGUAGE_SCENES, SQL_SCENES } from './software';
import { COMPILER_SCENES, OS_SCENES } from './systems';
import { SYSTEM_DESIGN_SCENES } from './sysDesign';
import './scenes.css';

/** By deck id. */
export const SCENES: Record<string, Record<string, Scene>> = {
    'claude-code-shortcuts': CLAUDE_SHORTCUT_SCENES,
    'claude-code-concepts': CLAUDE_SCENES,
    'languages-universal': LANGUAGE_SCENES,
    'cs-algo-ds': ALGO_SCENES,
    'cs-compilers-memory': COMPILER_SCENES,
    'cs-os-arch': OS_SCENES,
    'sql-queries': SQL_SCENES,
    'devops-git': DEVOPS_SCENES,
    'cloud-k8s': CLOUD_SCENES,
    'sec-net': NETWORK_SCENES,
    'sec-web': APPSEC_SCENES,
    'sec-soc-blue': SOC_SCENES,
    'sec-practice': SEC_PRACTICE_SCENES,
    'sys-design': SYSTEM_DESIGN_SCENES,
    'software-design': DESIGN_SCENES,
    'ai-engineering': AI_SCENES,
    'workplace-interviews': INTERVIEW_SCENES
};

export const SCENE_KITS: Record<string, Kit> = Object.fromEntries(
    Object.entries(SCENES).map(([deck, scenes]) => [deck, sceneKit('Animated picture', scenes)])
);
