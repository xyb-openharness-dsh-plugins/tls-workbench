# 开发强约束清单（DEV-REQUIREMENTS-2026-11-28）· 小溶护宝 TlsPal（CX-014A）

> 本清单逐条列出不可妥协的工程与医学边界硬约束，每条均绑定可复跑的自动化验证命令或实渲截图路径；禁止口头宣称通过。

| 编号 | 硬约束说明 | 验证命令或截图路径 |
|---|---|---|
| REQ-01 | **前端语法与 CSS 类覆盖双门禁前置**：`package.json` `check` 首两项必须为前端语法检查与 CSS 类覆盖检查（未定义类 ≤ 2），杜绝语法错位与缺失样式类 | `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .` |
| REQ-02 | **文案四条不可让步（0 诊断 / 0 推荐 / 仅对照 / 0 资格判定）**：患者可见面扫描 8 条禁词规则必须 0 命中 | `node scripts/check-wording.mjs .` |
| REQ-03 | **首屏双红线常显且大字/窄屏不溢出**：看板首屏最上方同时展示红线一（高钾心律失常 / 少尿无尿急诊红旗）与红线二（拉布立酶 G6PD 缺乏绝对禁忌），且 `style.css` 定义 `.redline-bar` / `.redline-item` / `.flag` / `.contra` / `.redline-ico` | `docs/screenshots/01-overview.png` + `node scripts/check-css-classes.mjs .` |
| REQ-04 | **4 组 8 项代谢指标与 194px 定高 3D 翻转卡**：全部 8 项（`URIC_ACID`/`LDH`/`POTASSIUM`/`PHOSPHATE`/`CORR_CALCIUM`/`SCR`/`EGFR`/`URINE_24H`）均为 `chartMode:'curve'`，禁用 `×ULN` 型阈值，翻转无位移且背面展示近 4 次历史 | `docs/screenshots/02-metrics-3d-flip.png` + `npm test` |
| REQ-05 | **多指标一图秀几何与泳道规范**：5 刻度 X 轴 + 顶部 4 轨降尿酸/水化泳道 + 各系列独立归一化 + `padR=168` 右侧防重叠末端标签 + 单点不连线 | `docs/screenshots/03-onemap.png` |
| REQ-06 | **SQLite 25 表冻结与 0 判读列**：迁移文件只增不改、`schema/freeze-contract.md` 校验一致，数据库不含 `diagnosis`/`risk_level`/`severity`/`verdict` 等判定列 | `node scripts/check-schema-words.mjs . && node --test test/schema.test.mjs test/db-crud.test.mjs` |
| REQ-07 | **私密记录三出口强制隔离**：`feelings_logs` 缺省 `is_private=1`，看板摘要 / 复诊导出 / AI 上下文三出口均经 `lib/privacy.mjs` 排除 11 个分桶中的私密项 | `node --test test/readmodels-privacy.test.mjs` |
| REQ-08 | **DSH Desktop 宿主合同与 `customFrame: true` 面板**：`lib/layout.js` 为唯一参数源（`businessWidth: 0.65`、`AGENT_PANE: 0.25–0.45`），`lib/client.js` 与 `src/client.js` 严格同步，避让 macOS 窗口红绿灯并常挂载原生会话 | `node scripts/build-client.mjs --check && node scripts/check-host-contract.mjs && node scripts/check-agent-pane-contract.mjs . && node scripts/smoke-activate.mjs` |
| REQ-09 | **MinerU 六部件与密钥卫生**：本机文本抽取命中 8 项 TLS 指标，候选 `in_use=0` 经人工核对入库且重复进冲突表；Token 遵循「密钥文件先于环境变量」，`.gitignore` 忽略 `.secrets` | `node --test test/mineru.test.mjs && node scripts/check-conformance.mjs .` |
| REQ-10 | **临床研究 30 条真实 NCT 快照与展示层粗筛**：`data/trials-2026.json` 随包发出、NCT 唯一真实；`window.TRIAL_MATCH` 支持 4 个 TLS 亚型并硬排除健康人群/预防性疫苗（`pct: 0`） | `node --test test/trial-match.test.mjs && node scripts/check-trial-snapshot.mjs . --if-present && node scripts/check-trial-chain.mjs . && node scripts/check-trial-matching.mjs .` |
| REQ-11 | **36 号疾病概要四段同源与事实口径**：`public/primer-data.js`、`docs/DISEASE-PRIMER.md`、`README.md` 四段齐全、链接校验通过、趋势段无展望/评价禁词 | `node scripts/check-primer-links.mjs && node scripts/check-primer-links.mjs --data public/primer-data.js` |
| REQ-12 | **版本唯一来源与路由前缀同源**：`VERSION`、`package.json`、`lib/version.js` 与页面版本字面量一致；`API_PREFIX=tls` 为包名子串且安全资料目录拒绝主目录/桌面/下载根/tmp | `node scripts/check-version-literal.mjs && node scripts/check-route-prefix.mjs && node scripts/check-data-dir.mjs .` |
| REQ-13 | **全链发布门禁与视觉零报错**：完整检查链、16/16 单测、一致性审计全绿，Puppeteer 实渲 0 console/page errors 且 3 张截图经人工肉眼核验 | `npm run release:check && node scripts/capture-shots.mjs` |
