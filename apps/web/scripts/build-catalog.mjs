/**
 * Scans asset packs and builds:
 * - public/icons/{aws,azure,brands,custom}/...
 * - public/catalog/catalog.json
 * - src/lib/catalog/catalog.generated.ts (typed import helper)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')
const webRoot = path.resolve(__dirname, '..')
const outIcons = path.join(webRoot, 'public', 'icons')
const outCatalogDir = path.join(webRoot, 'public', 'catalog')
const outTs = path.join(webRoot, 'src', 'lib', 'catalog', 'catalog.generated.ts')

const AWS_ROOT = path.join(repoRoot, 'assets', 'Architecture-Service-Icons_07312026')
const AZURE_ROOT = path.join(repoRoot, 'assets', 'Azure_Public_Service_Icons', 'Icons')
const BRANDS_ROOT = path.join(repoRoot, 'assets', 'icons')
const RESOURCE_ROOT = path.join(repoRoot, 'assets', 'Resource-Icons_07312026')

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function slugify(input) {
  return input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function titleFromAwsFile(file) {
  // Arch_Amazon-Route-53_48.svg → Amazon Route 53
  return file
    .replace(/^Arch_/, '')
    .replace(/_\d+\.svg$/i, '')
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function titleFromAzureFile(file) {
  // 10035-icon-service-App-Services.svg → App Services
  return file
    .replace(/\.svg$/i, '')
    .replace(/^\d+-icon-service-/, '')
    .replace(/^\d+-/, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function copyIcon(src, destRel) {
  const dest = path.join(outIcons, destRel)
  ensureDir(path.dirname(dest))
  fs.copyFileSync(src, dest)
  return `/icons/${destRel.replace(/\\/g, '/')}`
}

/** AWS Arch_* folder → topic / subtopic / kind */
function mapAwsCategory(folder) {
  const key = folder.replace(/^Arch_/, '')
  const map = {
    'Networking-Content-Delivery': { topic: 'frontend', subtopic: 'edge-dns-cdn', kind: 'generic' },
    'Front-End-Web-Mobile': { topic: 'frontend', subtopic: 'web-mobile', kind: 'generic' },
    Compute: { topic: 'cloud', subtopic: 'compute', kind: 'compute' },
    Containers: { topic: 'devops', subtopic: 'containers', kind: 'generic' },
    Databases: { topic: 'backend', subtopic: 'database', kind: 'database' },
    Storage: { topic: 'cloud', subtopic: 'storage', kind: 'generic' },
    'Application-Integration': { topic: 'backend', subtopic: 'messaging', kind: 'generic' },
    'Security-Identity': { topic: 'backend', subtopic: 'auth-identity', kind: 'generic' },
    'Developer-Tools': { topic: 'devops', subtopic: 'ci-cd', kind: 'generic' },
    'Management-Tools': { topic: 'devops', subtopic: 'observability', kind: 'generic' },
    Analytics: { topic: 'backend', subtopic: 'analytics', kind: 'generic' },
    'Artificial-Intelligence': { topic: 'cloud', subtopic: 'ai-ml', kind: 'generic' },
    'Migration-Modernization': { topic: 'cloud', subtopic: 'migration', kind: 'generic' },
    'Internet-of-Things': { topic: 'cloud', subtopic: 'iot', kind: 'generic' },
    'Media-Services': { topic: 'frontend', subtopic: 'media', kind: 'generic' },
    'End-User-Computing': { topic: 'frontend', subtopic: 'end-user', kind: 'generic' },
    Blockchain: { topic: 'backend', subtopic: 'blockchain', kind: 'generic' },
    'Business-Applications': { topic: 'cloud', subtopic: 'business-apps', kind: 'generic' },
    'Cloud-Financial-Management': { topic: 'cloud', subtopic: 'finops', kind: 'generic' },
    'Customer-Enablement': { topic: 'cloud', subtopic: 'customer', kind: 'generic' },
    Games: { topic: 'cloud', subtopic: 'games', kind: 'generic' },
    'Quantum-Technologies': { topic: 'cloud', subtopic: 'quantum', kind: 'generic' },
    Satellite: { topic: 'cloud', subtopic: 'satellite', kind: 'generic' },
    'General-Icons': { topic: 'cloud', subtopic: 'general', kind: 'generic' },
  }
  return map[key] ?? { topic: 'cloud', subtopic: slugify(key), kind: 'generic' }
}

