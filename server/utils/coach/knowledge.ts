import { parseKnowledgeFile, selectKnowledge } from '#shared/coach/knowledge'
import type { CoachForm } from '#shared/coach/schema'

const DIRECTORY = 'coach/knowledge'

// Filename order puts the rules before the topic notes in the prompt.
export const loadCoachNotes = async (form: CoachForm): Promise<string[]> => {
  const storage = useStorage('assets:server')
  const keys = (await storage.getKeys(DIRECTORY)).filter(key => key.endsWith('.md')).sort()
  const files = await Promise.all(keys.map(async key => parseKnowledgeFile(key, (await storage.getItem<string>(key)) ?? '')))
  return selectKnowledge(files, form).map(({ body }) => body)
}
