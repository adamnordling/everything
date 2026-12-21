import type { FlashcardDeck } from '../types';
import { card } from './card';

export const SOFTWARE_DESIGN_DECK: FlashcardDeck = {
    id: 'software-design',
    category: 'languages',
    categoryLabel: 'Languages & Web',
    title: 'OOP, Patterns, Testing & Teamwork',
    subtitle: 'The design and process questions of a developer interview',
    cards: [
        card(
            'software-design-1',
            'OOP',
            'The four pillars of object orientation',
            'Encapsulation (hide state behind behaviour), abstraction (expose what, not how), inheritance (reuse an is-a relation), polymorphism (one call, many implementations).',
            ['Hide', 'Abstract', 'Vary']
        ),
        card(
            'software-design-2',
            'SOLID',
            'What does SOLID stand for?',
            'Single responsibility, Open/closed, Liskov substitution, Interface segregation, Dependency inversion.',
            ['S', 'O', 'L', 'I', 'D']
        ),
        card(
            'software-design-3',
            'SOLID',
            'Give an example of breaking Liskov substitution',
            'A Square that extends Rectangle: code setting width and height separately gets wrong results. A subtype must work wherever its base type is expected.',
            ['Base', 'Subtype', 'Surprise']
        ),
        card(
            'software-design-4',
            'Patterns',
            'Strategy pattern: when do you use it?',
            'When one step has interchangeable algorithms, such as payment methods. Pass the behaviour in instead of branching on a type.',
            ['Context', 'Interface', 'Strategy']
        ),
        card(
            'software-design-5',
            'Patterns',
            'Factory vs Builder vs Singleton',
            'Factory: chooses which class to create. Builder: assembles a complex object step by step. Singleton: one shared instance, often hidden global state that hurts testing.',
            ['Choose', 'Assemble', 'Share']
        ),
        card(
            'software-design-6',
            'Patterns',
            'Observer vs Adapter vs Decorator',
            'Observer: subscribers are told of changes. Adapter: makes one interface fit another. Decorator: wraps an object to add behaviour with the same interface.',
            ['Notify', 'Fit', 'Wrap']
        ),
        card(
            'software-design-7',
            'Design',
            'Coupling vs cohesion',
            'Coupling: how much modules depend on each other (keep low). Cohesion: how well the parts of one module belong together (keep high).',
            ['Low coupling', 'High cohesion']
        ),
        card(
            'software-design-8',
            'Testing',
            'What is test driven development?',
            'Write a failing test, write the least code that passes it, then refactor. Red, green, refactor.',
            ['Red', 'Green', 'Refactor']
        ),
        card(
            'software-design-9',
            'Testing',
            'What is worth testing, and why is 100% coverage not the goal?',
            'Test behaviour, edge cases and what would hurt if it broke. Coverage shows what ran, not whether the assertions would catch a bug.',
            ['Behaviour', 'Edges', 'Risk']
        ),
        card(
            'software-design-10',
            'Process',
            'Scrum vs Kanban',
            'Scrum: fixed sprints, set roles and ceremonies, a committed goal. Kanban: continuous flow with limits on work in progress.',
            ['Sprint', 'Flow', 'Limit']
        ),
        card(
            'software-design-11',
            'Process',
            'What does a CI/CD pipeline do, step by step?',
            'On each push: install, lint and type check, test, build an artifact, scan it, deploy to staging, then release to production with a way to roll back.',
            ['Test', 'Build', 'Deploy']
        ),
        card(
            'software-design-12',
            'Design',
            'What is technical debt and how do you argue for paying it off?',
            'A shortcut that makes later changes slower or riskier. Argue with its cost: bugs, lead time, incidents. Pay it off in small steps alongside features.',
            ['Shortcut', 'Interest', 'Repay']
        )
    ]
};
