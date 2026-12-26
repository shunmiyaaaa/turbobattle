// Art stays in the private asset bundle. No calls to the source game's servers.
let directory
const art = (name) => new URL('./art/' + name, import.meta.url).href
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const valid = (id) => typeof id === 'string' && /^[a-zA-Z][a-zA-Z0-9-]*$/.test(id)
export function face(id) {
  if (!valid(id)) return ''
  return `<span class="fate-face" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:hidden;border-radius:50%"><img decoding="async" alt="" style="display:block;width:100%;height:100%;object-fit:cover" src="${art('face-' + id + '.webp')}"></span>`
}
export function model(id) {
  if (!valid(id)) return ''
  return `<fate-actor aria-hidden="true" style="display:block;width:100%;height:100%;pointer-events:none"><img alt="" decoding="async" src="${art(id + '.webp')}" data-id="${id}" style="display:block;width:100%;height:100%;object-fit:contain"></fate-actor>`
}

function surface(w, h) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d')
}

// Cut tips before limbs so a child never remains painted on its parent.
async function split(img, rig) {
  const [w, h] = rig.size
  const images = await Promise.all(
    rig.layers.map(async (l) => {
      if (!l.box) return null
      const layer = new Image()
      layer.src = art(img.dataset.id + '-' + l.name + '.webp')
      await layer.decode()
      return layer
    }),
  )
  const rest = surface(w, h)
  const parts = []
  if (rig.layers[0].cut) rest.drawImage(img, 0, 0, w, h)
  const underlay = rest.createPattern(img, 'no-repeat')
  underlay.setTransform(new DOMMatrix().scale(w / img.naturalWidth, h / img.naturalHeight))
  for (let i = rig.layers.length - 1; i >= 0; i--) {
    const l = rig.layers[i]
    if (l.box) {
      parts.unshift({ ...l, layer: images[i] })
      continue
    }
    const path = new Path2D()
    const xs = [],
      ys = []
    for (const [x, y] of l.cut) {
      path.lineTo(x, y)
      xs.push(x)
      ys.push(y)
    }
    path.closePath()
    const x = Math.floor(Math.min(...xs)),
      y = Math.floor(Math.min(...ys))
    const box = [x, y, Math.ceil(Math.max(...xs)) - x, Math.ceil(Math.max(...ys)) - y]
    const layer = surface(box[2], box[3])
    layer.translate(-x, -y)
    layer.clip(path)
    layer.drawImage(rest.canvas, 0, 0)
    parts.unshift({ ...l, layer: layer.canvas, box })
    // Leave a narrow underlap at each joint.
    rest.globalCompositeOperation = 'destination-out'
    rest.fill(path)
    rest.globalCompositeOperation = 'destination-over'
    rest.save()
    rest.clip(path)
    rest.lineWidth = Math.ceil(w * 0.016)
    rest.strokeStyle = underlay
    rest.stroke(path)
    rest.restore()
  }
  return { base: rest.canvas, parts }
}

// Same character across adjacent screens or opposing teams shares immutable
// pieces. Never cache the animated output canvas or hold a detached DOM node.
const atlas = new Map()
function pieces(img, rig) {
  const key = img.dataset.id
  const pending =
    atlas.get(key) ||
    split(img, rig).catch((error) => {
      atlas.delete(key)
      throw error
    })
  atlas.delete(key)
  atlas.set(key, pending)
  if (atlas.size > 6) atlas.delete(atlas.keys().next().value)
  return pending
}

function angle(keys, time) {
  if (!keys || time < 0) return 0
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1],
      [t1, b] = keys[i]
    if (time <= t1) return a + ((b - a) * (time - t0)) / (t1 - t0)
  }
  return 0
}
function animateParts(ctx, frame, matrices, now, action, age) {
  const base = ctx.getTransform()
  for (const l of frame.parts) {
    const [x, y] = l.pivot
    const time = now - (l.delay || 0)
    const keys = l.tracks?.idle
    const breathe = keys
      ? angle(keys, (time + keys.at(-1)[0]) % keys.at(-1)[0])
      : (l.swing || 0) * Math.sin(time / 620)
    const attack = angle(l.tracks?.[action], age - (l.delay || 0))
    ctx.setTransform(matrices.get(l.parent) || base)
    ctx.translate(x, y)
    ctx.rotate(((0.6 * breathe + 0.75 * attack) * Math.PI) / 180)
    ctx.translate(-x, -y)
    matrices.set(l.name, ctx.getTransform())
  }
  for (const behind of [true, false]) {
    if (!behind) {
      ctx.setTransform(base)
      ctx.drawImage(frame.base, 0, 0)
    }
    for (const l of frame.parts)
      if (!!l.behind === behind) {
        ctx.setTransform(matrices.get(l.name))
        ctx.drawImage(l.layer, ...l.box)
      }
  }
}

