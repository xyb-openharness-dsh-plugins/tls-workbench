# API 合同 · 小溶护宝 TlsPal（CX-014A）

- 权威实现：`dsh/server.js`（REST 路由与静态分发）、`dsh/index.js`（宿主注册与鉴权）、`dsh/workbench.js`（领域服务）、`lib/api-base.js`（双形态前缀拼装）
- **双形态前缀**：
  - 宿主挂载（DSH Desktop）：`apiBase = '/api/tls'` → API 前缀 `/api/tls/api/*`；另注册精确健康检查 `GET /api/tls/health` 与 UI 静态前缀 `/tls`
  - 独立启动（开发/自测）：`apiBase = ''` → API 前缀 `/api/*`
- **鉴权合同**：宿主模式下所有请求先经 `ctx.connection.requestRejection(req)` 校验；能力不可用返回 `503`，未鉴权返回对应拒绝码，不因本机回环跳过。
- **响应头**：JSON 接口一律 `content-type: application/json; charset=utf-8` 与 `cache-control: no-store`。

## 1. 接口清单（与 `dsh/server.js` 一一对应）

| 方法与路径（相对 `apiPrefix`） | 意图 | 请求体 / 查询参数 | 成功响应（200） | 错误码 | 读写实体 | 幂等/事务 |
|---|---|---|---|---|---|---|
| `GET /health`（及宿主精确 `GET /api/tls/health`） | 版本与能力探测 | 无 | `{ ok, version, apiVersion: 'v1', capabilities }` | `405` / `503` | 无 | 只读幂等 |
| `GET /bootstrap` | 全量档案读模型 | 无 | `{ TODAY, METRIC_DEFS, METRIC_GROUPS, profiles[] }` | `405` / `500` | 全表只读 | 只读幂等 |
| `GET /trials?keyword=` | 检索临床研究快照 | `keyword`（可选关键词） | `{ available, snapshotDate, total, returned, records[], honestyNote }` | `405` / `500` | 只读 `data/trials-2026.json` | 只读幂等 |
| `GET /root` | 读取当前资料目录 | 无 | `{ dir }` | `405` | `Workbench.root` | 只读幂等 |
| `POST /root` | 切换安全资料目录 | `{ dir: string }`（绝对路径，禁主目录/桌面/下载根/tmp） | `{ dir }` | `400` / `405` | `app_setting(data_root)` + 切换 SQLite | 失败自动回滚原库 |
| `GET /subjects`（别名 `/profiles`） | 列出所有患者档案 | 无 | `{ records: [...] }` | `400` / `405` | `subjects` | 只读幂等 |
| `POST /subjects`（别名 `/profiles`） | 新建患者档案 | `{ name*, profileKey?, ageYears?, meta?, headline?, anchorDate?, anchorLabel?, cairoBishopText?, tumorBurdenText?, regimenStartText?, riskVerbatimText? }` | `{ ok: true, profileKey, profile }` | `400` / `405` | `subjects`、`metric_group_titles`、可选 `tls_diagnosis` | 写入新 `is_demo=0` 档案 |
| `DELETE /subjects?profileKey=`（别名 `/profiles`） | 删除指定档案及关联记录 | `profileKey` | `{ ok: true, deleted }` | `400` / `405` | `subjects` 及全部子表与导入批次 | 单事务删除 |
| `POST /hospitals` | 新增就诊医院 | `{ profileKey*, name*, dept?, contact? }` | `{ ok: true, id }` | `400` / `405` / `413` | `hospitals` | 追加写入 |
| `POST /records` | 统一记录写入入口 | `{ kind*, profileKey*, payload* }`（`kind` 见 §2） | `{ ok: true, kind, id }` | `400` / `405` | 对应业务表 | 追加版本 `ver=1` |
| `GET /mineru/status` | 查询 MinerU Token 配置状态 | 无 | `{ tokenUrl, configured, source, masked, tokenFile, note }` | `405` / `500` | 只读密钥文件/env | 只读（仅返后 4 位掩码） |
| `POST /mineru/token` | 保存 MinerU Token 到本机 0600 密钥文件 | `{ token }`（1–4096 字符） | `{ ok, path, masked, note }` 或 `{ ok: false, error }` | `400` / `405` | `~/.tls-workbench/mineru-token` | 覆写 0600 文件 |
| `POST /mineru/import` | 登记导入批次与文件格式过滤 | `{ profileKey*, files: [{ name, size }] }` | `{ ok: true, batchRowId, accepted[], rejected[] }` | `400` / `405` / `413` | `import_batches` | 单批次新增 |
| `POST /mineru/extract-local` | 本机文本抽取 8 项 TLS 指标候选 | `{ batchRowId*, name?, text*, dateHint? }`（上限 8 MiB） | `{ ok: true, candidates[], note }` | `400` / `405` / `413` | `import_candidates(in_use=0)`、`import_batches` | 仅落候选区 |
| `POST /mineru/cloud` | 云解析抽取候选（需已配 Token） | `{ batchRowId*, profileKey?, name?, bytesB64*, dateHint? }`（上限 32 MiB） | `{ ok: true, candidates[], markdownBytes }` | `405` / `413` / `500`（带 `kind`: `NO_TOKEN`/`AUTH`/`QUOTA`/`OFFLINE`） | `import_candidates`、`documents`、`import_batches` | 仅落候选区 |
| `POST /mineru/verify` | 人工核对候选入库与重复冲突分流 | `{ profileKey*, acceptIds: number[] }` | `{ ok: true, accepted[], conflicts[], rejected[], note }` | `400` / `405` / `413` | `lab_results`、`import_candidates`、`import_conflicts`、`import_batches` | 同指标同日同值判重进冲突表 |