function refineAwsItem(label, base) {
  const l = label.toLowerCase()
  if (l.includes('load balancing') || l.includes('application load') || /\balb\b/.test(l) || /\bnlb\b/.test(l)) {
    return { ...base, topic: 'backend', subtopic: 'load-balancer', kind: 'load_balancer' }
  }
  if (l.includes('route 53') || l.includes('route53')) {
    return { ...base, topic: 'frontend', subtopic: 'edge-dns-cdn', kind: 'generic' }
  }
  if (l.includes('cloudfront') || l.includes('cdn')) {
    return { ...base, topic: 'frontend', subtopic: 'edge-dns-cdn', kind: 'generic' }
  }
  if (l.includes('api gateway')) {
    return { ...base, topic: 'backend', subtopic: 'api-services', kind: 'generic' }
  }
  if (l.includes('cognito') || l.includes('iam') || l.includes('identity')) {
    return { ...base, topic: 'backend', subtopic: 'auth-identity', kind: 'generic' }
  }
  if (l.includes('elasticache') || l.includes('memorydb') || l.includes('redis')) {
    return { ...base, topic: 'backend', subtopic: 'cache', kind: 'cache' }
  }
  if (l.includes('sqs') || l.includes('sns') || l.includes('eventbridge') || l.includes('mq') || l.includes('kinesis')) {
    return { ...base, topic: 'backend', subtopic: 'messaging', kind: 'generic' }
  }
  if (l.includes('waf') || l.includes('shield') || l.includes('firewall')) {
    return { ...base, topic: 'frontend', subtopic: 'edge-security', kind: 'generic' }
  }
  if (l.includes('lambda') || l.includes('fargate') || l.includes('ec2') || l.includes('ecs') || l.includes('eks')) {
    return { ...base, topic: 'cloud', subtopic: 'compute', kind: 'compute' }
  }
  if (l.includes('cloudwatch') || l.includes('x-ray') || l.includes('prometheus')) {
    return { ...base, topic: 'devops', subtopic: 'observability', kind: 'generic' }
  }
  if (l.includes('codepipeline') || l.includes('codebuild') || l.includes('codedeploy') || l.includes('codecommit')) {
    return { ...base, topic: 'devops', subtopic: 'ci-cd', kind: 'generic' }
  }
  return base
}

function mapAzureFolder(folder) {
  const map = {
    web: { topic: 'frontend', subtopic: 'web-mobile', kind: 'generic' },
    mobile: { topic: 'frontend', subtopic: 'web-mobile', kind: 'generic' },
    networking: { topic: 'cloud', subtopic: 'networking', kind: 'generic' },
    compute: { topic: 'cloud', subtopic: 'compute', kind: 'compute' },
    containers: { topic: 'devops', subtopic: 'containers', kind: 'generic' },
    databases: { topic: 'backend', subtopic: 'database', kind: 'database' },
    storage: { topic: 'cloud', subtopic: 'storage', kind: 'generic' },
    identity: { topic: 'backend', subtopic: 'auth-identity', kind: 'generic' },
    security: { topic: 'backend', subtopic: 'auth-identity', kind: 'generic' },
    integration: { topic: 'backend', subtopic: 'messaging', kind: 'generic' },
    devops: { topic: 'devops', subtopic: 'ci-cd', kind: 'generic' },
    monitor: { topic: 'devops', subtopic: 'observability', kind: 'generic' },
    analytics: { topic: 'backend', subtopic: 'analytics', kind: 'generic' },
    'ai + machine learning': { topic: 'cloud', subtopic: 'ai-ml', kind: 'generic' },
    'app services': { topic: 'backend', subtopic: 'api-services', kind: 'compute' },
    'management + governance': { topic: 'cloud', subtopic: 'management', kind: 'generic' },
    'hybrid + multicloud': { topic: 'cloud', subtopic: 'hybrid', kind: 'generic' },
    migrate: { topic: 'cloud', subtopic: 'migration', kind: 'generic' },
    migration: { topic: 'cloud', subtopic: 'migration', kind: 'generic' },
    iot: { topic: 'cloud', subtopic: 'iot', kind: 'generic' },
    general: { topic: 'cloud', subtopic: 'general', kind: 'generic' },
    other: { topic: 'cloud', subtopic: 'other', kind: 'generic' },
    'new icons': { topic: 'cloud', subtopic: 'new', kind: 'generic' },
    intune: { topic: 'cloud', subtopic: 'endpoint', kind: 'generic' },
    blockchain: { topic: 'backend', subtopic: 'blockchain', kind: 'generic' },
    'developer tools': { topic: 'devops', subtopic: 'ci-cd', kind: 'generic' },
    'azure ecosystem': { topic: 'cloud', subtopic: 'ecosystem', kind: 'generic' },
    'mixed reality': { topic: 'frontend', subtopic: 'media', kind: 'generic' },
    menu: { topic: 'cloud', subtopic: 'general', kind: 'generic' },
  }
  return map[folder] ?? { topic: 'cloud', subtopic: slugify(folder), kind: 'generic' }
}

