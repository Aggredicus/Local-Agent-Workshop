// Suggest exact names from the active request only. No suggestion grants permission.
export function scopeReview(prompt, editablePaths, selected) {
  const task = prompt.split(/\n\s*(?:Completed|Continuity|Prior output|Background|Current checkpoint)\b/i)[0]
  const matches = new Set(task.match(/[\w@+-]+(?:[./][\w@+-]+)+/g) || [])
  const named = editablePaths.filter(path => matches.has(path))
  const missing = named.filter(path => !selected.includes(path))
  const extra = named.length ? selected.filter(path => !named.includes(path)) : []
  return {named, missing, extra}
}
export function scopeWarning(review, all) {
  const notes = []
  if (review.missing.length) notes.push('Outside edit scope: ' + review.missing.join(', ') + '.')
  if (all && review.extra.length) notes.push('Also required to change: ' + review.extra.join(', ') + '.')
  return notes.join(' ')
}
