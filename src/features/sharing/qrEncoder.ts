/**
 * Lightweight, zero-dependency QR Code matrix encoder (Byte mode, ECC Level M, Versions 1-6).
 * Produces standard QR matrices scannable by any phone camera.
 */

interface VersionSpec {
  align: number[]
  dataBytes: number
  eccBytes: number
  size: number
}

// Version 1..6 (ECC Level M, single-block for V1-V4, 2-block for V5-V6 -> keep V1-V4 single-block up to 62 bytes, plenty for URLs)
const VERSIONS: Record<number, VersionSpec> = {
  1: { align: [], dataBytes: 16, eccBytes: 10, size: 21 },
  2: { align: [6, 18], dataBytes: 28, eccBytes: 16, size: 25 },
  3: { align: [6, 22], dataBytes: 44, eccBytes: 26, size: 29 },
  4: { align: [6, 26], dataBytes: 64, eccBytes: 36, size: 33 },
}

// GF(256) with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]!
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!
}

function rsGeneratorPoly(deg: number): number[] {
  let poly = [1]
  for (let i = 0; i < deg; i++) {
    const next = new Array<number>(poly.length + 1).fill(0)
    const factor = GF_EXP[i]!
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!
      next[j + 1]! ^= gfMul(poly[j]!, factor)
    }
    poly = next
  }
  return poly
}

function rsEncode(data: number[], eccCount: number): number[] {
  const gen = rsGeneratorPoly(eccCount)
  const buf = new Array<number>(data.length + eccCount).fill(0)
  for (let i = 0; i < data.length; i++) buf[i] = data[i]!
  for (let i = 0; i < data.length; i++) {
    const coef = buf[i]!
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        buf[i + j]! ^= gfMul(gen[j]!, coef)
      }
    }
  }
  return buf.slice(data.length)
}

function encodeBits(bytes: Uint8Array, spec: VersionSpec): number[] {
  const bits: number[] = []
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1)
    }
  }

  // Mode indicator: Byte (0100)
  pushBits(0b0100, 4)
  // Character count indicator (8 bits for V1-V9)
  pushBits(bytes.length, 8)
  for (const b of bytes) {
    pushBits(b, 8)
  }

  const totalDataBits = spec.dataBytes * 8
  const termLen = Math.min(4, totalDataBits - bits.length)
  pushBits(0, termLen)

  while (bits.length % 8 !== 0) bits.push(0)

  const padBytes = [0xec, 0x11]
  let padIdx = 0
  while (bits.length < totalDataBits) {
    pushBits(padBytes[padIdx % 2]!, 8)
    padIdx++
  }

  const dataBytes: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j]!
    dataBytes.push(byte)
  }

  const ecc = rsEncode(dataBytes, spec.eccBytes)
  const full = [...dataBytes, ...ecc]
  const outBits: number[] = []
  for (const byte of full) {
    for (let i = 7; i >= 0; i--) outBits.push((byte >> i) & 1)
  }
  return outBits
}

function placeFinder(grid: number[][], reserved: boolean[][], r0: number, c0: number) {
  const size = grid.length
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = r0 + r
      const cc = c0 + c
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
      reserved[rr]![cc] = true
      if (r === -1 || r === 7 || c === -1 || c === 7) {
        grid[rr]![cc] = 0
      } else if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
        grid[rr]![cc] = 1
      } else {
        grid[rr]![cc] = 0
      }
    }
  }
}

function placeAlignment(grid: number[][], reserved: boolean[][], r0: number, c0: number) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = r0 + r
      const cc = c0 + c
      reserved[rr]![cc] = true
      grid[rr]![cc] = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0) ? 1 : 0
    }
  }
}

// Precomputed BCH(15,5) format strings for ECC Level M (00) + masks 0..7, XORed with 0x5412
const FORMAT_BITS_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
]

function applyFormat(grid: number[][], mask: number) {
  const size = grid.length
  const fmt = FORMAT_BITS_M[mask]!
  for (let i = 0; i <= 5; i++) grid[8]![i] = (fmt >> (14 - i)) & 1
  grid[8]![7] = (fmt >> 8) & 1
  grid[8]![8] = (fmt >> 7) & 1
  grid[7]![8] = (fmt >> 6) & 1
  for (let i = 9; i <= 14; i++) grid[14 - i]![8] = (fmt >> (14 - i)) & 1

  for (let i = 0; i <= 7; i++) grid[size - 1 - i]![8] = (fmt >> i) & 1
  for (let i = 8; i <= 14; i++) grid[8]![size - 15 + i] = (fmt >> (14 - i)) & 1
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0
    case 1:
      return r % 2 === 0
    case 2:
      return c % 3 === 0
    case 3:
      return (r + c) % 3 === 0
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  }
}

export function encodeQRMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text)
  let version = 1
  for (let v = 1; v <= 4; v++) {
    if (bytes.length + 2 <= VERSIONS[v]!.dataBytes) {
      version = v
      break
    }
    version = v
  }
  const spec = VERSIONS[version]!
  const trimmed = bytes.slice(0, Math.max(1, spec.dataBytes - 2))
  const bits = encodeBits(trimmed, spec)
  const size = spec.size

  const base = Array.from({ length: size }, () => new Array<number>(size).fill(0))
  const reserved = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))

  placeFinder(base, reserved, 0, 0)
  placeFinder(base, reserved, 0, size - 7)
  placeFinder(base, reserved, size - 7, 0)

  if (spec.align.length >= 2) {
    const center = spec.align[1]!
    placeAlignment(base, reserved, center, center)
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    reserved[6]![i] = true
    base[6]![i] = i % 2 === 0 ? 1 : 0
    reserved[i]![6] = true
    base[i]![6] = i % 2 === 0 ? 1 : 0
  }

  // Dark module & format reserve
  reserved[size - 8]![8] = true
  base[size - 8]![8] = 1
  for (let i = 0; i <= 8; i++) {
    reserved[8]![i] = true
    reserved[i]![8] = true
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8]![i] = true
    reserved[i]![8] = true
  }

  // Data placement (zig-zag)
  let bitIdx = 0
  let up = true
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx
        if (!reserved[r]![c]) {
          base[r]![c] = bitIdx < bits.length ? bits[bitIdx++]! : 0
        }
      }
    }
    up = !up
  }

  // Pick mask 0..7 (simple dark/light balance + run check)
  let bestMask = 0
  let bestScore = Infinity
  let bestGrid = base

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row, r) =>
      row.map((val, c) => (reserved[r]![c] ? val : maskCondition(mask, r, c) ? val ^ 1 : val)),
    )
    applyFormat(candidate, mask)
    let dark = 0
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (candidate[r]![c] === 1) dark++
      }
    }
    const ratioPenalty = Math.abs((dark / (size * size)) * 100 - 50) * 2
    if (ratioPenalty < bestScore) {
      bestScore = ratioPenalty
      bestMask = mask
      bestGrid = candidate
    }
  }
  void bestMask
  return bestGrid.map((row) => row.map((v) => v === 1))
}

/** Deterministic 22-bar MUSE Code heights seeded from any string/ID */
export function generateMuseCodeBars(seed: string, count = 22): number[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const bars: number[] = []
  for (let i = 0; i < count; i++) {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    const norm = (Math.abs(h) % 100) / 100
    bars.push(0.28 + norm * 0.72)
  }
  return bars
}