function refineAzureItem(label, base) {
  const l = label.toLowerCase()
  if (l.includes('load balancer') || l.includes('application gateway')) {
    return { ...base, topic: 'backend', subtopic: 'load-balancer', kind: 'load_balancer' }
  }
  if (l.includes('front door') || l.includes('cdn') || l.includes('dns')) {
    return { ...base, topic: 'frontend', subtopic: 'edge-dns-cdn', kind: 'generic' }
  }
  if (l.includes('redis') || l.includes('cache')) {
    return { ...base, topic: 'backend', subtopic: 'cache', kind: 'cache' }
  }
  if (l.includes('api management') || l.includes('app service') || l.includes('function')) {
    return { ...base, topic: 'backend', subtopic: 'api-services', kind: 'compute' }
  }
  if (l.includes('kubernetes') || l.includes('aks') || l.includes('container')) {
    return { ...base, topic: 'devops', subtopic: 'containers', kind: 'generic' }
  }
  return base
}

const BRANDS = [
  { file: 'react.svg', label: 'React', topic: 'frontend', subtopic: 'frameworks', kind: 'generic', mono: true },
  { file: 'vuedotjs.svg', label: 'Vue.js', topic: 'frontend', subtopic: 'frameworks', kind: 'generic', mono: true },
  { file: 'angular.svg', label: 'Angular', topic: 'frontend', subtopic: 'frameworks', kind: 'generic', mono: true },
  { file: 'nextdotjs.svg', label: 'Next.js', topic: 'frontend', subtopic: 'frameworks', kind: 'generic', mono: true },
  { file: 'svelte.svg', label: 'Svelte', topic: 'frontend', subtopic: 'frameworks', kind: 'generic', mono: true },
  { file: 'nodedotjs.svg', label: 'Node.js', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'springboot.svg', label: 'Spring Boot', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'dotnet.svg', label: '.NET', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'go.svg', label: 'Go', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'django.svg', label: 'Django', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'fastapi.svg', label: 'FastAPI', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'express.svg', label: 'Express', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'nestjs.svg', label: 'NestJS', topic: 'backend', subtopic: 'api-services', kind: 'compute', mono: true },
  { file: 'graphql.svg', label: 'GraphQL', topic: 'backend', subtopic: 'api-services', kind: 'generic', mono: true },
  { file: 'nginx.svg', label: 'Nginx', topic: 'backend', subtopic: 'reverse-proxy', kind: 'generic', mono: true },
  { file: 'haproxy.svg', label: 'HAProxy', topic: 'backend', subtopic: 'reverse-proxy', kind: 'load_balancer', mono: true },
  { file: 'envoyproxy.svg', label: 'Envoy', topic: 'backend', subtopic: 'reverse-proxy', kind: 'generic', mono: true },
  { file: 'traefikproxy.svg', label: 'Traefik', topic: 'backend', subtopic: 'reverse-proxy', kind: 'generic', mono: true },
  { file: 'caddy.svg', label: 'Caddy', topic: 'backend', subtopic: 'reverse-proxy', kind: 'generic', mono: true },
  { file: 'redis.svg', label: 'Redis', topic: 'backend', subtopic: 'cache', kind: 'cache', mono: true },
  { file: 'postgresql.svg', label: 'PostgreSQL', topic: 'backend', subtopic: 'database', kind: 'database', mono: true },
  { file: 'mysql.svg', label: 'MySQL', topic: 'backend', subtopic: 'database', kind: 'database', mono: true },
  { file: 'mongodb.svg', label: 'MongoDB', topic: 'backend', subtopic: 'database', kind: 'database', mono: true },
  { file: 'apachecassandra.svg', label: 'Cassandra', topic: 'backend', subtopic: 'database', kind: 'database', mono: true },
  { file: 'elasticsearch.svg', label: 'Elasticsearch', topic: 'backend', subtopic: 'database', kind: 'database', mono: true },
  { file: 'neon.svg', label: 'Neon', topic: 'backend', subtopic: 'database', kind: 'database', mono: true },
  { file: 'supabase.svg', label: 'Supabase', topic: 'backend', subtopic: 'database', kind: 'database', mono: true },
  { file: 'apachekafka.svg', label: 'Kafka', topic: 'backend', subtopic: 'messaging', kind: 'generic', mono: true },
  { file: 'rabbitmq.svg', label: 'RabbitMQ', topic: 'backend', subtopic: 'messaging', kind: 'generic', mono: true },
  { file: 'natsdotio.svg', label: 'NATS', topic: 'backend', subtopic: 'messaging', kind: 'generic', mono: true },
  { file: 'auth0.svg', label: 'Auth0', topic: 'backend', subtopic: 'auth-identity', kind: 'generic', mono: true },
  { file: 'okta.svg', label: 'Okta', topic: 'backend', subtopic: 'auth-identity', kind: 'generic', mono: true },
  { file: 'keycloak.svg', label: 'Keycloak', topic: 'backend', subtopic: 'auth-identity', kind: 'generic', mono: true },
  { file: 'docker.svg', label: 'Docker', topic: 'devops', subtopic: 'containers', kind: 'generic', mono: true },
  { file: 'kubernetes.svg', label: 'Kubernetes', topic: 'devops', subtopic: 'containers', kind: 'generic', mono: true },
  { file: 'helm.svg', label: 'Helm', topic: 'devops', subtopic: 'containers', kind: 'generic', mono: true },
  { file: 'istio.svg', label: 'Istio', topic: 'devops', subtopic: 'containers', kind: 'generic', mono: true },
  { file: 'terraform.svg', label: 'Terraform', topic: 'devops', subtopic: 'iac', kind: 'generic', mono: true },
  { file: 'ansible.svg', label: 'Ansible', topic: 'devops', subtopic: 'iac', kind: 'generic', mono: true },
  { file: 'pulumi.svg', label: 'Pulumi', topic: 'devops', subtopic: 'iac', kind: 'generic', mono: true },
  { file: 'githubactions.svg', label: 'GitHub Actions', topic: 'devops', subtopic: 'ci-cd', kind: 'generic', mono: true },
  { file: 'jenkins.svg', label: 'Jenkins', topic: 'devops', subtopic: 'ci-cd', kind: 'generic', mono: true },
  { file: 'argo.svg', label: 'Argo', topic: 'devops', subtopic: 'ci-cd', kind: 'generic', mono: true },
  { file: 'prometheus.svg', label: 'Prometheus', topic: 'devops', subtopic: 'observability', kind: 'generic', mono: true },
  { file: 'grafana.svg', label: 'Grafana', topic: 'devops', subtopic: 'observability', kind: 'generic', mono: true },
  { file: 'datadog.svg', label: 'Datadog', topic: 'devops', subtopic: 'observability', kind: 'generic', mono: true },
  { file: 'opentelemetry.svg', label: 'OpenTelemetry', topic: 'devops', subtopic: 'observability', kind: 'generic', mono: true },
  { file: 'cloudflare.svg', label: 'Cloudflare', topic: 'frontend', subtopic: 'edge-dns-cdn', kind: 'generic', mono: true },
  { file: 'googlecloud.svg', label: 'Google Cloud', topic: 'cloud', subtopic: 'general', kind: 'generic', mono: true },
]

