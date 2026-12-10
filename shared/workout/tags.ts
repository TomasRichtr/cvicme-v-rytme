export const sameTag = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export const hasTag = (tags: readonly string[], name: string): boolean => tags.some(tag => sameTag(tag, name))
