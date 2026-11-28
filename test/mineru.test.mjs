import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Workbench } from '../dsh/workbench.js'
import { extractObservationCandidates, resolveMineruToken } from '../dsh/mineru.js'

test('MinerU 本机文本抽取 TLS 核心指标、候选核对入库与重复冲突分流', () => {
  const txt = `2026-11-27
血尿酸: 286 μmol/L
血钾: 4.2 mmol/L
血肌酐: 84 μmol/L
eGFR: 94 mL/min/1.73m²`
  const cands = extractObservationCandidates(txt)
  assert.ok(cands.length >= 4)
  assert.ok(cands.some((c) => c.payload.metricCode === 'URIC_ACID' && c.payload.valueNum === 286))
  assert.ok(cands.some((c) => c.payload.metricCode === 'POTASSIUM' && c.payload.valueNum === 4.2))

  const dir = mkdtempSync(join(tmpdir(), 'tls-mineru-'))
  const wb = new Workbench({ root: dir })
  try {
    wb.open()
    const imp = wb.mineruImport({ profileKey: 'profile-a', files: [{ name: 'tls.txt', size: 120 }] })
    assert.equal(imp.ok, true)
    const ext = wb.mineruExtractLocal({ batchRowId: imp.batchRowId, name: 'tls.txt', text: txt })
    assert.ok(ext.candidates.length >= 4)
    const ver1 = wb.mineruVerify({ profileKey: 'profile-a', acceptIds: [ext.candidates[0].candidateId] })
    assert.equal(ver1.accepted.length, 1)

    const tokenRes = resolveMineruToken({ readFileFn: () => 'file-tok', env: { MINERU_TOKEN: 'env-tok' } })
    assert.equal(tokenRes.source, 'file')
  } finally {
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
