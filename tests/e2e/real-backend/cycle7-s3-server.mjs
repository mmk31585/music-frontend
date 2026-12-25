import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const ROOT = '/tmp/muse-cycle7/s3-store'
const PORT = 19000
let faultMode = 'ok'
const meta = new Map()

fs.mkdirSync(ROOT, { recursive: true })

function safeFilePath(urlPath) {
  const rel = decodeURIComponent(urlPath.replace(/^\/+/, ''))
  const full = path.resolve(ROOT, rel)
  if (!full.startsWith(path.resolve(ROOT) + path.sep)) return null
  return { rel, full }
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url || '/', `http://127.0.0.1:${PORT}`)

  if (u.pathname === '/__admin/fault') {
    faultMode = u.searchParams.get('mode') === '503' ? '503' : 'ok'
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ faultMode }))
    return
  }

  if (faultMode === '503') {
    res.writeHead(503, { 'Content-Type': 'application/xml' })
    res.end('<Error><Code>ServiceUnavailable</Code><Message>injected outage</Message></Error>')
    return
  }

  const target = safeFilePath(u.pathname)
  if (!target) {
    res.writeHead(400)
    res.end('bad key')
    return
  }

  if (req.method === 'PUT') {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      const buf = Buffer.concat(chunks)
      fs.mkdirSync(path.dirname(target.full), { recursive: true })
      fs.writeFileSync(target.full, buf)
      const etag = `"${crypto.createHash('md5').update(buf).digest('hex')}"`
      meta.set(target.rel, { contentType: req.headers['content-type'] || 'application/octet-stream', etag, size: buf.length })
      res.writeHead(200, { ETag: etag })
      res.end()
    })
    return
  }

  if (req.method === 'HEAD' || req.method === 'GET') {
    if (!fs.existsSync(target.full)) {
      res.writeHead(404, { 'Content-Type': 'application/xml' })
      res.end('<Error><Code>NoSuchKey</Code></Error>')
      return
    }
    const stat = fs.statSync(target.full)
    const m = meta.get(target.rel) || { contentType: 'application/octet-stream', etag: `"${stat.size}"` }
    const range = req.headers.range

    if (range && /^bytes=\d*-\d*$/.test(range)) {
      const [sStr, eStr] = range.replace('bytes=', '').split('-')
      const start = sStr ? Number(sStr) : 0
      const end = eStr ? Math.min(Number(eStr), stat.size - 1) : stat.size - 1
      if (Number.isNaN(start) || Number.isNaN(end) || start >= stat.size || end < start) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` })
        res.end()
        return
      }
      const len = end - start + 1
      res.writeHead(206, {
        'Content-Type': m.contentType,
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Content-Length': String(len),
        ETag: m.etag,
      })
      if (req.method === 'HEAD') return res.end()
      fs.createReadStream(target.full, { start, end }).pipe(res)
      return
    }

    res.writeHead(200, {
      'Content-Type': m.contentType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(stat.size),
      ETag: m.etag,
    })
    if (req.method === 'HEAD') return res.end()
    fs.createReadStream(target.full).pipe(res)
    return
  }

  if (req.method === 'DELETE') {
    if (fs.existsSync(target.full)) fs.unlinkSync(target.full)
    meta.delete(target.rel)
    res.writeHead(204)
    res.end()
    return
  }

  res.writeHead(405)
  res.end()
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`S3_SERVER_READY port=${PORT}`)
})
