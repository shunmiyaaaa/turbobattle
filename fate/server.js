import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { api } from './rooms.js'
const map = new Map()
http
  .createServer(async (req, res) => {
    try {
      let path = new URL(req.url, 'http://local').pathname
      if (path === '/room') {
        let r = await api(
          new Request('http://local/room', {
            method: req.method,
            headers: req.headers,
            body: req.method === 'POST' ? req : undefined,
            duplex: 'half',
          }),
          {
            read: (k) => map.get(k),
            write(k, data, rev) {
              if ((map.get(k)?.rev || 0) !== rev) return false
              map.set(k, { data, rev: rev + 1 })
              return true
            },
          },
        )
        res.writeHead(r.status, { 'Content-Type': 'application/json' })
        res.end(await r.text())
        return
      }
      if (path === '/') path = '/index.html'
      let buf = await readFile(new URL('./public' + path, import.meta.url))
      res.writeHead(200, {
        'Content-Type':
          {
            html: 'text/html',
            js: 'text/javascript',
            css: 'text/css',
            webp: 'image/webp',
            mp3: 'audio/mpeg',
          }[path.split('.').pop()] || 'application/octet-stream',
      })
      res.end(buf)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  .listen(
    Number(
      process.argv.includes('--port')
        ? process.argv[process.argv.indexOf('--port') + 1]
        : process.env.PORT || 3000,
    ),
    '127.0.0.1',
  )
