// Personality test results shown on /about?tab=personalities, one card each.
// To add a new test, append an entry. `traits` and `details` are optional:
// a card without them still shows its result, summary and source link.
//
// Summaries are written in my own words; the full report stays at `url`.

export const PERSONALITY_RESULTS = [
  {
    id: '16personalities',
    test: '16Personalities',
    url: 'https://www.16personalities.com/profiles/bd3ea55a9d187',
    code: 'INTJ-A',
    name: 'Architect',
    variant: 'Assertive',
    summary:
      'Strategic and independent. I look for how a system works, then for how to make it work better, and I plan several steps ahead. I trust my own judgement, like working on hard problems alone, and hold myself to a high standard.',
    traits: [
      {
        scale: 'Energy',
        sides: ['Extraverted', 'Introverted'],
        result: 'Introverted',
        percent: 64,
        note: 'Prefers fewer, deeper conversations and quieter settings.',
      },
      {
        scale: 'Mind',
        sides: ['Intuitive', 'Observant'],
        result: 'Intuitive',
        percent: 60,
        note: 'Drawn to patterns, ideas and what could come next.',
      },
      {
        scale: 'Nature',
        sides: ['Thinking', 'Feeling'],
        result: 'Thinking',
        percent: 58,
        note: 'Decides on logic and evidence; puts what works ahead of keeping the peace.',
      },
      {
        scale: 'Tactics',
        sides: ['Judging', 'Prospecting'],
        result: 'Judging',
        percent: 60,
        note: 'Organised and decisive; likes a plan more than improvising.',
      },
      {
        scale: 'Identity',
        sides: ['Assertive', 'Turbulent'],
        result: 'Assertive',
        percent: 51,
        note: 'Mostly calm under pressure, though only just on the assertive side.',
      },
    ],
    details: [
      {
        heading: 'Strengths',
        items: [
          'Pairs long-range vision with practical planning',
          'Curious about how things work, and keen to improve them',
          'Self-reliant: comfortable owning a hard problem end to end',
          'Plans for contingencies before they happen',
        ],
      },
      {
        heading: 'Watch for',
        items: [
          'Direct, logic-first communication can come across as detached',
          'Social niceties can feel unnecessary, even when I care',
          'High standards for myself and others can tip into stress or burnout',
        ],
      },
    ],
  },
]
