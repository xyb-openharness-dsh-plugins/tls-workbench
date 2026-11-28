#!/usr/bin/env node
/**
 * capture-shots.mjs — 生成小溶护宝 TlsPal（CX-014A）高清真实渲染截图
 * 输出目录：docs/screenshots/*.png（供视觉肉眼验收与审计复核）
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { version, displayVersion, build as buildDate } from '../lib/version.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT || 0)
const OUT_DIR = join(ROOT, 'docs', 'screenshots')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

const server = createServer(async (req, rsp) => {
  const path = decodeURIComponent((req.url || '/').split('?')[0])
  if (path === '/favicon.ico') { rsp.writeHead(204).end(); return }
  const file = join(ROOT, normalize(path).replace(/^([/\\])+/, ''))
  try {
    const ext = extname(file)
    if (ext === '.html' || ext === '.js' || ext === '.css') {
      const txt = (await readFile(file, 'utf8'))
        .replace(/__VERSION_DISPLAY__/g, displayVersion)
        .replace(/__VERSION__/g, version)
        .replace(/__BUILD_DATE__/g, buildDate)
        .replace(/__API_BASE__/g, '')
      rsp.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' }).end(txt)
    } else {
      const b = await readFile(file)
      rsp.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' }).end(b)
    }
  } catch { rsp.writeHead(404).end() }
})

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean).find(existsSync)

let puppeteer
try {
  puppeteer = createRequire('/Users/qinxiaoqiang/.workbuddy/binaries/node/workspace/')('puppeteer-core')
} catch {
  puppeteer = createRequire(import.meta.url)('puppeteer-core')
}

await new Promise((r) => server.listen(PORT, '127.0.0.1', r))
const actualPort = server.address().port
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const page = await browser.newPage()
const consoleErrors = []
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
page.on('pageerror', (err) => consoleErrors.push(String(err)))
await page.setRequestInterception(true)
page.on('request', (req) => {
  /* 静态演示态无后端：/api/* 一律 204，由前端回退演示数据，避免把「无后端」误报成资源错误 */
  if (new URL(req.url()).pathname.startsWith('/api/')) req.respond({ status: 204, body: '' })
  else req.continue()
})
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 2 })
const entryPath = existsSync(join(ROOT, 'public', 'index.html')) ? '/public/index.html' : '/prototypes/v0.1/index.html'
const base = `http://127.0.0.1:${actualPort}${entryPath}`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(OUT_DIR, { recursive: true })
const shot = async (name) => {
  await page.screenshot({ path: join(OUT_DIR, name) })
  console.log('saved docs/screenshots/' + name)
}

try {
  await page.goto(base, { waitUntil: 'networkidle0' })
  await page.waitForSelector('.brand-name')
  await sleep(300)

  // 01: 看板首屏（profile-a 陈国栋 · 52 岁男 · Burkitt 淋巴瘤高肿瘤负荷 · 诱导化疗首程 · 含双红线条）
  await page.evaluate(() => {
    if (window.TLS_APP) {
      window.TLS_APP.state.profileId = 'profile-a'
      window.TLS_APP.state.page = 'dashboard'
      window.TLS_APP.render()
    }
    window.scrollTo(0, 0)
  })
  await sleep(300)
  await shot('01-overview.png')

  // 02: 4 组 8 项代谢指标 3D 翻转卡（profile-b 林淑敏 · 66 岁女 · CLL 维奈克拉剂量爬坡门诊监测 · 非布司他 · G6PD 偏低）
  await page.evaluate(() => {
    window.TLS_APP.state.profileId = 'profile-b'
    window.TLS_APP.state.page = 'metrics'
    window.TLS_APP.state.sub.metrics = 'cards'
    window.TLS_APP.render()
    document.querySelector('.flip-card')?.click()
  })
  await sleep(750)
  await shot('02-metrics-3d-flip.png')

  // 03: 多指标一图秀（profile-a 陈国栋 · 血尿酸 / 血钾 / 24h 尿量 / 血肌酐曲线 + 降尿酸与水化泳道）
  await page.evaluate(() => {
    window.TLS_APP.state.profileId = 'profile-a'
    window.TLS_APP.state.sel = ['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR']
    window.TLS_APP.state.page = 'timeline'
    window.TLS_APP.state.sub.timeline = 'chart'
    window.TLS_APP.render()
    document.querySelector('.chart-wrap')?.scrollIntoView({ block: 'center' })
  })
  await sleep(300)
  await shot('03-onemap.png')

  if (consoleErrors.length) {
    console.error('Console errors detected:', consoleErrors)
    process.exitCode = 1
  } else {
    console.log('✓ 0 console/page errors')
  }
} finally {
  await browser.close()
  server.close()
}
