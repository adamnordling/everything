import { art, cols, flow, seq, term, type Scene } from './kit';

export const DEVOPS_SCENES: Record<string, Scene> = {
    'do-1': art(
        '‹blob›   the bytes of one file, no name',
        '‹tree›   a folder: names → blobs and trees\n  ├─ a.txt → blob\n  └─ src/   → tree',
        '‹commit› → tree + parent + author + message',
        '‹tag›    → a commit, with a name and note\n\nbranch = just a file holding a commit hash'
    ),
    'do-2': cols(
        'reset|HEAD|Staging|Your files',
        '--soft | ‹moved› | kept staged | kept',
        '--mixed | ‹moved› | ‹cleared› | kept',
        '--hard | ‹moved› | ‹cleared› | ‹overwritten›'
    ),
    'do-3': term(
        '$ git reset --hard HEAD~2     # oops',
        '$ git reflog',
        'a1f9 HEAD@{0}: reset: moving to HEAD~2',
        '‹c7d2› HEAD@{1}: commit: add login',
        '$ git checkout -b rescue c7d2',
        "Switched to a new branch 'rescue'   ‹commits are back›"
    ),
    'do-4': art(
        'A───B───‹C (bad)›───D      main, already pushed',
        '$ git revert C',
        'A───B───C───D───‹C′ (undoes C)›\n\nhistory only grows: teammates just pull'
    ),
    'do-5': art(
        'A───B───C        main\n     \\\n      ‹X───Y›      feature',
        'merge\n\nA───B───C───‹M›    main\n     \\     /\n      X───Y',
        'rebase\n\nA───B───C              main\n         \\\n          ‹X′───Y′›     feature (new hashes)',
        'Golden rule: never rebase what ‹others have pulled›'
    ),
    'do-6': art(
        'good ●──────────────────────────● bad\n     1            500 commits',
        'good ●────────────‹?›───────────● bad\n               test #250: bad',
        'good ●─────‹?›─────● bad\n         #125: good',
        '           good ●──‹?›──● bad\n                #187 …',
        '‹found the commit› after ~9 tests (2⁹ = 512)\n$ git bisect reset'
    ),
    'do-7': art(
        'A───B           main (you)\n \\\n  X───‹Fix›───Z    feature',
        '$ git cherry-pick ‹Fix›',
        'A───B───‹Fix′›    main\n \\\n  X───Fix───Z    feature (untouched)'
    ),
    'do-8': art(
        'local:   A───B───L        main\nremote:  A───B───R',
        'git ‹fetch›\n\nmain        A───B───L\norigin/main A───B───R    your branch untouched',
        'git pull\n\nA───B───L───‹M›\n     \\     /\n      R───┘              merge bubble',
        'git pull --rebase\n\nA───B───R───‹L′›          straight line'
    ),
    'do-9': art(
        'Virtual machines\n\n[app]      [app]\n[‹guest OS›] [‹guest OS›]\n[   hypervisor    ]\n[    hardware     ]',
        'Containers\n\n[app] [app] [app]\n[  ‹one shared kernel›  ]\n[      hardware       ]',
        '‹namespaces›: what a container can see\n‹cgroups›:    how much it can use\n‹overlayfs›:  layered file system'
    ),
    'do-10': term(
        'FROM node:22 ‹AS builder›        # 1.1 GB, compilers',
        'RUN npm ci && npm run build',
        'FROM gcr.io/distroless/nodejs22   # tiny',
        'COPY ‹--from=builder› /app/dist /app',
        '$ docker images',
        'app   ‹150 MB›   no shell, no compiler'
    ),
    'do-11': term(
        '# COPY . .  first, then npm ci',
        'you edit one line → ‹npm ci runs again› (90 s)',
        '# better:',
        'COPY package*.json ./',
        'RUN npm ci',
        'COPY . .',
        'you edit one line:',
        '‹CACHED› COPY package*.json',
        '‹CACHED› RUN npm ci',
        'COPY . .   (1 s)'
    ),
    'do-12': term(
        'ENTRYPOINT ["node"]        # fixed program',
        'CMD ["app.js"]             # default argument',
        '$ docker run img           → node app.js',
        '$ docker run img seed.js   → node ‹seed.js›',
        '# shell form: CMD node app.js',
        'PID 1 = /bin/sh, docker stop ‹SIGTERM is lost›',
        '# exec form: PID 1 = node, shuts down cleanly ✔'
    ),
    'do-13': term(
        'PS> wslc build -t app:dev .',
        '‹built› app:dev',
        'PS> wslc run -d --rm -p 8080:80 app:dev',
        '‹container running›',
        'PS> curl http://localhost:8080',
        '200 OK'
    ),
    'do-14': term(
        'PS> wslc run -v ‹~C:\\src›:/app app:dev',
        '✖ mount path not understood',
        'PS> wslc run -v ‹C:/src›:/app app:dev',
        '✔ mounted',
        'PS> wslc run -m ‹~512m› app:dev',
        'PS> wslc run -m ‹512M› app:dev',
        '✔ uppercase unit'
    ),
    'do-15': art(
        'Rolling\n[‹v2›][v1][v1][v1] → [‹v2›][‹v2›][v1][v1] → …',
        'Blue-green\nLB ─▶ [v1][v1]       [‹v2›][‹v2›] ready, idle\nLB ─▶ flips to ‹v2›; flip back = rollback',
        'Canary\nLB ── 99% ─▶ v1\n    ──  ‹1%› ─▶ v2    errors ok?',
        'Canary\n1% → 5% → 25% → ‹100%›'
    ),
    'do-16': flow(
        'Start | v1 reads column name',
        '‹Expand› | add full_name (nullable); v1 does not care',
        'Dual write | app writes both',
        'Backfill | copy old rows',
        'Deploy v2 | reads full_name, rollback still safe',
        '‹Contract› | drop name, later'
    ),
    'do-17': term(
        '# code: port 22 closed',
        '# someone opens 22 by hand in the web console',
        '$ terraform plan',
        '~ aws_security_group.web',
        '  - ingress port ‹22›     # drift detected',
        '$ terraform apply',
        'cloud matches the code again'
    ),
    'do-18': cols(
        '|npm install|npm ci',
        'node_modules | updated in place | ‹deleted first›',
        'Lockfile | may rewrite it | ‹never touched›',
        'package.json differs | resolves it | ‹fails›',
        'Use it | on your machine | ‹in CI›'
    )
};

