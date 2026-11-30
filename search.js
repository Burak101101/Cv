// Tiny client-side retriever: scores each CV chunk by the share of query terms it contains.
const STOP = new Set('what which who how has have had with the and for are was did does is his him he me show about use used using any burak built build made make projects project worked work on in of to a an or by i you'.split(' '))

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i')
const words = s => norm(s).split(/[^a-z0-9+#]+/).filter(Boolean)

export const terms = q => [...new Set(words(q).filter(t => t.length > 1 && !STOP.has(t)))]

// docs: [{id, text}] -> top k [{id, score (0..1), hits}]
export function rank(query, docs, k = 3) {
  const qs = terms(query)
  if (!qs.length) return []
  return docs
    .map(d => {
      const ws = words(d.text)
      const hits = qs.filter(t => ws.some(w => w.startsWith(t)))
      return { id: d.id, score: hits.length / qs.length, hits }
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
}
