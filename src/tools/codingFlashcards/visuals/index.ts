/** Draws the picture on a flashcard. Each deck keeps its drawings in a file of its own. */
import type { VisualKind } from '../types';
import { vimScenes, vimDiagrams } from './vimVisuals';
import { windowsScenes } from './windowsVisuals';
import { linuxTerminalScenes, linuxTerminalDiagrams } from './linuxTerminalVisuals';
import { chromiumScenes } from './chromiumVisuals';
import { compilersMemoryDiagrams } from './compilersMemoryVisuals';
import { algosNeetcodeDiagrams } from './algosNeetcodeVisuals';
import { osConcurrencyDbDiagrams } from './osConcurrencyDbVisuals';
import { languagesUniversalDiagrams } from './languagesUniversalVisuals';
import { systemDesignDiagrams } from './systemDesignVisuals';
import { aiEngineeringDiagrams } from './aiEngineeringVisuals';
import { networkingItDiagrams } from './networkingItVisuals';
import { appSecCryptoDiagrams } from './appSecCryptoVisuals';
import { socBlueTeamDiagrams } from './socBlueTeamVisuals';
import { devopsCloudDiagrams } from './devopsCloudVisuals';
import { interviewsDiagrams } from './interviewsVisuals';
import {
    renderCursorLine,
    svgCompare,
    svgGrid4,
    svgKeys,
    svgPipeline,
    svgTriad,
    type Diagram,
    type Scene
} from './shared';

/** Every scene must be here, or this does not compile. */
const SCENES: Record<Scene, (kind: Scene) => string> = {
    ...vimScenes,
    ...windowsScenes,
    ...linuxTerminalScenes,
    ...chromiumScenes
};

/** Every diagram must be here, or this does not compile. */
const DIAGRAMS: Record<Diagram, (kind: Diagram) => string> = {
    ...vimDiagrams,
    ...linuxTerminalDiagrams,
    ...compilersMemoryDiagrams,
    ...algosNeetcodeDiagrams,
    ...osConcurrencyDbDiagrams,
    ...languagesUniversalDiagrams,
    ...systemDesignDiagrams,
    ...aiEngineeringDiagrams,
    ...networkingItDiagrams,
    ...appSecCryptoDiagrams,
    ...socBlueTeamDiagrams,
    ...devopsCloudDiagrams,
    ...interviewsDiagrams
};

export function renderVisual(visual: VisualKind): string {
    switch (visual.type) {
        case 'keys':
            return svgKeys(visual.keys, visual.caption);
        case 'pipeline':
            return svgPipeline(
                visual.steps.map(s => ({ title: s.title, sub: s.sub, color: s.color })),
                visual.label
            );
        case 'triad':
            return svgTriad(visual.items, visual.label);
        case 'grid4':
            return svgGrid4(visual.items, visual.label);
        case 'compare':
            return svgCompare(
                visual.left.title,
                visual.left.lines[0],
                visual.left.lines[1],
                visual.right.title,
                visual.right.lines[0],
                visual.right.lines[1],
                visual.left.color,
                visual.right.color
            );
        default:
            break;
    }
    if (visual.type === 'cursor-line') return renderCursorLine(visual);
    if (visual.type === 'ui-scene') return SCENES[visual.scene](visual.scene);
    return DIAGRAMS[visual.diagram](visual.diagram);
}
