import { req } from '../../core/dom';
import './commentRemover.css';
import { initCommentStudio } from './commentStudio';
import template from './commentRemoverView.html?raw';

export function initCommentRemover(stage: HTMLElement): void {
    stage.innerHTML = template;
    initCommentStudio(req('#cr-mount', stage));
}
