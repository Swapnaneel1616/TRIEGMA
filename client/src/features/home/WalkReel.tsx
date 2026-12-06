import './walk-reel.css'

type ReelKind = 'board' | 'versions' | 'inside' | 'palette' | 'bot'

const REEL_LABEL: Record<ReelKind, string> = {
  board: 'Board · live edges',
  versions: 'Versions · Local → Cloud',
  inside: 'Inside · microservice LLD',
  palette: 'Node · tradeoffs',
  bot: 'TriegmaBot · coach hang',
}

export function WalkReel({ kind }: { kind: ReelKind }) {
  return (
    <div className={`walk-reel walk-reel--${kind}`} aria-hidden>
      <div className="walk-reel__chrome">
        <span className="walk-reel__dots" />
        <span className="walk-reel__title">{REEL_LABEL[kind]}</span>
        <span className="walk-reel__rec">
          <i /> REC
        </span>
      </div>

      <div className="walk-reel__stage">
        {kind === 'board' ? <BoardReel /> : null}
        {kind === 'versions' ? <VersionsReel /> : null}
        {kind === 'inside' ? <InsideReel /> : null}
        {kind === 'palette' ? <PaletteReel /> : null}
        {kind === 'bot' ? <BotReel /> : null}
      </div>

      <div className="walk-reel__caption">
        <span className="walk-reel__pulse" />
        Short loop · no audio
      </div>
    </div>
  )
}

function BoardReel() {
  return (
    <svg className="walk-reel__svg" viewBox="0 0 520 260" fill="none">
      <defs>
        <marker id="wr-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill="#6b7c93" />
        </marker>
      </defs>
      {/* flowing paths */}
      <path
        className="walk-reel__flow"
        d="M78 130 H150 Q170 130 170 110 V70 H230"
        markerEnd="url(#wr-arrow)"
      />
      <path
        className="walk-reel__flow walk-reel__flow--b"
        d="M78 130 H150 Q170 130 170 150 V190 H230"
        markerEnd="url(#wr-arrow)"
      />
      <path
        className="walk-reel__flow walk-reel__flow--c"
        d="M310 70 H360 Q380 70 380 130 H440"
        markerEnd="url(#wr-arrow)"
      />
      <path
        className="walk-reel__flow walk-reel__flow--d"
        d="M310 190 H360 Q380 190 380 150 H440"
        markerEnd="url(#wr-arrow)"
      />

      <NodeBox x={28} y={108} w={50} h={44} label="Client" tone="a" />
      <NodeBox x={230} y={48} w={80} h={44} label="Route 53" tone="b" />
      <NodeBox x={230} y={168} w={80} h={44} label="CloudFront" tone="b" />
      <NodeBox x={440} y={108} w={64} h={44} label="API" tone="c" />

      <text className="walk-reel__edge-label" x="130" y="118">
        dns
      </text>
      <text className="walk-reel__edge-label" x="130" y="178">
        cdn
      </text>
      <text className="walk-reel__edge-label" x="360" y="62">
        http
      </text>
    </svg>
  )
}

function VersionsReel() {
  return (
    <div className="walk-reel__versions">
      <div className="walk-reel__pills">
        <span>Local</span>
        <span>Dockerized</span>
        <span className="is-on">Cloud</span>
      </div>
      <svg className="walk-reel__svg" viewBox="0 0 520 210" fill="none">
        <path className="walk-reel__flow" d="M70 105 H160" />
        <path className="walk-reel__flow walk-reel__flow--b" d="M240 105 H330" />
        <path className="walk-reel__flow walk-reel__flow--c" d="M410 70 V40 H460" />
        <path className="walk-reel__flow walk-reel__flow--d" d="M410 140 V170 H460" />
        <NodeBox x={20} y={83} w={50} h={44} label="Client" tone="a" />
        <NodeBox x={160} y={83} w={80} h={44} label="ALB" tone="b" />
        <NodeBox x={330} y={83} w={80} h={44} label="Checkout" tone="c" />
        <NodeBox x={460} y={18} w={50} h={40} label="Redis" tone="d" />
        <NodeBox x={460} y={150} w={50} h={40} label="Aurora" tone="d" />
      </svg>
      <div className="walk-reel__ticker">
        <span>Local</span>
        <span>→</span>
        <span>Docker</span>
        <span>→</span>
        <span className="is-on">Cloud</span>
      </div>
    </div>
  )
}

