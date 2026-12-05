import type { FlashcardDeck } from '../types';

export const DEVOPS_CLOUD_DECK: FlashcardDeck = {
    id: 'devops-git',
    category: 'devops',
    categoryLabel: 'DevOps, Git & Interviews',
    title: 'Git Internals, Docker & CI/CD',
    subtitle: 'Git object graph, rebase/bisect/reflog, Linux namespaces/cgroups, WSLC & deployments',
    cards: [
        {
            id: 'do-1',
            topic: 'Git Internals',
            prompt: "What are Git's 4 core internal objects inside `.git/objects`?",
            answer: '1. **Blob** (file contents, no filename) · 2. **Tree** (directory listing pointing to blobs/trees) · 3. **Commit** (snapshot tree + parent commit + author/msg) · 4. **Tag**. Branches are just 41-byte pointers!',
            visual: { type: 'diagram', diagram: 'git-objects' }
        },
        {
            id: 'do-2',
            topic: 'Git',
            prompt: '`git reset --soft` vs `--mixed` (default) vs `--hard`',
            answer: '`--soft`: moves HEAD only (keeps changes STAGED). `--mixed`: moves HEAD + unstages (keeps changes in working dir). `--hard`: resets HEAD, staging AND discards uncommitted working edits.',
            visual: { type: 'diagram', diagram: 'git-reset-modes' }
        },
        {
            id: 'do-3',
            topic: 'Git',
            prompt: 'Recover lost commits after a bad `reset --hard` or `rebase`',
            answer: 'git reflog  ➔  git checkout -b rescue <hash>',
            hint: 'Reflog records every local HEAD movement for ~30–90 days',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'git-reflog' }
        },
        {
            id: 'do-4',
            topic: 'Git',
            prompt: 'Safely undo a pushed commit on `main` without rewriting shared history',
            answer: 'git revert <commit-hash>',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'git-revert' }
        },
        {
            id: 'do-5',
            topic: 'Git',
            prompt: '`git merge` vs `git rebase` (and the Golden Rule of Rebasing)',
            answer: 'Merge creates a merge commit preserving branch topology. Rebase replays your commits cleanly onto the target tip. Golden Rule: NEVER rebase a shared branch others already pulled.',
            visual: { type: 'diagram', diagram: 'git-rebase' }
        },
        {
            id: 'do-6',
            topic: 'Git',
            prompt: 'How do you find the exact commit that introduced a bug across 500 commits in ~9 steps?',
            answer: 'git bisect start  ➔  git bisect bad  ➔  git bisect good <old-hash>',
            hint: 'Binary searches commit history (even automatically with `git bisect run npm test`)',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'git-bisect' }
        },
        {
            id: 'do-7',
            topic: 'Git',
            prompt: 'Copy one specific bugfix commit from another branch onto yours',
            answer: 'git cherry-pick <hash>',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'git-cherry' }
        },
        {
            id: 'do-8',
            topic: 'Git',
            prompt: '`git fetch` vs `git pull` (and why `pull --rebase` prevents noisy merge bubbles)',
            answer: '`fetch` downloads remote refs without touching your branch. `pull` = `fetch` + `merge` (or `rebase` if configured—keeping commit history clean and linear).',
            visual: { type: 'diagram', diagram: 'git-rebase' }
        },
        {
            id: 'do-9',
            topic: 'Containers',
            prompt: 'Container vs Virtual Machine: what Linux kernel features actually isolate a container?',
            answer: 'VMs virtualize full hardware + guest OS kernel. Containers share the host Linux kernel using **Namespaces** (isolates PID, net, mount, user) + **cgroups** (caps CPU/RAM) + OverlayFS.',
            visual: { type: 'diagram', diagram: 'container-ns-cgroups' }
        },
        {
            id: 'do-10',
            topic: 'Containers',
            prompt: 'Why use Multi-Stage `Dockerfile` builds (`AS builder`) + Distroless/Alpine runtime?',
            answer: 'Compiles source in a heavy SDK image, then copies ONLY the built binary/bundle into a tiny runtime stage—cutting size by 80–95% and stripping compilers/shells from attackers.',
            visual: { type: 'diagram', diagram: 'multistage' }
        },
        {
            id: 'do-11',
            topic: 'Containers',
            prompt: 'Docker Layer Caching: why copy `package.json` and run `npm ci` BEFORE `COPY . .`?',
            answer: 'Docker invalidates every layer AFTER the first changed instruction. Copying `package.json` first caches `node_modules` across source code edits unless dependencies actually change.',
            visual: { type: 'diagram', diagram: 'multistage' }
        },
        {
            id: 'do-12',
            topic: 'Containers',
            prompt: '`CMD` vs `ENTRYPOINT` in a Dockerfile (and exec form `["app"]` vs shell form)',
            answer: '`ENTRYPOINT` sets the fixed executable; `CMD` provides default args. Always use JSON exec form (`["node", "app.js"]`) so PID 1 receives `SIGTERM` directly instead of `/bin/sh` swallowing it.',
            visual: { type: 'diagram', diagram: 'cmd-entry' }
        },
        {
            id: 'do-13',
            topic: 'WSLC',
            prompt: 'Build & run a container natively on Windows without Docker Desktop using `wslc`',
            answer: 'wslc build -t app:dev .  &  wslc run -d --rm -p 8080:80 app:dev',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'wslc-run' }
        },
        {
            id: 'do-14',
            topic: 'WSLC',
            prompt: 'WSLC bind mount & memory flag quirks vs Docker CLI',
            answer: 'Use forward slashes (`-v C:/src:/app`) and uppercase memory units (`-m 512M`).',
            visual: { type: 'diagram', diagram: 'wslc-mount' }
        },
        {
            id: 'do-15',
            topic: 'Deployments',
            prompt: 'Rolling Update vs **Blue-Green** vs **Canary** Deployment',
            answer: 'Rolling: replaces pods gradually. Blue-Green: spins up full v2 stack and flips LB router (instant rollback, 2x infra cost). Canary: shifts 1%->5%->25% live traffic to v2 while watching error metrics.',
            visual: { type: 'diagram', diagram: 'deploy-blue-canary' }
        },
        {
            id: 'do-16',
            topic: 'Deployments',
            prompt: 'Why are **Zero-Downtime DB Migrations** always split into Expand ➔ Migrate ➔ Contract?',
            answer: "You can't rename/drop a column while v1 code is still running during deploy! Expand (add new nullable column, dual-write) ➔ Backfill ➔ Deploy v2 ➔ Contract (drop old column later).",
            visual: { type: 'diagram', diagram: 'deploy-blue-canary' }
        },
        {
            id: 'do-17',
            topic: 'IaC',
            prompt: 'Infrastructure as Code (Terraform / OpenTofu): what is **State Drift**?',
            answer: 'When someone manually edits a cloud firewall/VM in the web console outside Terraform, causing live cloud state to diverge from `terraform.tfstate`. Prevent via read-only consoles + CI-only applies.',
            visual: { type: 'diagram', diagram: 'iac-state-drift' }
        },
        {
            id: 'do-18',
            topic: 'CI/CD',
            prompt: '`npm install` vs `npm ci` in CI/CD pipelines',
            answer: '`npm ci` deletes `node_modules`, strictly installs exact versions from `package-lock.json`, fails if `package.json` & lockfile mismatch, and never mutates the lockfile.',
            visual: { type: 'diagram', diagram: 'supply-chain-sbom' }
        }
    ]
};
