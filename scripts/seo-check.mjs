import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const errors = []

// 1. Validate index.html baseline SEO tags & JSON-LD
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
for (const pattern of [
  /<title>.+<\/title>/,
  /name="description"\s+content="[^"]+"/,
  /rel="canonical"\s+href="https:\/\/[^"]+"/,
  /property="og:title"/,
  /property="og:image"/,
  /name="twitter:card"/,
]) {
  if (!pattern.test(indexHtml)) {
    errors.push(`index.html missing required SEO pattern: ${pattern}`)
  }
}

const jsonLdMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
if (!jsonLdMatch) {
  errors.push('index.html missing baseline JSON-LD script')
} else {
  try {
    JSON.parse(jsonLdMatch[1])
  } catch (err) {
    errors.push(`index.html invalid JSON-LD: ${err.message}`)
  }
}

// 2. Validate robots.txt
const robots = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8')
if (!robots.includes('Sitemap: https://')) {
  errors.push('public/robots.txt missing absolute Sitemap directive')
}
for (const blocked of ['/admin/', '/auth', '/api/']) {
  if (!robots.includes(`Disallow: ${blocked}`)) {
    errors.push(`public/robots.txt should disallow ${blocked}`)
  }
}

// 3. Validate sitemap.xml
const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8')
const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
if (locs.length === 0) {
  errors.push('public/sitemap.xml has zero <loc> entries')
}
const seen = new Set()
for (const loc of locs) {
  if (!loc.startsWith('https://')) errors.push(`Sitemap URL not HTTPS: ${loc}`)
  if (seen.has(loc)) errors.push(`Duplicate sitemap URL: ${loc}`)
  seen.add(loc)
  if (/\/(admin|auth|onboarding|settings|library|notifications)(\/|$)/.test(loc)) {
    errors.push(`Private route leaked into sitemap: ${loc}`)
  }
}

if (errors.length > 0) {
  console.error('SEO CHECK FAILED:\n' + errors.map((e) => ` - ${e}`).join('\n'))
  process.exit(1)
}
console.log(`SEO CHECK PASSED: index.html, robots.txt, and sitemap.xml (${locs.length} URLs) valid.`)
