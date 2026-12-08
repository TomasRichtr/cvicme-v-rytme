import type { CoachForm } from './schema'

export type KnowledgeFile = Readonly<{ name: string, applies: Readonly<Record<string, readonly string[]>>, body: string }>

// Each file opens with `<!-- applies: goal=…,level=… | source: … | updated: … -->`. Only the `applies` part is read.
const HEADER = /^<!--\s*applies:\s*([^|]*?)\s*(?:\|[^\n]*)?-->\s*/

// `goal=a,b, level=c` becomes `{ goal: ['a', 'b'], level: ['c'] }`: a value without `=` joins the dimension before it.
const parseApplies = (header: string): Record<string, string[]> => {
  const applies: Record<string, string[]> = {}
  let current: string[] | undefined
  for (const token of header.split(',').map(part => part.trim()).filter(Boolean)) {
    const [dimension = '', ...values] = token.split('=')
    if (values.length > 0) current = applies[dimension.trim()] = [values.join('=').trim()]
    else current?.push(dimension.trim())
  }
  return applies
}

export const parseKnowledgeFile = (name: string, source: string): KnowledgeFile => {
  const applies = parseApplies(HEADER.exec(source)?.[1] ?? '')
  return { name, applies, body: source.replace(HEADER, '').trim() }
}

// A form answers five dimensions; a limitation file applies when any of them is ticked.
const formDimensions = (form: CoachForm): Readonly<Record<string, readonly string[]>> => ({
  goal: [form.goal],
  level: [form.level],
  equipment: [form.equipment],
  scope: [form.scope],
  limitation: form.limitations
})

// A file applies when every dimension it names holds one of its values; `*` holds any value. A file without a header always applies.
export const appliesToForm = (file: KnowledgeFile, form: CoachForm): boolean => {
  const answers = formDimensions(form)
  return Object.entries(file.applies).every(([dimension, values]) => {
    const given = answers[dimension] ?? []
    return values.includes('*') || values.some(value => given.includes(value))
  })
}

export const selectKnowledge = (files: readonly KnowledgeFile[], form: CoachForm): KnowledgeFile[] => files.filter(file => appliesToForm(file, form))
