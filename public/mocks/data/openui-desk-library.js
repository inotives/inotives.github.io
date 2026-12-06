// The trading-desk component library for the OpenUI trading desk mock (public/mocks/openui-trading-desk.html).
//
// One definition, used in two places:
//   - the browser mock passes React, @openuidev/react-lang and zod loaded from esm.sh, and renders with it;
//   - scripts/mocks/openui-trading-desk/capture.mjs passes the npm packages, and only generates the system
//     prompt and parses the model's answers with it (the render functions never run in Node).
// Dependencies are passed in rather than imported, so the same file resolves in both places.
//
// The components are this site's shadcn/ui look in Tailwind classes. The model never sees a class name:
// it only sees the signatures and descriptions below, through the generated prompt.

export const DESK_TOOLS = [
  {
    name: 'get_price',
    description: 'Latest price for one asset, from the exchange feed. Runs in the app, not in the model.',
    inputSchema: { type: 'object', properties: { symbol: { type: 'string', description: 'Ticker, e.g. "SOL"' } }, required: ['symbol'] },
    outputSchema: { type: 'object', properties: { symbol: { type: 'string' }, price: { type: 'number' }, changePct: { type: 'number', description: '24h change in percent' }, asOf: { type: 'string' } } },
  },
  {
    name: 'get_candles',
    description: 'Closing prices for one asset over a range, oldest first.',
    inputSchema: { type: 'object', properties: { symbol: { type: 'string' }, range: { type: 'string', enum: ['1D', '7D', '30D'] } }, required: ['symbol', 'range'] },
    outputSchema: { type: 'object', properties: { points: { type: 'array', items: { type: 'number' } } } },
  },
  {
    name: 'get_funding',
    description: 'Perpetual futures funding rate (per 8 hours, percent) and open interest (USD) for several assets.',
    inputSchema: { type: 'object', properties: { symbols: { type: 'array', items: { type: 'string' } } }, required: ['symbols'] },
    outputSchema: { type: 'object', properties: { rows: { type: 'array', items: { type: 'object', properties: { symbol: { type: 'string' }, rate8h: { type: 'number' }, openInterest: { type: 'number' } } } } } },
  },
];

export const DESK_PREAMBLE =
  "You are the assistant inside a crypto trading app's chat panel. Answer the user's question about crypto markets concisely. " +
  'Live market data comes from the app\'s tools through Query(); never type a price, change or rate yourself. ' +
  'Orders go through OrderTicket, which the app confirms with the user.';

export const DESK_RULES = [
  'Never write a number for a live price, 24h change, funding rate or open interest. Bind it from a Query result instead.',
  'For any request to buy or sell, render exactly one OrderTicket. Never make your own Approve, Confirm or Buy buttons.',
  'Mark any figure that is not from a tool (fees, throughput, history) with a Note of variant "illustrative".',
  'Keep answers short: at most 6 components inside DeskCard.',
];

export const DESK_EXAMPLES = [
  `root = DeskCard([head, quote, chart, follow])
head = Heading("ETH", "Spot, last 7 days")
q = Query("get_price", {symbol: "ETH"}, {price: 0, changePct: 0, asOf: ""})
c = Query("get_candles", {symbol: "ETH", range: "7D"}, {points: []})
quote = Quote("ETH", q.price, q.changePct, q.asOf)
chart = PriceChart("ETH", c.points, "7D")
follow = FollowUps(["Show 30 days", "Compare with BTC"])`,
];

