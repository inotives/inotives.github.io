import { useId, useState } from 'react'

// One trait scale: the dominant side's share fills from that side's edge
function TraitBar({ trait }) {
  const [left, right] = trait.sides
  const fromRight = trait.result === right
  return (
    <div className="trait-row">
      <div className="trait-head">
        <span className="trait-scale">{trait.scale}</span>
        <span className="trait-result">
          {trait.percent}% {trait.result}
        </span>
      </div>
      <div
        className="trait-track"
        role="img"
        aria-label={`${trait.scale}: ${trait.percent}% ${trait.result}, ${100 - trait.percent}% ${
          fromRight ? left : right
        }`}
      >
        <span
          className={`trait-fill ${fromRight ? 'from-right' : ''}`}
          style={{ width: `${trait.percent}%` }}
        />
      </div>
      <div className="trait-sides" aria-hidden="true">
        <span className={fromRight ? '' : 'is-dominant'}>{left}</span>
        <span className={fromRight ? 'is-dominant' : ''}>{right}</span>
      </div>
      {trait.note && <p className="trait-note">{trait.note}</p>}
    </div>
  )
}

export default function PersonalityCard({ result }) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  const hasDetails = Boolean(result.traits?.length || result.details?.length)

  return (
    <article className="personality-card">
      <header className="personality-head">
        <p className="personality-test">{result.test}</p>
        <h2 className="personality-code">{result.code}</h2>
        <p className="personality-name">
          {[result.variant, result.name].filter(Boolean).join(' ')}
        </p>
      </header>

      <p className="personality-summary">{result.summary}</p>

      {result.traits?.length > 0 && (
        <ul className="personality-chips" aria-label="Trait results">
          {result.traits.map((t) => (
            <li key={t.scale}>
              <span>{t.scale}</span> {t.percent}% {t.result}
            </li>
          ))}
        </ul>
      )}

      {open && hasDetails && (
        <div id={detailsId} className="personality-details">
          {result.traits?.length > 0 && (
            <section>
              <h3>Traits</h3>
              {result.traits.map((t) => (
                <TraitBar key={t.scale} trait={t} />
              ))}
            </section>
          )}
          {result.details?.map((group) => (
            <section key={group.heading}>
              <h3>{group.heading}</h3>
              <ul>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <footer className="personality-actions">
        {hasDetails && (
          <button
            type="button"
            className="button-primary"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Hide details' : 'Details'}
          </button>
        )}
        <a className="text-link" href={result.url} target="_blank" rel="noreferrer">
          View original result on {result.test} ↗
        </a>
      </footer>
    </article>
  )
}