export const CLOUD_SCENES: Record<string, Scene> = {
    'cloud-k8s-1': art(
        'wanted: ‹3 copies›\n\nnode1 [app][app]    node2 [app]',
        'node2 dies\n\nnode1 [app][app]    node2 ‹~[app]›',
        'controller: have 2, want 3\n\nnode1 [app][app][‹app›]',
        'same loop does scaling, rolling updates,\nand service discovery'
    ),
    'cloud-k8s-2': art(
        '‹Pod›: containers sharing IP and volumes\n[ app + sidecar ]  10.1.0.7',
        '‹Deployment›: keeps 3 Pods\n[pod][pod][pod]',
        'a Pod is replaced, new IP\n[pod][‹~pod›][pod][pod 10.1.0.19]',
        '‹Service›: one stable name\nweb-svc ─▶ [pod] [pod] [pod]'
    ),
    'cloud-k8s-3': seq(
        'kubelet|Pod|Service',
        '0>1 ‹startup›: booted yet? no… no… yes',
        '0>1 ‹readiness›: can take traffic?',
        '2>1 traffic flows',
        '0>1 readiness fails (database away)',
        '2: Pod removed from endpoints, ‹not restarted›',
        '0>1 ‹liveness› fails (deadlock)',
        '0>1 ‹restart› the container'
    ),
    'cloud-k8s-4': art(
        'requests: cpu 250m, mem 256Mi\nlimits:   cpu 500m, mem 512Mi',
        'scheduler looks for a node with\n‹250m and 256Mi free› (the request)',
        'CPU wants 900m → ‹throttled› to 500m\nslow, but alive',
        'memory reaches 513Mi → ‹OOMKilled›\nrestarted'
    ),
    'cloud-k8s-5': term(
        '$ kubectl get configmap app -o yaml',
        'LOG_LEVEL: info',
        '$ kubectl get secret db -o yaml',
        'password: c3VwZXJzZWNyZXQ=',
        '$ echo c3VwZXJzZWNyZXQ= | base64 -d',
        '‹supersecret›     # encoded, not encrypted',
        '# add: encryption at rest + tight RBAC'
    ),
    'cloud-k8s-6': term(
        '$ kubectl get pods',
        'api-7d9  0/1  ‹CrashLoopBackOff›  5',
        '$ kubectl describe pod api-7d9',
        'Last State: Terminated, Exit Code: ‹1›',
        '$ kubectl logs api-7d9 ‹--previous›',
        'Error: DATABASE_URL is not set',
        '# fix the secret / env, redeploy'
    ),
    'cloud-k8s-7': seq(
        'CI job|Cloud IAM|Storage',
        '0: user: access key valid ‹forever›',
        '0>2 same key works from anywhere',
        '0>1 role: may I assume deploy?',
        '1>0 credentials for ‹1 hour›',
        '0>2 upload',
        '0>2 an hour later: ‹expired›'
    ),
    'cloud-k8s-8': flow(
        'Request: s3:DeleteObject |',
        'Any explicit ‹Deny›? | yes → denied, stop',
        'Any explicit ‹Allow›? | yes → allowed',
        'Neither | ‹denied by default›'
    ),
    'cloud-k8s-9': seq(
        'Pipeline|CI token issuer|Cloud',
        '0>1 give me a token for this run',
        '1>0 signed JWT: repo=acme/app, branch=main',
        '0>2 here is the token',
        '2: signature ✔ repo ✔ branch ✔',
        '2>0 ‹short lived› role credentials',
        '0>2 deploy, no stored secret'
    ),
    'cloud-k8s-10': cols(
        'Layer|IaaS|PaaS|Serverless|SaaS',
        'Data | ‹you› | ‹you› | ‹you› | ‹you›',
        'Code | ‹you› | ‹you› | ‹you› | them',
        'Runtime | ‹you› | them | them | them',
        'OS | ‹you› | them | them | them',
        'Hardware | them | them | them | them'
    ),
    'cloud-k8s-11': art(
        '‹public› subnet route table\n10.0.0.0/16  → local\n0.0.0.0/0    → ‹internet gateway›',
        'internet ◀──▶ IGW ◀──▶ [web server]',
        '‹private› subnet route table\n10.0.0.0/16  → local\n0.0.0.0/0    → ‹NAT gateway›',
        '[database] ──▶ NAT ──▶ internet\ninternet ──✖ [database]'
    ),
    'cloud-k8s-12': art(
        'You\n  data, identities, configuration\n  ‹OS patches on IaaS›\n──────────────────\nProvider\n  hypervisor, hardware, buildings',
        'A public bucket leaks data\nwhose fault? ‹yours› (configuration)',
        'A disk fails in the data centre\nwhose job? ‹provider›'
    )
};