// Animate only articulated models in JS. All the other models retain the
// browser's decoded image and use a compositor-driven idle animation.
const visible = new Set()
let handle = 0,
  last = -100
function tick(now) {
  handle = 0
  if (!visible.size || reduce.matches || document.hidden) return
  if (now - last >= 32) {
    last = now
    for (const actor of visible) actor.draw(now)
  }
  handle = requestAnimationFrame(tick)
}
function resume() {
  if (visible.size && !handle && !document.hidden && !reduce.matches) handle = requestAnimationFrame(tick)
}
reduce.addEventListener('change', resume)
document.addEventListener('visibilitychange', resume)
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting, boundingClientRect } of entries) {
    target.active = isIntersecting && target.isConnected
    target.toggleAttribute('data-visible', target.active)
    if (!target.active) visible.delete(target)
    else if (target.ctx) visible.add(target)
    else if (!target.pending && boundingClientRect.height >= 55 && !reduce.matches) {
      target.pending = target.prepare().catch(() => {
        /* Keep the still image on a decode failure. */
      })
    }
  }
  resume()
})

class Actor extends HTMLElement {
  connectedCallback() {
    this.addEventListener(
      'error',
      (e) => {
        if (e.target.tagName === 'IMG') this.dataset.missing = e.target.dataset.id.slice(0, 2).toUpperCase()
      },
      { capture: true, once: true },
    )
    observer.observe(this)
  }
  async prepare() {
    const img = this.firstElementChild
    if (img?.tagName !== 'IMG') return
    const id = img.dataset.id
    directory ??= fetch(art('motion.json')).then((r) => r.json())
    const rig = (await directory)[id]
    if (!rig?.period || !this.isConnected) return
    const phase = (id.charCodeAt(0) + id.length * 13) * 173
    this.style.setProperty('--actor-period', 3400 * rig.period + 'ms')
    this.style.setProperty('--actor-phase', -phase + 'ms')
    if (rig.role === 'jelly') this.dataset.motion = 'bounce'
    else if (['wing', 'storm', 'fin', 'orb', 'spell'].includes(rig.role)) this.dataset.motion = 'hover'
    else this.dataset.motion = 'idle'
    if (!rig.layers) return
    await img.decode()
    if (!this.isConnected) return
    const frame = await pieces(img, rig)
    if (!this.isConnected) return
    this.frame = frame
    this.phase = phase
    this.matrices = new Map()
    const [w, h] = rig.size
    this.ctx = surface(w, h)
    const canvas = this.ctx.canvas
    canvas.style.cssText = img.style.cssText
    this.draw(performance.now())
    img.replaceWith(canvas)
    if (this.active) visible.add(this)
    resume()
  }
  disconnectedCallback() {
    this.active = false
    visible.delete(this)
    observer.unobserve(this)
  }
  draw(now) {
    const { ctx, frame } = this
    const { width: w, height: h } = ctx.canvas
    const cue = this.closest('.attack') ? 'source' : this.closest('.hurt') ? 'hit' : ''
    if (cue && cue !== this.cue) {
      this.action = cue
      this.start = now
    }
    this.cue = cue
    ctx.resetTransform()
    ctx.clearRect(0, 0, w, h)
    // Keep the soles planted while allowing headroom for wing and blade travel.
    ctx.translate(0.009 * w, 0.018 * h)
    ctx.scale(0.982, 0.982)
    animateParts(ctx, frame, this.matrices, now + this.phase, this.action, now - this.start)
  }
}
customElements.define('fate-actor', Actor)