const CUSTOM = [
  {
    id: 'custom-client',
    label: 'Client / Browser',
    topic: 'frontend',
    subtopic: 'clients',
    kind: 'generic',
    mono: true,
    iconFile: 'nginx.svg',
  },
  {
    id: 'custom-mobile',
    label: 'Mobile App',
    topic: 'frontend',
    subtopic: 'clients',
    kind: 'generic',
    mono: true,
    iconFile: 'react.svg',
  },
  {
    id: 'custom-lb',
    label: 'Custom Load Balancer',
    topic: 'backend',
    subtopic: 'load-balancer',
    kind: 'load_balancer',
    mono: true,
    iconFile: 'nginx.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'custom-reverse-proxy',
    label: 'Custom Reverse Proxy',
    topic: 'backend',
    subtopic: 'reverse-proxy',
    kind: 'generic',
    mono: true,
    iconFile: 'nginx.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'custom-db',
    label: 'Custom Database',
    topic: 'backend',
    subtopic: 'database',
    kind: 'database',
    mono: true,
    iconFile: 'postgresql.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'custom-cache',
    label: 'Custom Cache',
    topic: 'backend',
    subtopic: 'cache',
    kind: 'cache',
    mono: true,
    iconFile: 'redis.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'custom-queue',
    label: 'Custom Queue',
    topic: 'backend',
    subtopic: 'messaging',
    kind: 'generic',
    mono: true,
    iconFile: 'apachekafka.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'custom-service',
    label: 'Custom Service',
    topic: 'backend',
    subtopic: 'api-services',
    kind: 'compute',
    mono: true,
    iconFile: 'springboot.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'rate-limiter',
    label: 'Rate Limiter',
    topic: 'backend',
    subtopic: 'resilience',
    kind: 'rate_limiter',
    mono: true,
    iconFile: 'redis.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'circuit-breaker',
    label: 'Circuit Breaker',
    topic: 'backend',
    subtopic: 'resilience',
    kind: 'circuit_breaker',
    mono: true,
    iconFile: 'docker.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'retry-backoff',
    label: 'Retry / Backoff',
    topic: 'backend',
    subtopic: 'resilience',
    kind: 'generic',
    mono: true,
    iconFile: 'go.svg',
    defaultBadge: 'custom',
  },
  {
    id: 'bulkhead',
    label: 'Bulkhead',
    topic: 'backend',
    subtopic: 'resilience',
    kind: 'generic',
    mono: true,
    iconFile: 'kubernetes.svg',
    defaultBadge: 'custom',
  },
]

