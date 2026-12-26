// Small painted emblems. Facets use solid colours so several instances can
// share a document without global gradient IDs, filters or extra requests.
const ink = '#231a31'
const line = (d, color, width = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`
const shape = (d, color, outline = 'none', width = 2.6) =>
  `<path d="${d}Z" fill="${color}" stroke="${outline}" stroke-width="${width}"/>`
const disk = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const shine = (x, y, r) =>
  `<g transform="translate(${x} ${y}) scale(${r / 10})">${shape('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10', '#ffffee')}</g>`
const jewel = (x, y, s, light, mid, deep) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shape('M0-12L9 0 0 12-9 0', '#ffeda8', ink, 1.4)}
  ${shape('M0-9L6 0 0 9-6 0', deep)}
  ${shape('M0-9L6 0 0 3-6 0', mid)}
  ${shape('M0-9L0 3-6 0', light)}
  ${shape('M0-9L-2-1-6 0', '#fff')}
</g>`

const painted = {
  sword: [
    shape('M12 58L5 51 21 35 28 42', '#633358', ink),
    line('M10 47l7 2m-3-6 7 2m-3-6 7 2', '#f0aa50', 2.5),
    shape('M2 54L7 49 15 57 10 62 4 60', '#ffca56', ink),
    shape('M3 54L7 50 7 56', '#fffeca'),
    shape('M15 35L43 7 61 2 56 20 28 48', '#fffef1', ink, 3),
    shape('M59 4L55 19 27 47 21 41', '#74a6d2'),
    shape('M59 4L45 11 19 37 22 41', '#bdefff'),
    shape('M55 18L53 19 27 45 26 43', '#355183'),
    line('M29 34L56 8', '#eeffff', 1.5),
    shape(
      'M8 22L18 28 19 33 31 30 29 41 35 44 42 55 30 52 23 45 19 47 16 43 18 39 11 33',
      '#b85c23',
      ink,
      2.5,
    ),
    shape('M9 24L17 29 19 35 29 32 22 41 13 32', '#fff297'),
    shape('M26 43L33 45 40 53 29 49', '#ffd24e'),
    jewel(22, 40, 0.74, '#ffcd98', '#ff3e36', '#9f0637'),
    shine(44, 13, 10),
  ].join(''),
  shield: [
    shape('M32 2Q20 13 5 11C4 34 10 48 32 62Q59 47 59 11Q44 13 32 2', '#b46321', ink, 3),
    shape('M32 3Q21 13 6 12Q5 42 32 60', '#fff4b0'),
    shape('M32 3Q43 13 58 12Q58 29 52 37L32 57', '#f7b940'),
    shape('M32 11Q23 18 12 18Q13 40 32 52Q50 41 52 18Q42 18 32 11', '#173169', '#6b3923', 2),
    shape('M32 12Q23 19 13 19Q13 39 32 51', '#2a76c5'),
    shape('M14 19L27 17 16 30', '#62cfff'),
    shape('M32 11L36 23 50 20 39 32 44 39 35 37 32 54 28 37 20 39 25 32 14 20 28 23', '#ffdf77'),
    shape('M32 11L32 29 15 21 28 24', '#fffad6'),
    jewel(32, 30, 1.15, '#99ffff', '#21bcfa', '#2636a1'),
    disk(10, 16, 2, '#fff'),
    disk(54, 16, 2, '#fff9bf'),
    shine(23, 12, 8),
  ].join(''),
  book: [
    shape('M6 11L42 2Q46 1 48 5L61 47 23 61Q15 63 12 54L3 19Q2 14 6 11', '#5b286c', ink, 3),
    shape('M15 48L57 36Q55 42 59 46L23 58Q13 60 15 48', '#ffe8b5', ink, 2),
    line('M24 54L55 44M29 50L49 43', '#b78465', 1.4),
    shape('M34 51L43 48 46 60 40 57 36 63', '#d63754', ink, 1.5),
    shape('M5 13L44 3Q47 2 48 6L58 37 17 50Q13 51 13 54L3 18Q2 15 5 13', '#542b87', ink, 2.4),
    shape('M7 13L12 12 22 47 15 50 5 18', '#9e569b'),
    shape('M15 13L44 5 54 35 24 44', '#743ec0'),
    line('M23 44L14 12 45 4 55 36 23 45M5 20L14 17M11 42L20 39', '#ffcf61', 2.5),
    shape('M44 5L47 15 35 8M55 36L45 39 53 26M15 12L25 9 18 22M23 45L21 35 33 42', '#fff4a3'),
    `<g transform="rotate(-16 34 24)">${shape('M18 24L29 20 34 9 39 20 50 24 39 29 34 40 29 29', '#ffd461')}${jewel(34, 24, 0.98, '#8dffdd', '#24dec7', '#005582')}</g>`,
    shine(42, 13, 8),
  ].join(''),
  gold: [
    disk(32, 32, 31, ink),
    disk(32, 33, 28, '#ba611f'),
    disk(32, 30, 27, '#ffd54f'),
    shape('M5 30A27 27 0 0 1 51 11L13 49', '#fff4a1'),
    disk(32, 30, 21, '#a85324'),
    disk(32, 32, 19, '#ed921c'),
    shape('M32 11L48 30 32 50 16 30', '#fff49b'),
    shape('M32 11L48 30 32 50', '#ffc02a'),
    shape('M32 19L41 30 32 42 23 30', '#c2651c'),
    shape('M32 19L41 30 32 34', '#ffab19'),
    shine(14, 13, 10),
  ].join(''),
  med: [
    shape('M21 3H43L41 16H23', '#c3824c', ink, 3),
    shape('M20 12H44V20H41V24C68 35 56 61 32 61S-4 35 23 24V20H20', '#d6f6fc', ink, 3),
    shape('M32 21H39V26Q54 34 52 43H32', '#8eb5d5'),
    shape('M11 39C24 27 33 48 53 36Q57 57 32 59Q10 57 11 39', '#bb123a'),
    shape('M12 38Q20 31 32 37T52 36Q41 58 23 53Q13 51 12 38', '#ff424c'),
    line('M20 16H44', '#fcb339', 5),
    line('M22 16H31', '#fff5b5', 3),
    line('M18 42Q16 36 24 31', '#fff', 4),
    disk(27, 48, 3, '#ffa68c'),
    shine(45, 31, 9),
  ].join(''),
  star:
    shape('M32 1Q37 27 61 32Q37 37 32 63Q27 37 3 32Q27 27 32 1', '#ffc64f') +
    shape('M32 1V32H3Q27 27 32 1M32 63V32H61Q37 37 32 63', '#fffae2'),
  reroll:
    line('M9 28A23 23 0 0 1 51 20M55 36A23 23 0 0 1 13 44', '#ffdb78', 7) +
    shape('M55 3L56 26 34 22M9 61L8 38 30 42', '#fff1ba'),
  火:
    shape(
      'M27 2Q50 15 43 33Q51 29 51 20C87 73-5 74 9 35L17 19Q19 29 22 29Q32 20 27 2',
      '#ed3832',
      '#ff9a46',
      2,
    ) +
    shape('M31 60Q7 55 22 34L25 41Q37 31 35 21Q45 36 42 44L49 39Q51 57 31 60', '#ffaf26') +
    shape('M31 60Q20 57 34 40Q46 56 31 60', '#fffcc6'),
  水:
    shape('M32 3Q40 17 50 29A22 22 0 1 1 14 29Q25 16 32 3', '#245de6', '#88e6ff') +
    shape('M32 4Q42 21 49 28C54 55 16 58 12 37Q13 28 32 4', '#23bfff') +
    shape('M31 17Q13 36 20 40Q25 43 25 34', '#e2ffff') +
    disk(37, 47, 4, '#adffff'),
  風:
    shape(
      'M3 24Q34 27 55 4Q56 32 20 33Q42 39 62 21Q50 46 24 43Q35 51 49 44Q25 73 3 24',
      '#29ba88',
      '#95ffd1',
      2,
    ) + shape('M3 24Q36 26 54 6Q44 29 8 30M14 35Q40 39 61 22Q45 44 17 39', '#d6ffda'),
  光:
    shape(
      'M32 1L39 19 54 10 46 25 63 32 46 39 54 54 39 46 32 63 25 46 10 54 18 39 1 32 18 25 10 10 25 19',
      '#ffc432',
    ) +
    shape('M32 1L36 27 63 32 36 37 32 63 28 37 1 32 28 27', '#fff9b4') +
    disk(32, 32, 10, '#fff'),
  闇:
    shape('M37 4C12 19 39 53 60 33C51 78-8 59 6 23Q14 4 37 4', '#794de3', '#cb9cff') +
    shape('M37 4C12 19 39 53 60 33C39 65 4 28 37 4', '#42158c') +
    shape('M46 3L50 14 61 18 50 22 46 33 42 22 31 18 42 14', '#f4c3ff'),
}

const strokes = {
  menu: 'M3 5H21M3 12H21M3 19H21',
  close: 'M5 5L19 19M19 5L5 19',
  sound: 'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19',
  mute: 'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15',
  log: 'M19 17V6Q19 3 16 3H6Q4 3 4 5V18Q4 21 7 21H18Q21 21 21 17H9Q9 21 7 21M8 8H15M8 12H13',
  check: 'M3 12L9 18 21 5',
  info: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM11 11H12V17M10 17H14M12 7V7.2',
  back: 'M15 4L7 12 15 20',
  next: 'M9 4L17 12 9 20',
  users: 'M5 8A4 4 0 1 1 13 8A4 4 0 1 1 5 8ZM2 20Q2 14 9 14T16 20M16 5C21 5 21 12 16 12M18 15Q22 16 22 20',
  heart: 'M12 21C9 18 2 14 2 9C2 3 9 2 12 7C15 2 22 3 22 9C22 14 15 18 12 21Z',
  home: 'M2 11L12 3 22 11M5 9V21H10V14H14V21H19V9',
}

export function icon(key, size = 24) {
  const color = Object.hasOwn(painted, key)
  if (!color && !Object.hasOwn(strokes, key)) return ''
  const box = color ? 64 : 24
  const px = Number.isFinite(+size) && +size > 0 ? +size : 24
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" width="${px}" height="${px}" viewBox="0 0 ${box} ${box}" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;flex:none">${color ? painted[key] : line(strokes[key], 'currentColor')}</svg>`
}
