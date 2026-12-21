import type { FlashcardDeck } from '../types';
import { card } from './card';

export const CLOUD_K8S_DECK: FlashcardDeck = {
    id: 'cloud-k8s',
    category: 'devops',
    categoryLabel: 'DevOps & Git',
    title: 'Cloud, IAM & Kubernetes',
    subtitle: 'Kubernetes objects, cloud identity and the networking around them',
    cards: [
        card(
            'cloud-k8s-1',
            'Kubernetes',
            'What problem does Kubernetes solve that Docker alone does not?',
            'It runs containers across many machines: scheduling, restarting failed ones, scaling, rolling updates and service discovery. You declare the desired state and controllers keep reconciling towards it.',
            ['Desired', 'Reconcile', 'Actual']
        ),
        card(
            'cloud-k8s-2',
            'Kubernetes',
            'Pod vs Deployment vs Service',
            'Pod: one or more containers sharing network and storage. Deployment: keeps N identical Pods running and rolls out updates. Service: a stable address that load balances to Pods, which come and go.',
            ['Deployment', 'Pods', 'Service']
        ),
        card(
            'cloud-k8s-3',
            'Kubernetes',
            'Liveness vs readiness vs startup probe',
            'Liveness fails: the container is restarted. Readiness fails: the Pod gets no traffic but keeps running. Startup: holds the other two back while a slow app boots.',
            ['Startup', 'Ready', 'Alive']
        ),
        card(
            'cloud-k8s-4',
            'Kubernetes',
            'Resource requests vs limits',
            'Request: what the scheduler reserves. Limit: the ceiling. Over the CPU limit you are throttled; over the memory limit the container is OOMKilled.',
            ['Request', 'Schedule', 'Limit']
        ),
        card(
            'cloud-k8s-5',
            'Kubernetes',
            'ConfigMap vs Secret. Is a Secret encrypted?',
            'Both inject configuration. A Secret is only base64 encoded by default, which is not encryption. Enable encryption at rest, restrict it with RBAC, or use an external secrets manager.',
            ['Config', 'Secret', 'RBAC']
        ),
        card(
            'cloud-k8s-6',
            'Kubernetes',
            'A Pod is in CrashLoopBackOff. What do you do?',
            'kubectl describe pod (events, exit code), then kubectl logs --previous for the crashed run. Usual causes: bad config or env, missing secret, failing liveness probe, out of memory.',
            ['Describe', 'Logs', 'Fix']
        ),
        card(
            'cloud-k8s-7',
            'IAM',
            'IAM user vs role',
            'A user has long lived credentials and is one identity. A role is assumed for a while and hands out temporary credentials. Prefer roles for services, CI and cross-account access.',
            ['Assume', 'Token', 'Expire']
        ),
        card(
            'cloud-k8s-8',
            'IAM',
            'How is a cloud permission decision made when policies disagree (AWS)?',
            'Everything is denied by default. An allow grants it. An explicit deny anywhere always wins.',
            ['Default deny', 'Allow', 'Deny wins']
        ),
        card(
            'cloud-k8s-9',
            'IAM',
            'How should CI/CD authenticate to the cloud without stored keys?',
            'OIDC federation: the pipeline presents a signed token, and the cloud exchanges it for short lived role credentials limited to that repository and branch.',
            ['CI token', 'Verify', 'Role']
        ),
        card(
            'cloud-k8s-10',
            'Cloud',
            'IaaS vs PaaS vs SaaS vs serverless',
            'IaaS: you manage the OS upwards (VMs). PaaS: you bring code and data. SaaS: you just use the product. Serverless: functions or containers that scale to zero, billed per use.',
            ['IaaS', 'PaaS', 'SaaS']
        ),
        card(
            'cloud-k8s-11',
            'Cloud',
            'What makes a subnet public or private?',
            'The route table. A public subnet routes to an internet gateway. A private one does not, and reaches out through a NAT gateway if it needs to.',
            ['Internet', 'Gateway', 'Subnet']
        ),
        card(
            'cloud-k8s-12',
            'Cloud',
            'What is the shared responsibility model?',
            'The provider secures the cloud itself: hardware, facilities, hypervisor. You secure what you put in it: identities, configuration, data, and on IaaS the OS patches.',
            ['Provider', 'Line', 'You']
        )
    ]
};
