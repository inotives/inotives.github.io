// One block per year with that year's note total, oldest first, so a finished
// year still counts once the heatmap has moved on to a new one. Blocks are
// tinted by their share of the busiest year. With `onSelect` they are buttons
// that pick the year on show; without it they only report totals.
export default function YearBlocks({ years, counts, selected, onSelect, label }) {
  const busiest = Math.max(1, ...years.map((y) => counts[y] || 0))
  const Block = onSelect ? 'button' : 'span'

  return (
    <div
      className={`year-blocks${onSelect ? '' : ' is-small'}`}
      role={onSelect ? 'group' : undefined}
      aria-label={onSelect ? label : undefined}
    >
      {years.map((year) => {
        const count = counts[year] || 0
        const active = year === selected
        return (
          <Block
            key={year}
            className={`year-block${active ? ' is-active' : ''}`}
            style={{ '--share': count / busiest }}
            {...(onSelect && { type: 'button', 'aria-pressed': active, onClick: () => onSelect(year) })}
          >
            <b>{count}</b> <small>{onSelect ? `${count === 1 ? 'note' : 'notes'} in ${year}` : year}</small>
          </Block>
        )
      })}
    </div>
  )
}
