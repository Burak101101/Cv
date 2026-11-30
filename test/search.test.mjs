// Run: node test/search.test.mjs
import assert from 'node:assert/strict'
import { rank, terms } from '../search.js'

const docs = [
  { id: 'bank', text: 'Agentic RAG-based banking assistant, LangChain' },
  { id: 'face', text: 'Face recognition and tracking, OpenCV' },
  { id: 'store', text: 'Storage average leverage' },
]

assert.deepEqual(terms('Which projects use RAG?'), ['rag'])
assert.equal(rank('which projects use RAG?', docs)[0].id, 'bank')
assert.equal(rank('rag', docs).length, 1, 'no substring false positives like stoRAGe')
assert.equal(rank('face tracking', docs)[0].score, 1)
assert.deepEqual(rank('', docs), [])
assert.equal(rank('Bülbül face', docs)[0].id, 'face', 'diacritics normalised')
console.log('search ok')
