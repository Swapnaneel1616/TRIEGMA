import type {
  ArchitectureEdge,
  ArchitectureGraph,
  ArchitectureNode,
  NodeTopic,
} from '@triegma/shared'

export type NodeSpec = {
  id: string
  label: string
  x: number
  y: number
  icon?: string
  badge?: string
  mono?: boolean
  catalogId?: string
  topic?: NodeTopic
}

type EdgeSpec = { from: string; to: string; label?: string }

export function buildGraph(nodes: NodeSpec[], edges: EdgeSpec[]): ArchitectureGraph {
  const archNodes: ArchitectureNode[] = nodes.map((n) => ({
    id: n.id,
    type: 'service',
    position: { x: n.x, y: n.y },
    data: {
      catalogId: n.catalogId ?? n.id,
      label: n.label,
      category: n.topic ?? 'backend',
      topic: n.topic ?? 'backend',
      icon: n.icon,
      badge: n.badge,
      mono: n.mono,
    },
  }))

  const archEdges: ArchitectureEdge[] = edges.map((e, i) => ({
    id: `e-${e.from}-${e.to}-${i}`,
    source: e.from,
    target: e.to,
    label: e.label ?? 'http',
  }))

  return { nodes: archNodes, edges: archEdges }
}

export const I = {
  client: '',
  aws: '/icons/brands/googlecloud.svg', // fallbacks if missing ok in img
  spring: '/welcome-icons/springboot.svg',
  go: '/icons/brands/go.svg',
  fastapi: '/icons/brands/fastapi.svg',
  nest: '/icons/brands/nestjs.svg',
  node: '/icons/brands/nodedotjs.svg',
  express: '/icons/brands/express.svg',
  openai: '/icons/azure/ai-machine-learning/03438-icon-service-Azure-OpenAI.svg',
  redis: '/welcome-icons/redis.svg',
  pg: '/welcome-icons/postgresql.svg',
  kafka: '/welcome-icons/kafka.svg',
  docker: '/welcome-icons/docker.svg',
  nginx: '/welcome-icons/nginx.svg',
  k8s: '/welcome-icons/kubernetes.svg',
  cloudfront: '/welcome-icons/cloudfront.svg',
  azure: '/welcome-icons/azure.svg',
  awsCloud: '/welcome-icons/aws.svg',
}
