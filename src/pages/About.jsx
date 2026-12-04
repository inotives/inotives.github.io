import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePage } from '../hooks/useMarkdown'
import { getAllPosts } from '../utils/content'
import MarkdownRenderer from '../components/MarkdownRenderer'
import AboutScene from '../components/AboutScene'
import PersonalityCard from '../components/PersonalityCard'
import Resume from './Resume'
import { PERSONALITY_RESULTS } from '../data/personalities'

// Tabs on /about; the active one lives in ?tab= so it can be linked to
const TABS = [
  { id: 'me', label: 'About me' },
  { id: 'resume', label: 'Resume' },
  { id: 'personalities', label: 'Personalities' },
]

// Pick a scene from the section heading, so renaming or adding sections in
// about.md keeps working without code changes
const SCENE_RULES = [
  [/flowdesk|mcp/i, 'network'],
  [/paxos|itbit|stablecoin/i, 'coins'],
  [/web|visuali[sz]ation|before/i, 'grid'],
  [/open source|project/i, 'clusters'],
  [/ai workflow|agent/i, 'agents'],
  [/stack|focus|platform/i, 'lattice'],
  [/site|notes/i, 'notes'],
]

function sceneFor(heading) {
  return SCENE_RULES.find(([pattern]) => pattern.test(heading))?.[1] || 'stream'
}

// Split the markdown at level-2 headings: the text before the first one is the intro
function splitSections(content) {
  const [intro, ...rest] = content.split(/^(?=## )/m)
  return {
    intro: intro.trim(),
    sections: rest.map((chunk, i) => {
      const heading = chunk.match(/^## (.+)$/m)?.[1] || ''
      return { id: `section-${i}`, scene: sceneFor(heading), content: chunk }
    }),
  }
}

export default function About() {
  const { page, loading } = usePage('about')
  const posts = getAllPosts()
  const [scene, setScene] = useState('stream')
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.some((t) => t.id === searchParams.get('tab')) ? searchParams.get('tab') : 'me'

  function selectTab(id) {
    setSearchParams(id === 'me' ? {} : { tab: id }, { replace: true })
    if (id === 'me') setScene('stream')
  }
  const { intro, sections } = useMemo(() => splitSections(page?.content || ''), [page])

  useEffect(() => {
    if (tab !== 'me' || !sections.length || !('IntersectionObserver' in window)) return undefined
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setScene(entry.target.dataset.scene)
        })
      },
      { rootMargin: '-45% 0px -45% 0px' }
    )
    document.querySelectorAll('.about-section').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sections, tab])

  if (!loading && !page) {
    return <p className="empty-state">The about page is missing. Check content/pages/about.md.</p>
  }

  const title = <h1 className="page-title">{page?.title || 'About me'}</h1>
  const tabBar = (
    <div className="about-tabs" role="tablist" aria-label="About sections">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`about-tab-${t.id}`}
          aria-selected={tab === t.id}
          aria-controls={`about-panel-${t.id}`}
          className={`topic-button ${tab === t.id ? 'is-active' : ''}`}
          onClick={() => selectTab(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )

  // The resume needs the full width for its timeline and section rail, so it skips the scene
  if (tab === 'resume') {
    return (
      <div className="about-resume">
        <header className="about-tabs-header">
          {title}
          {tabBar}
        </header>
        <div id="about-panel-resume" role="tabpanel" aria-labelledby="about-tab-resume">
          <Resume embedded />
        </div>
      </div>
    )
  }

  return (
    <div className="about-layout">
      <div className="about-text">
        <header className="about-intro about-section" data-scene="stream">
          {title}
          {tabBar}
          {tab === 'me' && intro && <MarkdownRenderer content={intro} />}
        </header>
        {tab === 'me' ? (
          <div id="about-panel-me" role="tabpanel" aria-labelledby="about-tab-me" className="about-panel">
            {sections.map((section) => (
              <section key={section.id} className="about-section" data-scene={section.scene}>
                <MarkdownRenderer content={section.content} />
              </section>
            ))}
          </div>
        ) : (
          <div
            id="about-panel-personalities"
            role="tabpanel"
            aria-labelledby="about-tab-personalities"
            className="about-panel personality-list"
          >
            <p className="section-copy">
              Results from personality tests I&apos;ve taken, summarised in my own words. Each card links to the
              original report.
            </p>
            {PERSONALITY_RESULTS.map((result) => (
              <PersonalityCard key={result.id} result={result} />
            ))}
          </div>
        )}
      </div>
      <AboutScene scene={tab === 'me' ? scene : 'clusters'} posts={posts} />
    </div>
  )
}
