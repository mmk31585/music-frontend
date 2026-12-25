import crypto from 'node:crypto'

const S3 = 'http://127.0.0.1:19000'
const BUCKET = 'muse-c7'
const API = 'http://127.0.0.1:18080/api/v1'
const T_SMALL = '33333333-3333-3333-3333-333333333331'
const T_LARGE = '33333333-3333-3333-3333-333333333332'

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16)
const log = (s, l, v) => console.log(`[${s}] ${l}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)

function makeWav(seconds, sampleRate = 8000) {
  const n = seconds * sampleRate
  const ds = n * 2
  const b = Buffer.alloc(44 + ds)
  b.write('RIFF', 0); b.writeUInt32LE(36 + ds, 4); b.write('WAVE', 8)
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22); b.writeUInt32LE(sampleRate, 24); b.writeUInt32LE(sampleRate * 2, 28)
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(ds, 40)
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 4000), 44 + i * 2)
  return b
}

function pct(arr, p) {
  const s = [...arr].sort((a, b) => a - b)
  return Number(s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)].toFixed(2))
}

async function main() {
  const smallWav = makeWav(3)  // 48,044 B
  const largeWav = makeWav(15) // 240,044 B

  // 1. Seed objects into S3-compatible server
  const p1 = await fetch(`${S3}/${BUCKET}/tracks/c7-small.wav`, { method: 'PUT', headers: { 'Content-Type': 'audio/wav' }, body: smallWav })
  const p2 = await fetch(`${S3}/${BUCKET}/tracks/c7-large.wav`, { method: 'PUT', headers: { 'Content-Type': 'audio/wav' }, body: largeWav })
  log('S3_SEED', 'put_objects', { small: p1.status, large: p2.status, smallBytes: smallWav.length, largeBytes: largeWav.length })

  // 2. Full stream + checksum via real Go API -> S3Storage
  const f1 = await fetch(`${API}/player/tracks/${T_SMALL}/stream`)
  const b1 = Buffer.from(await f1.arrayBuffer())
  log('LIFECYCLE', 'small_full', { status: f1.status, bytes: b1.length, shaMatch: sha(b1) === sha(smallWav), magic: b1.subarray(0, 4).toString('ascii') })

  const f2 = await fetch(`${API}/player/tracks/${T_LARGE}/stream`)
  const b2 = Buffer.from(await f2.arrayBuffer())
  log('LIFECYCLE', 'large_full', { status: f2.status, bytes: b2.length, shaMatch: sha(b2) === sha(largeWav) })

  // 3. Range requests (206 head, 206 mid-seek, 416 bad)
  const rHead = await fetch(`${API}/player/tracks/${T_SMALL}/stream`, { headers: { Range: 'bytes=0-1023' } })
  const rbHead = Buffer.from(await rHead.arrayBuffer())
  const rMid = await fetch(`${API}/player/tracks/${T_LARGE}/stream`, { headers: { Range: 'bytes=8192-16383' } })
  const rbMid = Buffer.from(await rMid.arrayBuffer())
  const rBad = await fetch(`${API}/player/tracks/${T_SMALL}/stream`, { headers: { Range: 'bytes=999999-1000000' } })
  log('LIFECYCLE', 'ranges', {
    headStatus: rHead.status, headCR: rHead.headers.get('content-range'), headBytes: rbHead.length,
    midStatus: rMid.status, midBytes: rbMid.length, midShaMatch: sha(rbMid) === sha(largeWav.subarray(8192, 16384)),
    badStatus: rBad.status,
  })

  // 4. Security checks
  const unauthCover = await fetch(`${API}/player/tracks/${T_SMALL}/cover`)
  const unauthUpload = await fetch(`${API}/uploads/drafts`, { method: 'POST' })
  const missingTrack = await fetch(`${API}/player/tracks/00000000-0000-0000-0000-000000000000`)
  const leakCheck = await f1.headers.get('x-amz-secret')
  const errText = await unauthUpload.text()
  log('SECURITY', 'checks', {
    unauthCover: unauthCover.status, unauthUpload: unauthUpload.status, missingTrack: missingTrack.status,
    secretLeaked: Boolean(leakCheck) || errText.includes('c7-test-secret'),
  })

  // 5. Storage outage (503) & recovery
  await fetch(`${S3}/__admin/fault?mode=503`)
  const duringOutage = await fetch(`${API}/player/tracks/${T_SMALL}/stream`)
  const outageBody = await duringOutage.text()
  await fetch(`${S3}/__admin/fault?mode=ok`)
  const afterRecover = await fetch(`${API}/player/tracks/${T_SMALL}/stream`, { headers: { Range: 'bytes=0-1023' } })
  log('RECOVERY', 's3_outage_503', {
    outageStatus: duringOutage.status,
    secretInOutageBody: outageBody.includes('c7-test-secret'),
    recoveredStatus: afterRecover.status,
  })

  // 6. Concurrency benchmark: 30 parallel Range requests
  const tAll0 = performance.now()
  const lat = []
  let ok = 0, fail = 0
  await Promise.all(Array.from({ length: 30 }, async (_, i) => {
    const id = i % 2 === 0 ? T_SMALL : T_LARGE
    const t0 = performance.now()
    const res = await fetch(`${API}/player/tracks/${id}/stream`, { headers: { Range: 'bytes=0-4095' } })
    await res.arrayBuffer()
    lat.push(performance.now() - t0)
    if (res.status === 206) ok++; else fail++
  }))
  const totalMs = performance.now() - tAll0
  log('PERF', 'concurrent_30_ranges', {
    total: 30, ok, fail, throughput_rps: Number((30 / (totalMs / 1000)).toFixed(1)),
    p50_ms: pct(lat, 50), p95_ms: pct(lat, 95), p99_ms: pct(lat, 99),
  })
}

main().catch((e) => {
  console.error('CYCLE7_ERR:', e)
  process.exit(1)
})