export function createDeskLibrary({ React, defineComponent, createLibrary, useTriggerAction, useIsStreaming, z }) {
  const h = React.createElement;
  const fmtUsd = (n, d = 2) => (typeof n === 'number' && isFinite(n) ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
  const fmtPct = (n) => (typeof n === 'number' && isFinite(n) ? (n >= 0 ? '+' : '') + n.toFixed(2) + '%' : '—');
  const cell = (v) => (typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 4 }) : String(v ?? ''));
  // Tiny markdown: **bold**, `code`, line breaks. Enough for a chat answer; the model is told to keep text short.
  const md = (s) => String(s ?? '').split(/\n+/).map((line, i) =>
    h('p', { key: i, className: 'leading-relaxed' }, line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, j) =>
      part.startsWith('**') ? h('strong', { key: j, className: 'font-semibold text-foreground' }, part.slice(2, -2))
        : part.startsWith('`') ? h('code', { key: j, className: 'font-mono text-[12px] text-primary' }, part.slice(1, -1))
          : part)));

  const Heading = defineComponent({
    name: 'Heading',
    description: 'Title line of the answer, with an optional subtitle.',
    props: z.object({ title: z.string(), subtitle: z.string().optional() }),
    component: ({ props }) => h('div', { className: 'mb-1' },
      h('div', { className: 'text-[15px] font-semibold text-foreground' }, props.title),
      props.subtitle && h('div', { className: 'text-xs text-muted-foreground' }, props.subtitle)),
  });

  const Text = defineComponent({
    name: 'Text',
    description: 'A short paragraph. Supports **bold** and `code`.',
    props: z.object({ markdown: z.string() }),
    component: ({ props }) => h('div', { className: 'space-y-1.5 text-[13.5px] text-ink-2' }, md(props.markdown)),
  });

  const Quote = defineComponent({
    name: 'Quote',
    description: 'Big price readout for one asset. Bind price, changePct and asOf from a get_price Query.',
    props: z.object({ symbol: z.string(), price: z.number(), changePct: z.number().optional(), asOf: z.string().optional() }),
    component: ({ props }) => {
      const up = (props.changePct ?? 0) >= 0;
      return h('div', { className: 'flex items-end justify-between rounded-md border bg-muted/50 px-3 py-2.5' },
        h('div', null,
          h('div', { className: 'font-mono text-[11px] uppercase tracking-wider text-muted-foreground' }, props.symbol + ' / USD'),
          h('div', { className: 'font-mono text-2xl text-foreground tabular-nums' }, props.price ? fmtUsd(props.price) : '…')),
        h('div', { className: 'text-right' },
          h('div', { className: 'font-mono text-sm tabular-nums ' + (up ? 'text-good' : 'text-danger') }, fmtPct(props.changePct)),
          props.asOf && h('div', { className: 'font-mono text-[10px] text-muted-foreground' }, props.asOf)));
    },
  });

  const PriceChart = defineComponent({
    name: 'PriceChart',
    description: 'Line chart of closing prices. Bind points from a get_candles Query.',
    props: z.object({ symbol: z.string(), points: z.array(z.number()), range: z.enum(['1D', '7D', '30D']).optional() }),
    component: ({ props }) => {
      const pts = (props.points || []).filter((n) => typeof n === 'number');
      const W = 320, H = 84;
      let d = '';
      if (pts.length > 1) {
        const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
        d = pts.map((p, i) => (i ? 'L' : 'M') + ((i / (pts.length - 1)) * W).toFixed(1) + ',' + (H - 6 - ((p - lo) / span) * (H - 12)).toFixed(1)).join('');
      }
      return h('div', { className: 'rounded-md border px-3 pt-2 pb-1' },
        h('div', { className: 'flex justify-between font-mono text-[10.5px] text-muted-foreground' },
          h('span', null, props.symbol + ' close'), h('span', null, props.range || '')),
        pts.length > 1
          ? h('svg', { viewBox: `0 0 ${W} ${H}`, className: 'w-full h-[84px]', preserveAspectRatio: 'none' },
            h('path', { d, fill: 'none', stroke: '#f6c453', strokeWidth: 1.6, vectorEffect: 'non-scaling-stroke' }))
          : h('div', { className: 'h-[84px] grid place-items-center text-xs text-muted-foreground' }, 'loading…'));
    },
  });

  const DataTable = defineComponent({
    name: 'DataTable',
    description: 'Read-only table. rows is a list of rows, each a list of cells in column order.',
    props: z.object({ columns: z.array(z.string()), rows: z.array(z.array(z.union([z.string(), z.number()]))) }),
    component: ({ props }) => h('div', { className: 'overflow-x-auto rounded-md border' },
      h('table', { className: 'w-full text-[12.5px]' },
        h('thead', null, h('tr', { className: 'bg-muted/60' }, (props.columns || []).map((c, i) =>
          h('th', { key: i, className: 'px-2.5 py-1.5 text-left font-medium text-muted-foreground' }, c)))),
        h('tbody', null, (props.rows || []).map((r, i) => h('tr', { key: i, className: 'border-t' },
          (r || []).map((v, j) => h('td', { key: j, className: 'px-2.5 py-1.5 ' + (typeof v === 'number' ? 'font-mono tabular-nums' : '') }, cell(v)))))))),
  });

  // The one component that can move money. Its Approve and Deny buttons belong to the component, not to the
  // model: the model can only fill in typed props, and the host receives a fixed event type with those props.
  const OrderTicket = defineComponent({
    name: 'OrderTicket',
    description: 'An order for the user to confirm. The app draws its own Approve and Deny buttons and places nothing until the user approves.',
    props: z.object({
      side: z.enum(['buy', 'sell']),
      symbol: z.string(),
      qty: z.number(),
      orderType: z.enum(['market', 'limit']),
      limitPrice: z.number().optional(),
    }),
    component: function OrderTicketView({ props }) {
      const trigger = useTriggerAction();
      const streaming = useIsStreaming();
      const [state, setState] = React.useState('pending');
      const send = (decision) => {
        setState(decision);
        trigger(decision === 'approved' ? 'Approve order' : 'Deny order', undefined,
          { type: 'order_decision', params: { decision, side: props.side, symbol: props.symbol, qty: props.qty, orderType: props.orderType, limitPrice: props.limitPrice ?? null } });
      };
      const row = (k, v) => h('div', { className: 'flex justify-between' }, h('span', { className: 'text-muted-foreground' }, k), h('span', { className: 'font-mono text-foreground' }, v));
      return h('div', { className: 'rounded-md border border-amber/40 bg-amber/5 p-3 space-y-2', 'data-order': state },
        h('div', { className: 'flex items-center justify-between' },
          h('div', { className: 'text-[13px] font-semibold text-foreground' }, 'Order ticket'),
          h('span', { className: 'rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ' + (state === 'approved' ? 'text-good border-good/40' : state === 'denied' ? 'text-danger border-danger/40' : 'text-amber border-amber/40') }, state)),
        h('div', { className: 'space-y-1 text-[12.5px]' },
          row('Side', props.side?.toUpperCase()), row('Asset', props.symbol), row('Quantity', cell(props.qty)),
          row('Type', props.orderType + (props.orderType === 'limit' && props.limitPrice ? ' @ ' + fmtUsd(props.limitPrice) : ''))),
        h('div', { className: 'flex gap-2 pt-1' },
          h('button', { disabled: streaming || state !== 'pending', onClick: () => send('approved'), 'data-act': 'approve',
            className: 'flex-1 rounded-md bg-primary px-3 py-1.5 text-[12.5px] font-medium text-primary-foreground disabled:opacity-40' }, 'Approve'),
          h('button', { disabled: streaming || state !== 'pending', onClick: () => send('denied'), 'data-act': 'deny',
            className: 'flex-1 rounded-md border px-3 py-1.5 text-[12.5px] disabled:opacity-40' }, 'Deny')));
    },
  });

  const Note = defineComponent({
    name: 'Note',
    description: 'A short callout. Use variant "illustrative" for any figure not from a tool.',
    props: z.object({ variant: z.enum(['info', 'warning', 'illustrative']), text: z.string() }),
    component: ({ props }) => h('div', { className: 'rounded-md border-l-2 bg-muted/40 px-3 py-2 text-[12.5px] ' + (props.variant === 'warning' ? 'border-danger text-danger' : props.variant === 'illustrative' ? 'border-amber text-amber' : 'border-sky text-sky') },
      h('span', { className: 'font-mono text-[10px] uppercase tracking-wider mr-2 opacity-80' }, props.variant), props.text),
  });

  const Sources = defineComponent({
    name: 'Sources',
    description: 'Links the answer relies on. Only URLs from a tool or the user.',
    props: z.object({ items: z.array(z.object({ title: z.string(), url: z.string() })) }),
    component: ({ props }) => h('div', { className: 'flex flex-wrap gap-1.5' }, (props.items || []).map((s, i) =>
      h('a', { key: i, href: s.url, target: '_blank', rel: 'noopener', className: 'rounded border px-2 py-0.5 text-[11.5px] text-sky hover:bg-accent' }, s.title))),
  });

  const FollowUps = defineComponent({
    name: 'FollowUps',
    description: 'Up to 3 suggested next questions. Clicking one sends it as the next message.',
    props: z.object({ items: z.array(z.string()) }),
    component: function FollowUpsView({ props }) {
      const trigger = useTriggerAction();
      return h('div', { className: 'flex flex-wrap gap-1.5 pt-1' }, (props.items || []).slice(0, 3).map((t, i) =>
        h('button', { key: i, onClick: () => trigger(t), className: 'rounded-full border px-2.5 py-1 text-[11.5px] text-muted-foreground hover:text-foreground hover:bg-accent' }, t)));
    },
  });

  const children = z.union([Heading.ref, Text.ref, Quote.ref, PriceChart.ref, DataTable.ref, OrderTicket.ref, Note.ref, Sources.ref, FollowUps.ref]);
  const DeskCard = defineComponent({
    name: 'DeskCard',
    description: 'The answer card. Every answer is one DeskCard.',
    props: z.object({ children: z.array(children) }),
    component: ({ props, renderNode }) => h('div', { className: 'space-y-2.5' }, renderNode(props.children)),
  });

  return createLibrary({
    root: 'DeskCard',
    components: [DeskCard, Heading, Text, Quote, PriceChart, DataTable, OrderTicket, Note, Sources, FollowUps],
  });
}
