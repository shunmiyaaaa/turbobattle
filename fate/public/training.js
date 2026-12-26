import { icon } from './icons.js'

const marks = ['sword', 'shield', 'book']
const labels = ['剣', '盾', '魔法書']

export function train({ dialog, sequences, name, stat, values, fx, onFinish }) {
  const panel = document.createElement('section')
  panel.className = 'training'
  panel.setAttribute('aria-label', '集中鍛錬')
  panel.innerHTML = `
    <h2>${icon('star', 20)} 集中鍛錬 ${icon('star', 20)}</h2>
    <div class="tr-recipient"><strong></strong>の<span></span>　<b></b></div>
    <ol class="tr-levels">${sequences
      .map(
        (_, i) => `
      <li><span>${icon('star', 16)}${i + 1}回成功</span><b></b></li>`,
      )
      .join('')}</ol>
    <div class="tr-field">
      <div class="tr-stage" aria-live="polite" aria-atomic="true"></div>
      <div class="tr-slots" aria-hidden="true"></div>
      <div class="tr-keys">${marks
        .map(
          (mark, i) => `
        <button type="button" disabled>${icon(mark, 48)}${labels[i]}</button>`,
        )
        .join('')}</div>
    </div>
    <p class="tr-note"></p>
    <div class="tr-pace"></div>
    <button type="button" class="gold tr-next"></button>
    <button type="button" class="tr-end link"></button>`
  dialog.replaceChildren(panel)
  const q = (selector) => panel.querySelector(selector)
  const keys = [...q('.tr-keys').children]
  const tiers = [...q('.tr-levels').children]
  const stage = q('.tr-stage')
  const slots = q('.tr-slots')
  const next = q('.tr-next')
  const end = q('.tr-end')
  const note = q('.tr-note')
  const answers = []
  let attempt = [],
    phase = 'intro',
    timer
  q('.tr-recipient strong').textContent = name
  q('.tr-recipient span').textContent = stat
  tiers.forEach((tier, i) => (tier.querySelector('b').textContent = values[i + 1]))

  // Keep the result local until the player commits. A page transition or a
  // training timeout owned by the caller closes the dialog without a reward.
  const active = () => phase !== 'closed' && dialog.open && panel.parentNode === dialog
  function cleanup() {
    phase = 'closed'
    clearTimeout(timer)
    observer.disconnect()
    dialog.removeEventListener('cancel', escape)
    dialog.removeEventListener('keydown', keydown)
    dialog.removeEventListener('close', externalClose)
    panel.remove()
  }
  function finish() {
    if (!active()) return
    cleanup()
    dialog.close()
    onFinish(answers.length, answers)
  }
  function escape(event) {
    if (!active()) return
    event.preventDefault()
    finish()
  }
  function keydown(event) {
    if (event.key === 'Escape') escape(event)
  }
  function externalClose() {
    if (!active()) cleanup()
  }
  // A native close event may arrive after the same dialog has been reopened.
  const observer = new dialog.ownerDocument.defaultView.MutationObserver(externalClose)
  function later(fn, delay) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (active()) fn()
    }, delay)
  }
  function progress() {
    const n = answers.length
    q('.tr-recipient b').textContent = n ? values[0] + ' → ' + values[n] : values[0]
    tiers.forEach((tier, i) => {
      tier.classList.toggle('earned', i < n)
      tier.classList.toggle('goal', i === n && phase !== 'miss')
    })
    end.textContent = n
      ? 'ここで確定　' + stat + ' ' + values[n]
      : phase === 'intro'
        ? '鍛錬せずに進む'
        : 'ここで終了（強化なし）'
  }
  function setPhase(value) {
    phase = value
    panel.dataset.phase = value
    keys.forEach((key) => {
      key.disabled = value !== 'input'
      key.classList.remove('lit', 'wrong')
    })
    next.hidden = value === 'watch' || value === 'input'
    q('.tr-pace').hidden = !next.hidden
    if (next.hidden)
      q('.tr-pace').textContent =
        '第' + (answers.length + 1) + '段階　' + (value === 'watch' ? '記憶中' : '入力中')
    end.hidden = value === 'miss' || value === 'complete'
    progress()
  }
  function resetSlots() {
    slots.innerHTML = sequences[answers.length].map((_, i) => '<span>' + (i + 1) + '</span>').join('')
  }
  function focusButton(button) {
    button.focus({ preventScroll: true })
  }
  function startRound() {
    if (!active() || !['intro', 'success'].includes(phase)) return
    attempt = []
    const sequence = sequences[answers.length]
    setPhase('watch')
    resetSlots()
    stage.textContent = '第' + (answers.length + 1) + '段階　' + sequence.length + 'つ覚えよう'
    note.textContent = '光る順番を覚えてください'
    function show(index) {
      const mark = sequence[index]
      const slot = slots.children[index]
      keys[mark].classList.add('lit')
      slot.classList.add('current')
      stage.textContent = index + 1 + 'つ目　' + labels[mark]
      fx('hit')
      later(() => {
        keys[mark].classList.remove('lit')
        slot.classList.remove('current')
        slot.classList.add('seen')
        if (index + 1 < sequence.length) later(() => show(index + 1), 230)
        else
          later(() => {
            setPhase('input')
            resetSlots()
            stage.textContent = 'あなたの番'
            note.textContent = '光った順にタップ　あと' + sequence.length + 'つ'
            focusButton(keys[0])
          }, 420)
      }, 560)
    }
    later(() => show(0), 750)
  }

  function settle(mistake) {
    clearTimeout(timer)
    const n = answers.length
    const complete = n === sequences.length
    setPhase(mistake ? 'miss' : complete ? 'complete' : 'success')
    if (mistake) {
      const sequence = sequences[n]
      const i = attempt.length - 1
      stage.textContent = i + 1 + 'つ目の正解は「' + labels[sequence[i]] + '」'
      keys[attempt[i]].classList.add('wrong')
      slots.innerHTML = sequence
        .map((m, j) => '<span class="' + (i === j ? 'missed' : '') + '">' + icon(marks[m], 24) + '</span>')
        .join('')
      note.textContent = n ? n + '回成功！　ここまでの強化は残ります。' : '今回は強化なし。次の機会に挑もう。'
    } else {
      stage.textContent = complete ? '全問正解！　集中の極み' : '正解！　' + n + '回成功'
      note.textContent = complete
        ? '集中ボーナスが最大になりました。'
        : '次は' + sequences[n].length + 'つ。成功で' + stat + 'が' + values[n + 1] + 'に！'
    }
    next.textContent = mistake || complete ? (n ? stat + ' ' + values[n] + ' で確定' : '結果へ') : '次へ進む'
    fx(mistake ? 'slam' : complete ? 'jackpot' : 'draw')
    focusButton(next)
  }
  function choose(index) {
    if (!active() || phase !== 'input') return
    const sequence = sequences[answers.length]
    const i = attempt.length
    attempt.push(index)
    if (sequence[i] !== index) return settle(true)
    slots.children[i].innerHTML = icon(marks[index], 24)
    slots.children[i].classList.add('filled')
    if (attempt.length === sequence.length) {
      answers.push(attempt)
      return settle(false)
    }
    keys.forEach((key, j) => key.classList.toggle('lit', j === index))
    later(() => keys[index].classList.remove('lit'), 160)
    fx('hit')
    stage.textContent = '正解　' + attempt.length + ' / ' + sequence.length
    note.textContent = '光った順にタップ　あと' + (sequence.length - attempt.length) + 'つ'
  }

  keys.forEach((key, i) => (key.onclick = () => choose(i)))
  next.onclick = () => (['complete', 'miss'].includes(phase) ? finish() : startRound())
  end.onclick = finish
  stage.textContent = '光った順にタップ'
  note.textContent = 'まずは3つ。正解するたびに強化！ 途中でやめても成功した分は残ります。'
  next.textContent = '鍛錬を始める'
  setPhase('intro')
  resetSlots()
  dialog.addEventListener('cancel', escape)
  dialog.addEventListener('keydown', keydown)
  dialog.addEventListener('close', externalClose)
  dialog.showModal()
  dialog.scrollTop = 0
  observer.observe(dialog, { attributes: true, attributeFilter: ['open'], childList: true })
  focusButton(next)
}
