import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.js'

test('Worker static handoff and persistent room SQL with revision checks', async () => {
  const db = new DatabaseSync(':memory:')
  const env = {
    ASSETS: { fetch: (r) => new Response(new URL(r.url).pathname) },
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql)
        let vars = []
        return {
          bind(...v) {
            vars = v
            return this
          },
          first() {
            return stmt.get(...vars)
          },
          run() {
            return { meta: stmt.run(...vars) }
          },
        }
      },
    },
  }
  const base = 'https://test.invalid/'
  assert.equal(await (await worker.fetch(new Request(base + 'app.js'), env)).text(), '/app.js')
  const post = async (body) => {
    const res = await worker.fetch(
      new Request(base + 'room', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
      env,
    )
    assert.equal(res.status, 200)
    return res.json()
  }
  const key = crypto.randomUUID(),
    guest = crypto.randomUUID()
  const { code } = await post({ op: 'create', key })
  await post({ op: 'join', key: guest, code })
  let room = await post({ op: 'start', key, code })
  assert.equal(room.people.length, 2)
  assert.equal(room.s.seed, undefined)
  db.exec("UPDATE rooms SET data=json_set(data,'$.end',1)")
  const final = await post({ op: 'view', key: guest, code })
  assert.equal(final.result.matches.length, 1)
  assert.equal(final.people[1].team.length, 3)
  db.close()
})
