import { appliesToForm, parseKnowledgeFile } from '#shared/coach/knowledge'
import type { CoachForm } from '#shared/coach/schema'

const DIRECTORY = 'coach/knowledge'

// The Markdown corpus in `server/assets/coach/knowledge`, read through Nitro's server assets: straight from the disk in
// development (an edit applies to the next request) and bundled with the server in a build. Only the files that apply
// to the form are returned, in file-name order, so the rules come first.
export const loadCoachNotes = async (form: CoachForm): Promise<string[]> => {
  const storage = useStorage('assets:server')
  const keys = (await storage.getKeys(DIRECTORY)).filter(key => key.endsWith('.md')).sort()
  const files = await Promise.all(keys.map(async key => parseKnowledgeFile(key, (await storage.getItem<string>(key)) ?? '')))
  return files.filter(file => appliesToForm(file, form)).map(({ body }) => body)
}
