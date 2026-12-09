import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SECONDS_PER_REP } from '../workout/timeline'
import { parseKnowledgeFile, selectKnowledge } from './knowledge'
import { MAX_COACH_ROUTINES_PRO } from './plan'
import { buildCoachPrompt } from './prompt'
import { DEFAULT_COACH_FORM } from './schema'
import type { CoachForm } from './schema'

// The knowledge base as the server reads it: the Markdown files in `server/assets/coach/knowledge`.
const knowledge = ['00-rules.md', '10-goals.md', '20-limitations.md', '30-levels.md'].map(name => parseKnowledgeFile(name, readFileSync(new URL(`../../server/assets/coach/knowledge/${name}`, import.meta.url), 'utf8')))

describe('parseKnowledgeFile', () => {
  it('reads the dimensions of the header and keeps the Markdown without it', () => {
    const file = parseKnowledgeFile('notes.md', '<!-- applies: goal=a,b, level=x | source: https://example.com | updated: 2026-01-01 -->\n\n# Notes\n\nBody.\n')
    expect(file).toEqual({ name: 'notes.md', applies: { goal: ['a', 'b'], level: ['x'] }, body: '# Notes\n\nBody.' })
    // Without a header a file applies to every form.
    expect(parseKnowledgeFile('plain.md', '# No header').applies).toEqual({})
  })

  it('gives every shipped file a header that names its sources', () => {
    for (const { name, applies } of knowledge) {
      expect(applies, name).not.toEqual({})
      expect(readFileSync(new URL(`../../server/assets/coach/knowledge/${name}`, import.meta.url), 'utf8'), name).toMatch(/^<!-- applies: [^|]+ \| source: .+ \| updated: \d{4}-\d{2}-\d{2} -->/m)
    }
    expect(knowledge.find(({ name }) => name === '20-limitations.md')?.applies).toEqual({ limitation: ['knee', 'lower-back', 'shoulder', 'wrist', 'ankle'] })
  })
})

describe('selectKnowledge', () => {
  const names = (form: CoachForm): string[] => selectKnowledge(knowledge, form).map(({ name }) => name)

  it('always sends the rules and leaves out the limitations until one is ticked', () => {
    expect(names(DEFAULT_COACH_FORM)).toEqual(['00-rules.md', '10-goals.md', '30-levels.md'])
    expect(names({ ...DEFAULT_COACH_FORM, limitations: [] })).toEqual(['00-rules.md', '10-goals.md', '30-levels.md'])
    expect(names({ ...DEFAULT_COACH_FORM, limitations: ['knee'] })).toEqual(['00-rules.md', '10-goals.md', '20-limitations.md', '30-levels.md'])
    // Whatever the goal, level, equipment or scope, the other three apply.
    for (const patch of [{ goal: 'mobility', level: 'advanced' }, { equipment: 'gym', scope: 'plan' }] as const) {
      expect(names({ ...DEFAULT_COACH_FORM, ...patch, limitations: ['wrist', 'ankle'] })).toEqual(['00-rules.md', '10-goals.md', '20-limitations.md', '30-levels.md'])
    }
  })

  it('matches a dimension only when the form answers one of its values', () => {
    const base = '# Notes'
    const files = [
      parseKnowledgeFile('a.md', `<!-- applies: goal=strength -->\n${base}`),
      parseKnowledgeFile('b.md', `<!-- applies: goal=*, level=advanced -->\n${base}`),
      parseKnowledgeFile('c.md', `<!-- applies: goal=strength, level=beginner,advanced -->\n${base}`),
      parseKnowledgeFile('d.md', `<!-- applies: equipment=basic,gym -->\n${base}`)
    ]
    const namesOf = (form: CoachForm): string[] => selectKnowledge(files, form).map(({ name }) => name)
    expect(namesOf({ ...DEFAULT_COACH_FORM, goal: 'strength', level: 'advanced', equipment: 'basic' })).toEqual(['a.md', 'b.md', 'c.md', 'd.md'])
    expect(namesOf({ ...DEFAULT_COACH_FORM, goal: 'strength', level: 'beginner', equipment: 'none' })).toEqual(['a.md', 'c.md'])
    expect(namesOf({ ...DEFAULT_COACH_FORM, goal: 'mobility', level: 'intermediate', equipment: 'gym' })).toEqual(['d.md'])
  })
})

