import { api } from './rooms.js'
export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/room') return env.ASSETS.fetch(req)
    const db = env.DB
    await db
      .prepare(
        'CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT, rev INTEGER, expires INTEGER)',
      )
      .run()
    return api(req, {
      read: (code) =>
        db.prepare('SELECT data,rev FROM rooms WHERE code=? AND expires>?').bind(code, Date.now()).first(),
      async write(code, data, rev) {
        let expiry = Date.now() + 7200000
        let result = await (
          rev
            ? db
                .prepare('UPDATE rooms SET data=?,rev=rev+1,expires=? WHERE code=? AND rev=?')
                .bind(data, expiry, code, rev)
            : db.prepare('INSERT OR IGNORE INTO rooms VALUES(?,?,1,?)').bind(code, data, expiry)
        ).run()
        if (!rev) await db.prepare('DELETE FROM rooms WHERE expires<=?').bind(Date.now()).run()
        return !!result.meta.changes
      },
    })
  },
}
