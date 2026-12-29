// Suggest exact names from the active request only. No suggestion grants permission.
export function feasible(prompt,paths){
 const task=prompt.split(/\n\s*(?:Completed|Continuity|Prior output|Background|Current checkpoint)\b/i)[0]
 if(!paths.length||!paths.every(p=>/\.(md|txt)$/i.test(p)))return ''
 const doc=/^(?:please\s+)?(?:explain|outline|document|describe|summarize|draft|write (?:a |the )?(?:guide|docs?|readme)|(?:edit|revise|update|fix|change|improve) (?:the )?(?:docs?|readme|wording|typo|grammar))/i
 if(doc.test(task.trim()))return ''
 if(/\b(?:implement|automate|refactor|debug|deploy|integrate|executable|offline workflow|add (?:a |the )?(?:button|feature|api)|run (?:local )?tests?)\b/i.test(task))
  return 'Only documentation is selected. Plan one implementation step with source files, or request a documentation change.'
 return ''
}

// Human outcomes are claims for review, never evidence or execution permission.
export function contractFor(prompt,paths,profile,criteria=''){
 if(typeof criteria!=='string'||criteria.length>1200)throw Error('Keep acceptance criteria within 1,200 characters.')
 const error=feasible(prompt,paths)
 if(error)throw Error(error)
 const lines=criteria.split(/\n/).map(x=>x.trim()).filter(Boolean)
 if(lines.length>8)throw Error('Split this task into at most eight outcomes.')
 const outcome=prompt.split(/\n\s*(?:Completed|Continuity|Prior output|Background|Current checkpoint)\b/i)[0].trim()
 if(!lines.length)lines.push(outcome||prompt)
 return {version:1,profile,write:[...paths],criteria:lines.map((text,i)=>({id:i+1,text}))}
}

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