function InsideReel() {
  return (
    <svg className="walk-reel__svg" viewBox="0 0 520 260" fill="none">
      <path className="walk-reel__flow" d="M120 80 H220 Q250 80 250 130 H340" />
      <path className="walk-reel__flow walk-reel__flow--b" d="M120 180 H220 Q250 180 250 130" />
      <path className="walk-reel__flow walk-reel__flow--c" d="M420 130 H480" />
      <NodeBox x={40} y={58} w={80} h={44} label="Cart" tone="c" />
      <NodeBox x={40} y={158} w={80} h={44} label="Order" tone="c" />
      <NodeBox x={340} y={108} w={80} h={44} label="Payment" tone="b" />
      <text className="walk-reel__edge-label" x="180" y="72">
        http
      </text>
      <text className="walk-reel__edge-label" x="160" y="172">
        async
      </text>
      <g className="walk-reel__cursor">
        <circle cx="380" cy="130" r="10" />
        <text x="396" y="134">
          Go inside
        </text>
      </g>
    </svg>
  )
}

function PaletteReel() {
  return (
    <div className="walk-reel__palette">
      <div className="walk-reel__node-hit">
        <span className="walk-reel__ico" />
        <strong>ElastiCache</strong>
        <em>cache</em>
      </div>
      <aside className="walk-reel__drawer">
        <p className="walk-reel__drawer-kicker">When to use</p>
        <p>Hot keys · session · rate counters</p>
        <p className="walk-reel__drawer-kicker">Tradeoff</p>
        <p>Speed vs consistency · eviction matters</p>
        <div className="walk-reel__alts">
          <span>AWS</span>
          <span>GCP</span>
          <span>Azure</span>
        </div>
      </aside>
    </div>
  )
}

function BotReel() {
  return (
    <div className="walk-reel__bot">
      <div className="walk-reel__bot-rope" />
      <div className="walk-reel__bot-greet">Ask away</div>
      <svg className="walk-reel__bot-svg" viewBox="0 0 140 140" fill="none" aria-hidden>
        <g className="walk-reel__bot-ant">
          <path d="M70 42 V18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <circle cx="70" cy="12" r="8" fill="currentColor" />
          <circle cx="70" cy="12" r="3.2" className="walk-reel__bot-pulse" />
        </g>
        <circle cx="28" cy="72" r="7" fill="currentColor" />
        <circle cx="112" cy="72" r="7" fill="currentColor" />
        <path d="M35 72 H42" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M98 72 H105" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <rect
          x="38"
          y="40"
          width="64"
          height="72"
          rx="22"
          fill="var(--bg-elev, #fff)"
          stroke="currentColor"
          strokeWidth="4"
        />
        <rect
          x="46"
          y="52"
          width="48"
          height="40"
          rx="12"
          fill="color-mix(in srgb, var(--bg-elev, #fff) 70%, var(--accent-soft, #dce8f5))"
          stroke="color-mix(in srgb, var(--accent, #3b6ea5) 30%, #ccc)"
          strokeWidth="1.5"
        />
        <ellipse cx="58" cy="70" rx="6.5" ry="6.5" fill="#1a1f27" />
        <ellipse className="walk-reel__bot-blink" cx="82" cy="70" rx="6.5" ry="6.5" fill="#1a1f27" />
        <circle cx="58" cy="70" r="2.8" fill="var(--accent, #3b6ea5)" />
        <circle className="walk-reel__bot-pupil" cx="82" cy="70" r="2.8" fill="var(--accent, #3b6ea5)" />
        <path d="M60 84 Q70 89 80 84" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <p className="walk-reel__bot-caption">Hangs from the navbar · poke to chat</p>
    </div>
  )
}

function NodeBox({
  x,
  y,
  w,
  h,
  label,
  tone,
}: {
  x: number
  y: number
  w: number
  h: number
  label: string
  tone: string
}) {
  return (
    <g className={`walk-reel__node walk-reel__node--${tone}`} transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx="8" />
      <circle cx={w / 2} cy={14} r="5" />
      <text x={w / 2} y={h - 10} textAnchor="middle">
        {label}
      </text>
    </g>
  )
}