function walkSvgFiles(dir, predicate) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkSvgFiles(full, predicate))
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.svg') && (!predicate || predicate(full, entry.name))) {
      out.push(full)
    }
  }
  return out
}

const items = []
const seenIds = new Set()

function pushItem(item) {
  if (seenIds.has(item.id)) return
  seenIds.add(item.id)
  items.push(item)
}

// AWS service icons (48px only)
for (const folder of fs.readdirSync(AWS_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const base = mapAwsCategory(folder.name)
  const sizeDir = path.join(AWS_ROOT, folder.name, '48')
  if (!fs.existsSync(sizeDir)) continue
  for (const file of fs.readdirSync(sizeDir).filter((f) => f.endsWith('.svg') && !f.includes('@'))) {
    const label = titleFromAwsFile(file)
    const mapped = refineAwsItem(label, base)
    const id = `aws-${slugify(label)}`
    const icon = copyIcon(path.join(sizeDir, file), path.join('aws', folder.name, file))
    pushItem({
      id,
      label,
      provider: 'aws',
      topic: mapped.topic,
      subtopic: mapped.subtopic,
      kind: mapped.kind,
      icon,
      mono: false,
    })
  }
}

// AWS resource LB variants (ALB/NLB)
const lbResDir = path.join(RESOURCE_ROOT, 'Res_Networking-Content-Delivery')
if (fs.existsSync(lbResDir)) {
  for (const file of fs.readdirSync(lbResDir).filter((f) => f.endsWith('.svg') && f.includes('Load-Balancer'))) {
    const label = file
      .replace(/^Res_Elastic-Load-Balancing_/, '')
      .replace(/_48\.svg$/i, '')
      .replace(/-/g, ' ')
    const id = `aws-res-${slugify(label)}`
    const icon = copyIcon(path.join(lbResDir, file), path.join('aws', 'resources', file))
    pushItem({
      id,
      label,
      provider: 'aws',
      topic: 'backend',
      subtopic: 'load-balancer',
      kind: 'load_balancer',
      icon,
      mono: false,
      defaultBadge: label.includes('Network') ? 'L4' : 'L7',
    })
  }
}

// Azure
if (fs.existsSync(AZURE_ROOT)) {
  for (const folder of fs.readdirSync(AZURE_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const base = mapAzureFolder(folder.name)
    const dir = path.join(AZURE_ROOT, folder.name)
    for (const file of fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.svg'))) {
      const label = titleFromAzureFile(file)
      if (!label) continue
      const mapped = refineAzureItem(label, base)
      const id = `azure-${slugify(folder.name)}-${slugify(label)}`
      const icon = copyIcon(path.join(dir, file), path.join('azure', slugify(folder.name), file))
      pushItem({
        id,
        label: `Azure ${label}`,
        provider: 'azure',
        topic: mapped.topic,
        subtopic: mapped.subtopic,
        kind: mapped.kind,
        icon,
        mono: false,
      })
    }
  }
}

// Brands
for (const brand of BRANDS) {
  const src = path.join(BRANDS_ROOT, brand.file)
  if (!fs.existsSync(src)) continue
  const icon = copyIcon(src, path.join('brands', brand.file))
  pushItem({
    id: `brand-${slugify(brand.label)}`,
    label: brand.label,
    provider: 'brand',
    topic: brand.topic,
    subtopic: brand.subtopic,
    kind: brand.kind,
    icon,
    mono: !!brand.mono,
  })
}

// Custom mono
for (const c of CUSTOM) {
  const src = path.join(BRANDS_ROOT, c.iconFile)
  if (!fs.existsSync(src)) continue
  const icon = copyIcon(src, path.join('custom', `${c.id}.svg`))
  pushItem({
    id: c.id,
    label: c.label,
    provider: 'custom',
    topic: c.topic,
    subtopic: c.subtopic,
    kind: c.kind,
    icon,
    mono: true,
    defaultBadge: c.defaultBadge,
  })
}

items.sort((a, b) => a.topic.localeCompare(b.topic) || a.subtopic.localeCompare(b.subtopic) || a.label.localeCompare(b.label))

const taxonomy = {
  frontend: {
    label: 'Frontend',
    subtopics: {
      clients: 'Clients / Apps',
      frameworks: 'Frameworks',
      'edge-dns-cdn': 'DNS / CDN / Edge',
      'edge-security': 'Edge Security',
      'web-mobile': 'Web & Mobile',
      media: 'Media',
      'end-user': 'End-user computing',
    },
  },
  backend: {
    label: 'Backend',
    subtopics: {
      'api-services': 'API / Services',
      'reverse-proxy': 'Reverse Proxy',
      'load-balancer': 'Load Balancer',
      cache: 'Cache',
      database: 'Database',
      messaging: 'Messaging / Queues',
      'auth-identity': 'Auth / Identity',
      resilience: 'Resilience',
      analytics: 'Analytics',
      blockchain: 'Blockchain',
    },
  },
  devops: {
    label: 'DevOps',
    subtopics: {
      containers: 'Containers / Orchestration',
      'ci-cd': 'CI / CD',
      iac: 'Infrastructure as Code',
      observability: 'Observability',
    },
  },
  cloud: {
    label: 'Cloud / Deploy',
    subtopics: {
      compute: 'Compute',
      storage: 'Storage',
      networking: 'Networking',
      'ai-ml': 'AI / ML',
      migration: 'Migration',
      iot: 'IoT',
      management: 'Management',
      hybrid: 'Hybrid / Multicloud',
      finops: 'FinOps',
      general: 'General',
      other: 'Other',
      new: 'New',
      endpoint: 'Endpoint',
      ecosystem: 'Ecosystem',
      'business-apps': 'Business apps',
      customer: 'Customer',
      games: 'Games',
      quantum: 'Quantum',
      satellite: 'Satellite',
    },
  },
}

ensureDir(outCatalogDir)
const payload = {
  generatedAt: new Date().toISOString(),
  count: items.length,
  taxonomy,
  items,
}
const publicJson = path.join(outCatalogDir, 'catalog.json')
const srcJson = path.join(webRoot, 'src', 'lib', 'catalog', 'catalog.json')
fs.writeFileSync(publicJson, JSON.stringify(payload))
ensureDir(path.dirname(srcJson))
fs.writeFileSync(srcJson, JSON.stringify(payload))

const ts = `/* Auto-generated by scripts/build-catalog.mjs — do not edit by hand */
import catalog from './catalog.json'

export type CatalogKind =
  | 'generic'
  | 'load_balancer'
  | 'database'
  | 'rate_limiter'
  | 'circuit_breaker'
  | 'cache'
  | 'compute'

export type CatalogTopic = 'frontend' | 'backend' | 'devops' | 'cloud'

export type CatalogItem = {
  id: string
  label: string
  provider: string
  topic: CatalogTopic
  subtopic: string
  kind: CatalogKind
  icon: string
  mono?: boolean
  defaultBadge?: string
}

export type CatalogTaxonomy = Record<
  CatalogTopic,
  { label: string; subtopics: Record<string, string> }
>

export const CATALOG_TAXONOMY = catalog.taxonomy as CatalogTaxonomy
export const CATALOG_ITEMS = catalog.items as CatalogItem[]
export const CATALOG_COUNT = catalog.count as number
`

ensureDir(path.dirname(outTs))
fs.writeFileSync(outTs, ts)

console.log(`Catalog built: ${items.length} items`)
console.log(`Icons → ${outIcons}`)
console.log(`JSON  → ${publicJson}`)
console.log(`TS    → ${outTs}`)