未匹配上述路径的 `apiPrefix/*` 请求返回 `404 { error: 'Unknown API route' }`；非 API 路径交由 `resolveStatic()` 提供 `public/` 静态资源（拦截 `..` 与符号链接越界），并对 `.html`/`.css`/`.js`/`.mjs` 注入 `__API_BASE__`、`__VERSION__`、`__VERSION_DISPLAY__`、`__BUILD_DATE__`。

## 2. `POST /records` 支持的 `kind` 白名单（与 `lib/db.mjs` 一致）

| `kind` | 目标表 | 必填 `payload` 字段 | 说明 |
|---|---|---|---|
| `lab` | `lab_results` | `metricKey` | 8 项指标测量值登记（`value`/`unit`/`date`/`carePhase`/`method`/`org`/`refLow`/`refHigh`） |
| `treatment` | `treatment_courses` | `title` | 降尿酸/水化/肾替代事件（`courseKind`: `allopurinol`/`febuxostat`/`rasburicase`/`hydration_diuresis`/`rrt_dialysis`/`other`） |
| `hydration_io` | `hydration_io_logs` | — | 24h 入量、尿量、晨起体重、水化与利尿/碱化医嘱原话 |
| `hyperk_cardiac` | `hyperk_cardiac_logs` | — | 血钾、心率、心电图、少尿/神经肌肉与急诊处置原话 |
| `urate_g6pd` | `urate_g6pd_logs` | — | 降尿酸方案、血尿酸、G6PD 酶活性、报告结论与拉布立酶核对原话 |
| `rrt_nephro` | `rrt_nephro_logs` | — | 血肌酐、24h 尿量、肾内科会诊、肾替代指征与血透/CRRT 原话 |
| `visit_prep` | `visit_prep_items` | `content` | 复诊问题/待办条目 |
| `feeling` | `feelings_logs` | `body` | 患者/家属感受，缺省 `is_private=1` |
| `med` | `meds` | `name` | 在用药物医嘱原话 |
| `doc` | `documents` | `name` | 病历/检查原件登记 |

## 3. 读模型与写命令样例

### 写命令样例（`POST /api/tls/api/records`）
```json
{
  "kind": "hydration_io",
  "profileKey": "profile-a",
  "payload": {
    "loggedOn": "2026-10-22",
    "intakeMl": 3200,
    "urineMl": 1850,
    "weightKg": 68.4,
    "hydrationOrderNote": "静脉生理盐水 3000 mL/24h 持续水化",
    "org": "住院部血液科"
  }
}
```

### 读模型片段（`GET /api/tls/api/bootstrap`）
```json
{
  "TODAY": "2026-11-27",
  "METRIC_GROUPS": [{ "key": "urate_lysis", "title": "1. 尿酸与细胞裂解" }],
  "METRIC_DEFS": [{ "key": "URIC_ACID", "title": "血尿酸（UA）", "unit": "μmol/L", "decimals": 0, "chartMode": "curve" }],
  "profiles": [{
    "id": "profile-a",
    "name": "陈国栋（模拟档案 A）",
    "dashKeys": ["URIC_ACID", "POTASSIUM", "URINE_24H", "SCR"],
    "privateCount": 1,
    "tlsRecord": { "cairoBishopText": "..." },
    "hydrationIoLogs": [],
    "hyperkCardiacLogs": [],
    "urateG6pdLogs": [],
    "rrtNephroLogs": [],
    "metabolicPanels": []
  }]
}
```

## 4. 错误隔离与兼容策略

- **请求体限额**：普通 JSON 上限 `64 KiB`，`/mineru/extract-local` 上限 `8 MiB`，`/mineru/cloud` 上限 `32 MiB`，超限返回 `413`。
- **本地与云能力错误区分**：本机抽取始终可用；云解析失败返回结构化 `kind`（`NO_TOKEN` / `AUTH` / `QUOTA` / `OFFLINE` / `NETWORK`），提示 `MINERU_TOKEN_URL` 并支持回退本机文本抽取。
- **前端未知字段兼容**：读模型序列化按已知字段读取并容忍新增可选字段，缺值统一渲染为 `—`，不会触发脚本报错。
