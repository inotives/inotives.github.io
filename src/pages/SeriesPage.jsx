import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPostsBySeries } from '../utils/content'
import { countByYear, formatShort, parseDate, toIsoDate } from '../utils/dates'
import { SERIES_META } from '../utils/series'
import PostCard from '../components/PostCard'
import SeriesModel from '../components/SeriesModel'
import SeriesShelf from '../components/SeriesShelf'
import YearBlocks from '../components/YearBlocks'

// Day numbers straight from YYYY-MM-DD, so no timezone can shift a note's day
function dayNumber(date) {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86400000
}

function isoFromDay(n) {
  return new Date(n * 86400000).toISOString().slice(0, 10)
}

function formatDay(value) {
  return parseDate(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// A publishing heatmap per series for one year: one column per week, one cell
// per day, on a timeline shared by every card so series can be compared side
// by side. The year blocks above it keep the totals of the years not on show.
function SeriesHeatmap({ posts, years, year, axisStart, axisEnd }) {
  const yearCounts = countByYear(posts)
  const today = dayNumber(toIsoDate(new Date()))
  const counts = new Map()
  posts.forEach((p) => counts.set(p.date, (counts.get(p.date) || 0) + 1))
  const latest = posts[posts.length - 1].date
  // Weeks start on Monday; 1 Jan 1970 (day 0) was a Thursday
  const firstMonday = axisStart - ((axisStart + 3) % 7)
  const weeks = Math.floor((axisEnd - firstMonday) / 7) + 1

  const cells = []
  const months = []
  for (let n = firstMonday; n < firstMonday + weeks * 7; n++) {
    const iso = isoFromDay(n)
    if (iso.endsWith('-01') && iso.startsWith(String(year))) {
      months.push({ col: Math.floor((n - firstMonday) / 7) + 1, iso })
    }
    if (n < axisStart || n > axisEnd) {
      cells.push(<span key={iso} className="heat-cell is-outside" />)
      continue
    }
    const count = counts.get(iso) || 0
    if (n > today && !count) {
      cells.push(<span key={iso} className="heat-cell is-future" />)
      continue
    }
    cells.push(
      <span
        key={iso}
        className={`heat-cell${iso === latest ? ' is-latest' : ''}`}
        data-level={count ? Math.min(count, 3) : undefined}
        title={count ? `${formatShort(iso)}: ${count} ${count === 1 ? 'note' : 'notes'}` : undefined}
      />
    )
  }
  const days = new Set(posts.map((p) => p.date)).size
  const perYear = years.map((y) => `${yearCounts[y] || 0} in ${y}`).join(', ')
  const label = `${posts.length} ${posts.length === 1 ? 'note' : 'notes'} on ${days} ${days === 1 ? 'day' : 'days'}, between ${formatDay(posts[0].date)} and ${formatDay(latest)}: ${perYear}. Showing ${year}.`

  return (
    <div className="series-heat" style={{ '--weeks': weeks }} role="img" aria-label={label}>
      <YearBlocks years={years} counts={yearCounts} selected={year} />
      <div className="series-heat-cells" aria-hidden="true">
        {cells}
      </div>
      <div className="series-heat-months" aria-hidden="true">
        {months.map(({ col, iso }) => (
          <span key={iso} style={{ gridColumnStart: col }}>
            {parseDate(iso).toLocaleDateString('en-GB', { month: 'short' })}
          </span>
        ))}
      </div>
    </div>
  )
}

function SeriesIndex() {
  const series = useMemo(
    () =>
      Object.entries(SERIES_META)
        .map(([slug, meta]) => ({
          key: slug,
          label: meta.title,
          meta,
          posts: getPostsBySeries(slug).slice().reverse(),
        }))
        .filter((s) => s.posts.length > 0)
        // Largest series first; ties go to the most recently active
        .sort(
          (a, b) =>
            b.posts.length - a.posts.length ||
            b.posts[b.posts.length - 1].date.localeCompare(a.posts[a.posts.length - 1].date)
        ),
    []
  )

  const yearCounts = useMemo(() => countByYear(series.flatMap((s) => s.posts)), [series])
  const years = Object.keys(yearCounts).map(Number)
  const [year, setYear] = useState(years[years.length - 1])
  const firstDate = series.map((s) => s.posts[0].date).sort()[0]
  const total = series.reduce((sum, s) => sum + s.posts.length, 0)
  // January to December, except the first year, which starts with its first note
  const axisStart = Math.max(dayNumber(`${year}-01-01`), dayNumber(firstDate))
  const axisEnd = dayNumber(`${year}-12-31`)

  return (
    <div className="page-stack">
      <header>
        <h1 className="page-title">Series</h1>
        <p className="section-copy">
          Notes that build on each other. Read them in order. {series.length} series, {total} notes.
        </p>
      </header>
      <SeriesShelf stacks={series} />
      <section aria-labelledby="series-cards-title">
        <div className="series-cards-head">
          <h2 id="series-cards-title" className="section-title">
            All series
          </h2>
          <p className="series-cards-axis">
            Most notes first. Each card maps its notes per day in {year}, one column per week, with a total for every year.
          </p>
          <YearBlocks years={years} counts={yearCounts} selected={year} onSelect={setYear} label="Show year on every card" />
        </div>
        <ul className="series-cards">
          {series.map(({ key, label, meta, posts }) => {
            const first = posts[0]
            const latest = posts[posts.length - 1]
            return (
              <li key={key} className="record series-card">
                <div className="series-card-head">
                  <h3 className="record-title">
                    <Link to={`/series/${key}`}>{label}</Link>
                  </h3>
                  <span className="series-card-count">
                    {posts.length} {posts.length === 1 ? 'note' : 'notes'}
                  </span>
                </div>
                <p className="record-copy series-card-copy">{meta.description}</p>
                <SeriesHeatmap posts={posts} years={years} year={year} axisStart={axisStart} axisEnd={axisEnd} />
                <dl className="series-card-notes">
                  <div>
                    <dt>Latest, {formatDay(latest.date)}</dt>
                    <dd>
                      <Link to={`/notes/${latest.slug}`}>{latest.title}</Link>
                    </dd>
                  </div>
                  {posts.length > 1 && (
                    <div>
                      <dt>Start with, {formatDay(first.date)}</dt>
                      <dd>
                        <Link to={`/notes/${first.slug}`}>{first.title}</Link>
                      </dd>
                    </div>
                  )}
                </dl>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

export default function SeriesPage() {
  const { slug } = useParams()
  const [hoveredSlug, setHoveredSlug] = useState(null)
  const meta = SERIES_META[slug]
  // Series read in publishing order, oldest first
  const posts = useMemo(() => getPostsBySeries(slug).slice().reverse(), [slug])
  const stacks = useMemo(() => [{ key: slug, label: meta?.title, posts }], [slug, meta, posts])

  if (!slug) return <SeriesIndex />

  if (!meta) {
    return (
      <div className="page-stack">
        <header>
          <Link to="/series" className="back-link">
            All series
          </Link>
          <h1 className="page-title">Series not found</h1>
          <p className="empty-state">
            There is no series called <code>{slug}</code>. Pick one from the series list.
          </p>
        </header>
      </div>
    )
  }

  return (
    <div className="page-stack">
      <header className="series-hero">
        <div>
          <Link to="/series" className="back-link">
            All series
          </Link>
          <h1 className="page-title">{meta.title}</h1>
          <p className="section-copy">
            {meta.description}
            {posts.length > 0 &&
              ` ${posts.length} ${posts.length === 1 ? 'note' : 'notes'}, from ${formatShort(posts[0].date)} to ${formatShort(posts[posts.length - 1].date)}.`}
          </p>
        </div>
        {posts.length > 0 && (
          <SeriesModel stacks={stacks} highlightSlug={hoveredSlug} onHoverSlug={setHoveredSlug} />
        )}
      </header>

      {posts.length === 0 ? (
        <p className="empty-state">
          No notes in this series yet. Notes with <code>series: {slug}</code> in their
          frontmatter will appear here.
        </p>
      ) : (
        // Newest first; numbers still count up in publishing order
        <ol
          className="ledger ledger-numbered ledger-numbered-desc"
          style={{ counterReset: `entry ${posts.length + 1}` }}
        >
          {[...posts].reverse().map((post) => (
            <PostCard
              key={post.slug}
              post={post}
              highlighted={post.slug === hoveredSlug}
              onHover={setHoveredSlug}
            />
          ))}
        </ol>
      )}
    </div>
  )
}
