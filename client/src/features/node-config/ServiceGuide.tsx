import type { GuideContext } from './serviceGuides'
import { resolveServiceGuide } from './serviceGuides'

type Props = {
  ctx: GuideContext
}

export function ServiceGuide({ ctx }: Props) {
  const guide = resolveServiceGuide(ctx)

  return (
    <div className="service-guide">
      {guide.title && guide.title !== ctx.label ? (
        <div className="config-drawer__sec">{guide.title}</div>
      ) : (
        <div className="config-drawer__sec">About</div>
      )}
      <p className="service-guide__summary">{guide.summary}</p>

      <div className="config-drawer__sec">When to use</div>
      <ul className="service-guide__list">
        {guide.whenToUse.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div className="config-drawer__sec">Tradeoffs</div>
      <ul className="service-guide__list service-guide__list--warn">
        {guide.tradeoffs.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div className="config-drawer__sec">Nearby services</div>
      <div className="service-guide__chips">
        {guide.nearby.map((item) => (
          <span key={item} className="service-guide__chip">
            {item}
          </span>
        ))}
      </div>

      <div className="config-drawer__sec">Alternatives</div>
      <div className="service-guide__alts">
        <div>
          <strong>AWS</strong>
          <p>{guide.alternatives.aws.join(' · ')}</p>
        </div>
        <div>
          <strong>GCP</strong>
          <p>{guide.alternatives.gcp.join(' · ')}</p>
        </div>
        <div>
          <strong>Azure</strong>
          <p>{guide.alternatives.azure.join(' · ')}</p>
        </div>
      </div>
    </div>
  )
}
