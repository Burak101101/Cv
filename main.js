import { rank } from './search.js'
import { createField } from './field.js'

document.documentElement.classList.add('js')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

// split the name into letters for the staggered entrance (h1 keeps its aria-label)
let n = 0
document.querySelectorAll('.name > span').forEach(s => {
  s.replaceChildren(...[...s.textContent].map((ch, k) => Object.assign(document.createElement('i'), { textContent: ch, style: `--n:${n++};--k:${k}` })))
})

// sections fade in once as they scroll into view
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
}), { rootMargin: '0px 0px -10% 0px' })
document.querySelectorAll('.reveal').forEach(el => io.observe(el))

// cursor spotlight on cards
document.querySelectorAll('.card').forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect()
  c.style.setProperty('--mx', `${e.clientX - r.left}px`)
  c.style.setProperty('--my', `${e.clientY - r.top}px`)
}))

const chunks = [...document.querySelectorAll('[data-chunk]')]
const docs = chunks.map(el => ({ id: el.id, text: [...el.querySelectorAll('.when,h3,p,li')].map(n => n.textContent).join(' ') + ' ' + (el.dataset.tags || '') }))
const title = id => document.getElementById(id).querySelector('h3').textContent
const form = document.querySelector('.ask')
const input = form.q
const list = form.querySelector('.results')
const field = createField(document.querySelector('.space'), chunks, input)

function run(q) {
  const res = rank(q, docs, 4)
  field.set(res)
  const ids = new Set(res.map(r => r.id))
  chunks.forEach(el => el.classList.toggle('hit', ids.has(el.id)))
  list.replaceChildren(...res.map((r, i) => {
    const li = document.createElement('li')
    li.style.setProperty('--s', r.score)
    li.style.setProperty('--i', i)
    const a = Object.assign(document.createElement('a'), { href: `#${r.id}`, textContent: title(r.id) })
    const pct = Object.assign(document.createElement('span'), { className: 'pct', textContent: `${Math.round(r.score * 100)}% match` })
    li.append(a, pct)
    return li
  }))
  if (q.trim() && !res.length) {
    const li = Object.assign(document.createElement('li'), { className: 'none', textContent: 'Nothing on this page matches that. Try a tool or a topic, like Python or vision.' })
    list.append(li)
  }
}

input.addEventListener('input', () => run(input.value))
form.addEventListener('submit', e => { e.preventDefault(); list.querySelector('a')?.click() })
form.querySelectorAll('.chips button').forEach(b => b.addEventListener('click', () => {
  typing = false
  input.value = b.textContent
  run(input.value)
}))

// The one orchestrated moment: on load, type a sample question and retrieve.
let typing = !still
const sample = 'Which projects use RAG?'
input.addEventListener('focus', () => { typing = false })
if (typing) {
  let c = 0
  setTimeout(function tick() {
    if (!typing) return
    input.value = sample.slice(0, ++c)
    run(input.value)
    if (c < sample.length) setTimeout(tick, 55 + Math.random() * 60)
  }, 1200)
} else {
  input.value = sample
  run(sample)
}
