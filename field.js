// Hero canvas: CV chunks as points in a pretend 2D embedding space.
// Retrieved chunks are pulled toward the query point and wired to it.
export function createField(canvas, chunks, input) {
  const ctx = canvas.getContext('2d')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clusters = { work: [.62, .2], projects: [.86, .52], skills: [.6, .74], education: [.9, .16] }
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  const nodes = chunks.map(el => ({
    id: el.id,
    label: el.querySelector('h3').textContent,
    c: clusters[el.closest('section').id],
    a: rnd() * Math.PI * 2, d: .3 + rnd() * .7,
    x: NaN, y: NaN, m: 0,
  }))
  const dust = Array.from({ length: 80 }, () => ({ fx: rnd(), fy: rnd(), p: rnd() * 6.283, z: .3 + rnd() }))

  let w = 0, h = 0, narrow = false, beside = false, fan = 0, Q = [0, 0], color = {}
  let hits = new Map(), mouse = [-1e4, -1e4], visible = true, raf = 0

  function readColors() {
    const s = getComputedStyle(document.documentElement)
    for (const k of ['ink', 'muted', 'cobalt', 'line', 'paper']) color[k] = s.getPropertyValue(`--${k}`).trim()
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const r = canvas.getBoundingClientRect()
    w = r.width; h = r.height; narrow = w < 720
    canvas.width = w * dpr; canvas.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const ir = input.getBoundingClientRect()
    const right = ir.right - r.left
    beside = !narrow && w - right > 260
    Q = beside ? [right + 130, ir.top - r.top + ir.height / 2] : [w * .82, h * (narrow ? .1 : .3)]
    // fan matches into empty space: up-right beside the input, leftward from the top-right corner
    fan = beside ? -.45 : narrow ? 2.2 : Math.PI + .3
    if (still) frame(0, 1)
  }

  function home(n, t) {
    const R = Math.min(w, h) * (narrow ? .2 : .17)
    const cx = narrow ? .12 + (n.c[0] - .6) / .3 * .76 : n.c[0]
    return [cx * w + Math.cos(n.a) * n.d * R + Math.sin(t * .0004 + n.a * 3) * 10,
            n.c[1] * h + Math.sin(n.a) * n.d * R + Math.cos(t * .0005 + n.a * 2) * 10]
  }

  function frame(t, ease = .07) {
    ctx.clearRect(0, 0, w, h)
    const k = hits.size
    const order = [...hits.keys()]

    // ambient dust with slight mouse parallax
    ctx.fillStyle = color.muted
    for (const p of dust) {
      ctx.globalAlpha = .18 * p.z
      const px = p.fx * w + Math.sin(t * .0002 + p.p) * 14 - (mouse[0] - w / 2) * .01 * p.z
      const py = p.fy * h + Math.cos(t * .00025 + p.p) * 14 - (mouse[1] - h / 2) * .01 * p.z
      ctx.beginPath(); ctx.arc(px, py, 1.2 * p.z, 0, 7); ctx.fill()
    }

    for (const n of nodes) {
      let [tx, ty] = home(n, t)
      const s = hits.get(n.id)
      if (s !== undefined) {
        const i = order.indexOf(n.id)
        const ang = fan + (i - (k - 1) / 2) * .7
        const rad = (narrow ? 60 : 95) + (1 - s) * 70
        tx = Q[0] + Math.cos(ang) * rad; ty = Q[1] + Math.sin(ang) * rad
      }
      const dx = n.x - mouse[0], dy = n.y - mouse[1], dd = Math.hypot(dx, dy)
      if (dd < 130 && dd > 0) { tx += dx / dd * (130 - dd) * .6; ty += dy / dd * (130 - dd) * .6 }
      if (Number.isNaN(n.x)) { n.x = tx; n.y = ty }
      n.x += (tx - n.x) * ease; n.y += (ty - n.y) * ease
      n.m += ((s !== undefined ? 1 : 0) - n.m) * Math.min(1, ease * 1.3)
    }

    // constellation edges inside each cluster
    ctx.strokeStyle = color.muted; ctx.lineWidth = 1
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j]
      if (a.c !== b.c) continue
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (d > 150) continue
      ctx.globalAlpha = (1 - d / 150) * .35 * (1 - Math.max(a.m, b.m))
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
    }

    // query wires
    ctx.strokeStyle = color.cobalt; ctx.lineWidth = 1.5
    for (const n of nodes) if (n.m > .01) {
      ctx.globalAlpha = n.m
      ctx.setLineDash([4, 5]); ctx.lineDashOffset = -t * .02
      ctx.beginPath(); ctx.moveTo(Q[0], Q[1]); ctx.lineTo(n.x, n.y); ctx.stroke()
    }
    ctx.setLineDash([])

    // chunk nodes + labels
    ctx.font = '500 13px "Instrument Sans", system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    for (const n of nodes) {
      ctx.globalAlpha = .45 + .55 * n.m
      ctx.fillStyle = n.m > .5 ? color.cobalt : color.ink
      ctx.beginPath(); ctx.arc(n.x, n.y, 2.5 + 3 * n.m, 0, 7); ctx.fill()
      if (n.m > .05 && !narrow) {
        ctx.globalAlpha = n.m
        ctx.fillStyle = color.ink
        const tw = ctx.measureText(n.label).width
        // label on the side facing away from the query point, flipped if it would leave the canvas
        let left = n.x < Q[0] - 5
        if (!left && n.x + 12 + tw > w - 16) left = true
        if (left && n.x - 12 - tw < 16) left = false
        const lx = left ? n.x - 12 - tw : n.x + 12
        ctx.fillText(n.label, lx, n.y)
      }
    }

    // query point, pulsing while it has results
    ctx.globalAlpha = 1; ctx.fillStyle = color.ink
    ctx.beginPath(); ctx.arc(Q[0], Q[1], 6, 0, 7); ctx.fill()
    if (k && !still) {
      const p = (t % 1800) / 1800
      ctx.globalAlpha = 1 - p; ctx.strokeStyle = color.cobalt
      ctx.beginPath(); ctx.arc(Q[0], Q[1], 6 + p * 28, 0, 7); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  function loop(t) { frame(t); raf = visible ? requestAnimationFrame(loop) : 0 }

  readColors()
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); if (still) frame(0, 1) })
  new ResizeObserver(resize).observe(canvas)
  addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect()
    mouse = [e.clientX - r.left, e.clientY - r.top]
  }, { passive: true })
  if (!still) new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible && !raf) raf = requestAnimationFrame(loop)
  }).observe(canvas)

  return {
    set(results) {
      hits = new Map(results.map(r => [r.id, r.score]))
      if (still) frame(0, 1)
    },
  }
}
