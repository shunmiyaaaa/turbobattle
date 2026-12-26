// Art stays in the private asset bundle. No calls to the source game's servers.
let directory
const art = (name) => new URL('./art/' + name, import.meta.url).href
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
export function model(id) {
  if (!/^[a-zA-Z][a-zA-Z0-9-]*$/.test(id)) return ''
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
  const rest = surface(w, h)
  const parts = []
  if (rig.layers[0].cut) rest.drawImage(img, 0, 0, w, h)
  const underlay = rest.createPattern(img, 'no-repeat')
  underlay.setTransform(new DOMMatrix().scale(w / img.naturalWidth, h / img.naturalHeight))
  for (const l of [...rig.layers].reverse()) {
    if (l.box) {
      const layer = new Image()
      layer.src = art(img.dataset.id + '-' + l.name + '.webp')
      await layer.decode()
      parts.unshift({ ...l, layer })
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

function angle(keys, time) {
  if (!keys || time < 0) return 0
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1],
      [t1, b] = keys[i]
    if (time <= t1) return a + ((b - a) * (time - t0)) / (t1 - t0)
  }
  return 0
}
function animateParts(ctx, rig, frame, now, action, age) {
  const matrices = new Map()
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

const visible = new Set()
let handle,
  last = -100
function tick(now) {
  handle = visible.size ? requestAnimationFrame(tick) : 0
  if (now - last < 36 || reduce.matches) return
  last = now
  for (const actor of visible) actor.draw(now)
}
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting && target.isConnected) {
      visible.add(target)
      if (!handle) handle = requestAnimationFrame(tick)
    } else visible.delete(target)
  }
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
    // The host can be inserted before its image has been parsed.
    queueMicrotask(() => this.prepare().catch(() => {}))
  }
  async prepare() {
    const img = this.firstElementChild
    if (!img || reduce.matches || !this.isConnected || img.tagName !== 'IMG') return
    directory ??= fetch(art('motion.json'))
      .then((r) => r.json())
      .catch(() => ({}))
    const [catalog] = await Promise.all([directory, img.decode()])
    const rig = catalog[img.dataset.id]
    if (!rig?.period || !this.isConnected || this.clientHeight < 55) return
    this.rig = rig
    this.img = img
    this.frame = rig.layers ? await split(img, rig) : null
    if (!this.isConnected) return
    const [w, h] = rig.size || [img.naturalWidth, img.naturalHeight]
    this.ctx = surface(w, h)
    const canvas = this.ctx.canvas
    canvas.style.cssText = img.style.cssText
    this.phase = (img.dataset.id.charCodeAt(0) + img.dataset.id.length * 13) * 173
    this.draw(performance.now())
    img.replaceWith(canvas)
    observer.observe(this)
  }
  disconnectedCallback() {
    visible.delete(this)
    observer.unobserve(this)
  }
  draw(now) {
    const { ctx, frame, rig } = this
    const { width: w, height: h } = ctx.canvas
    const cue = this.closest('.attack') ? 'source' : this.closest('.hurt') ? 'hit' : ''
    if (cue && cue !== this.cue) {
      this.action = cue
      this.start = now
    }
    this.cue = cue
    const age = now - this.start
    const cycle = (now + this.phase) / (540 * rig.period)
    const breath = (1 + Math.sin(cycle)) * 0.5
    const jelly = rig.role === 'jelly'
    const hover = ['wing', 'fin', 'storm', 'spell', 'orb'].includes(rig.role)
    const stride = age < 500 ? Math.sin((Math.PI * age) / 500) * (this.action === 'source' ? 1 : -1) : 0
    const pivot = ((rig.face?.[0] || 50) / 100) * w
    ctx.resetTransform()
    ctx.clearRect(0, 0, w, h)
    ctx.translate(pivot, h * (1 - (hover ? 0.026 * breath : 0)))
    ctx.transform(
      jelly ? 0.94 + 0.05 * breath : 0.98,
      0,
      0.006 * Math.cos(cycle) + 0.009 * stride,
      0.962 + (jelly ? 0.026 : 0.014) * breath - 0.012 * Math.abs(stride),
      0,
      0,
    )
    ctx.translate(-pivot, -h)
    if (frame) animateParts(ctx, rig, frame, now + this.phase, this.action, age)
    else ctx.drawImage(this.img, 0, 0, w, h)
  }
}
customElements.define('fate-actor', Actor)