describe('buildCoachPrompt', () => {
  const customExercises = [{ id: '1', name: 'Farmer carry', mode: 'time' as const }]

  it('puts the stable text first: notes, then the catalogue, then the saved exercises, then the request', () => {
    const { system, user } = buildCoachPrompt({ form: DEFAULT_COACH_FORM, locale: 'en', isPro: false, maxRoutines: 1, notes: selectKnowledge(knowledge, DEFAULT_COACH_FORM).map(({ body }) => body), customExercises })
    const order = ['# Coach rules', '# Notes on goals', '# Notes on levels', '## Offered catalogue', '## Saved exercises']
    const positions = order.map(title => system.indexOf(title))
    expect(positions.every(position => position >= 0)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    expect(system.indexOf('- push-up | reps | Upper body – push')).toBeGreaterThan(0)
    expect(system).toContain('- Farmer carry | time')
    expect(system).not.toContain('| updated:')
    // A routine is sized the way the app estimates it: the rule sits in the notes and beside the session length.
    expect(system).toContain(`count a rep exercise as ${SECONDS_PER_REP} seconds per rep`)
    expect(user).toContain(`- Sizing a routine to the session length: count a rep exercise as ${SECONDS_PER_REP} seconds per rep`)
    expect(user.indexOf('## Limits for this plan')).toBeLessThan(user.indexOf('## The request'))
    expect(user).toContain('- Routines in the answer: exactly 1')
    expect(user).toContain('- Each routine: 1 to 3 exercises, 1 to 3 rounds, 0 to 5 tags')
    expect(user).toContain('- Limitations: none')
    expect(user).toContain('- Language of routine names, tags and the note: English')
  })

  it('describes the form, the account and the equipment it offers', () => {
    const { system, user } = buildCoachPrompt({
      form: { ...DEFAULT_COACH_FORM, goal: 'lose-fat', level: 'advanced', daysPerWeek: 5, sessionMinutes: 45, equipment: 'basic', limitations: ['knee', 'wrist'], scope: 'plan' },
      locale: 'cs',
      isPro: true,
      maxRoutines: 5,
      notes: [],
      customExercises: []
    })
    expect(system).toContain('- pull-up | reps | With equipment')
    expect(system).toContain('(none)')
    expect(user).toContain('- Account: Pro')
    // One routine per training day.
    expect(user).toContain('- Routines in the answer: 1 to 5')
    expect(user).toContain('- Each routine: 1 to 50 exercises, 1 to 50 rounds, 0 to 5 tags')
    expect(user).toContain('- Goal: lose-fat')
    expect(user).toContain('- Days per week: 5')
    expect(user).toContain('- Session length: 45 minutes')
    expect(user).toContain('- Equipment: a pull-up bar, bands and dumbbells')
    expect(user).toContain('- Limitations: knee, wrist (follow the notes on limitations)')
    expect(user).toContain('- Scope: a program of routines that share one program tag')
    expect(user).toContain('- Language of routine names, tags and the note: Czech')
  })

  it('states the cap of the account: 3 routines on a free account, 7 on Pro', () => {
    // A program for every day of the week, on an account that can save as much as it is offered.
    const input = { form: { ...DEFAULT_COACH_FORM, scope: 'plan' as const, daysPerWeek: 7 }, locale: 'en' as const, maxRoutines: MAX_COACH_ROUTINES_PRO, notes: [], customExercises: [] }
    expect(buildCoachPrompt({ ...input, isPro: true }).user).toContain('- Routines in the answer: 1 to 7')
    expect(buildCoachPrompt({ ...input, isPro: false }).user).toContain('- Routines in the answer: 1 to 3')
  })

  it('offers no exercise that needs equipment to someone without any', () => {
    const { system } = buildCoachPrompt({ form: DEFAULT_COACH_FORM, locale: 'en', isPro: false, maxRoutines: 1, notes: [], customExercises: [] })
    expect(system).toContain('- squat | reps | Lower body')
    expect(system).not.toContain('- pull-up |')
    expect(system).not.toContain('- goblet-squat |')
  })
})
