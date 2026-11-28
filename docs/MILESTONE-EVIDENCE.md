# 里程碑证据表（MILESTONE-EVIDENCE）· 小溶护宝 TlsPal（CX-014A）v0.1.0

> 证据只认实测产物。2026-11-28 由 builder-1 在本仓实际运行；没跑过的写「未验证」。

| 里程碑 | 交付物（文件/提交号） | 验证命令 | 关键输出（原文摘录） | 未验证项及原因 |
|---|---|---|---|---|
| M0 脚手架与命名合同 | `docs/TLS-DOMAIN-CONTRACT.md`、`package.json`、`cordis.patch.yml`（`id: tls-main`，`root: dshHomePath('tls')`） | `node scripts/check-route-prefix.mjs` | `✓ 路由前缀同源（slug=tls-workbench · API_PREFIX=tls · UI=/tls/）` | — |
| M1 疾病概要与需求 | `public/primer-data.js`、`README.md ## 疾病概要`、`docs/DISEASE-PRIMER.md`、`docs/BRIEF.md`、`docs/SPEC.md` | `node scripts/check-primer-links.mjs` | 28 项结构断言 26 通过 0 失败（未联网 `--http`） | 原件链接 content-type 未用 `--http` 联网复核 |
| M2 HTML 原型与定点移植 | `prototypes/v0.1/*`、`public/*`（`scripts/migrate-public.mjs`） | `node scripts/check-ui-parity.mjs` | `✓ ui-parity：public/ 10 件与 prototypes/v0.1 定点移植一致（8 件逐字节、2 件仅白名单替换点）` | 原型未经真实用户确认（0 患者访谈 · 0 临床审核） |
| M3 SQLite 25 表 | `schema/0001_initial.sql` = `schema/schema.sql`、`schema/freeze-contract.md`、`lib/db.mjs` | `npm test`（schema / db-crud / readmodels-privacy） | 见 M5 汇总：`ℹ tests 16 / pass 16 / fail 0 / skipped 0`；`check-schema-words` 无判读列、sha256 与冻结账本一致 | — |
| M4 4 组 8 项指标 / 一图秀 / 专护页 | `public/app.js`、`public/demo-data.js`、`public/style.css`（双红线） | `node scripts/capture-shots.mjs`；对 2 档案 × 8 一级页 × 全部二级页（42 页）与 12 个弹窗做浏览器冒烟 | `✓ 0 console/page errors`；42 页 0 空页/0 `undefined|NaN`；12 弹窗均可打开 | 冒烟脚本为一次性临时脚本，未入库 |
| M5 服务端与试验快照 | `dsh/*.js`、`data/trials-2026.json`（30 条 NCT） | `npm test` | `TEST_EXIT 0`；`ℹ tests 16`、`ℹ pass 16`、`ℹ fail 0`、`ℹ skipped 0` | 30 条 NCT 由 helper 经 `search_web` 逐条核对，未逐条人工打开登记页；NCT07xxxxxx 号段为新近登记，登记状态一律「未核实」 |
| M6 双门禁与全量检查 | `package.json` `check` 首两项为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .` | `npm run check` | `CHECK_EXIT 0`；`✓ 语法检查：28 个 JS 文件全部通过`；`✓ CSS 类覆盖检查：使用 117 类，未定义 0 类（≤ 15）`；`✓ 患者可见文案红线：扫描 28 个文件，8 条禁词规则，0 命中` | — |
| M7 实渲截图与发布 | `docs/screenshots/01-overview.png`、`02-metrics-3d-flip.png`、`03-onemap.png`；`release/*.tgz`；tag `v0.1.0` | `node scripts/capture-shots.mjs`；`npm pack --pack-destination release/`；`gh release create v0.1.0` | 三张截图已由 `read_file` 肉眼审阅：双红线条首屏可见、3D 翻转卡背面文字完整无穿模、一图秀 4 条泳道无重叠且右侧标签无裁切；Release URL 见看板汇报 | **DSH Desktop 装机与真机加载：未验证**（由协调者统一收口）；`npm run audit`（check-conformance）仍有 4 项失败/1 项待人工，与样板仓同类（见 docs/DIFF-MATRIX.md），不属本次交付门禁 |

## 证据自检

- [x] 每条「完成」结论都能在本表找到对应证据行
- [x] 数字（16 测试、28 JS 文件、117 CSS 类 / 0 未定义、28 文件红线扫描）与命令输出原文一致
- [x] 未验证项已列出并写明原因
- [x] 医学来源带出处；试验快照为离线登记事实
- [x] 截图由生成脚本产出，肉眼审阅者为本里程碑执行者（证据产生者与检查者未分离，如需独立复核请另行验收）
