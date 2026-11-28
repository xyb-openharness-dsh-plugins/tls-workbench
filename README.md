# 小溶护宝 TlsPal · 肿瘤溶解综合征工作台

面向肿瘤溶解综合征（TLS）高风险患者及照护者的代谢指标追踪、水化出入量与急诊红旗个人健康工作台

**v0.1.0**：面向 TLS 高风险患者及照护者的本机优先个人工作台——整理 Cairo-Bishop 实验室/临床要素原文与医生结论、4 组 8 项代谢与肾功指标（UA / K⁺ / PO₄ / 校正钙 / SCr / LDH / 24h 尿量 / eGFR）、水化出入量打卡与降尿酸治疗泳道（别嘌醇 / 非布司他 / 拉布立酶）；看板首屏固定**双红线**：高钾致命心律失常 / 少尿无尿急诊红旗，以及拉布立酶（Rasburicase）遇 G6PD 缺乏的绝对禁忌。本台**不诊断、不分级、不推荐治疗**，只记录原文与医生结论。

![看板首屏（双红线）](docs/screenshots/01-overview.png)
![指标 3D 翻转卡](docs/screenshots/02-metrics-3d-flip.png)
![多指标一图秀](docs/screenshots/03-onemap.png)

需求见 [BRIEF](docs/BRIEF.md)，规格见 [SPEC](docs/SPEC.md)，任务见 [TASKS](docs/TASKS.md)，命名合同见 [TLS-DOMAIN-CONTRACT](docs/TLS-DOMAIN-CONTRACT.md)，开发规则见 [AGENTS](AGENTS.md)。

## 疾病概要

肿瘤溶解综合征（Tumor Lysis Syndrome，TLS）是血液肿瘤及敏感实体瘤治疗过程中常见的急性危急重症之一。工作台顶栏「?」可打开**整页疾病概要**，四段固定顺序：定义 → 医学资料规范和指南情况 → 目前治疗全景概要 → 发展趋势；口径约束见 [DISEASE-PRIMER.md](docs/DISEASE-PRIMER.md)。

### 定义

肿瘤溶解综合征（Tumor Lysis Syndrome，TLS）指体内大量恶性肿瘤细胞在化疗、靶向治疗（如 BCL-2 抑制剂）、免疫治疗（如 CAR-T、双特异性抗体）或自发性快速裂解后，细胞内核酸、钾离子、磷酸盐瞬间大量释放入外周循环，超出机体代谢排泄能力所引起的危急综合征。

- **四大核心代谢紊乱**：① 高尿酸血症（核酸嘌呤分解为尿酸，超饱和可在肾小管析出结晶）；② 高钾血症（胞内钾离子快速外溢，可引起肌无力与心室心律失常）；③ 高磷血症（肿瘤细胞含磷量高，大量入血导致高磷）；④ 低钙血症（高磷与游离钙螯合沉积于软组织与肾脏，导致低钙性神经肌肉兴奋性增高与抽搐）。
- **Cairo-Bishop 实验室与临床标准（2004）**：实验室 TLS（LTLS）指抗肿瘤治疗前 3 天至治疗后 7 天内，尿酸（≥476 μmol/L 或升高 25%）、血钾（≥6.0 mmol/L 或升高 25%）、血磷（≥1.45 mmol/L 或升高 25%）、校正钙（≤1.75 mmol/L 或降低 25%）四项中有两项及以上达到阈值；临床 TLS（CTLS）指在 LTLS 基础上并发肌酐升高（≥正常上限 1.5 倍）、心律失常/猝死或抽搐发作。
- **好发病种与急诊红旗**：高发于高度增殖与高肿瘤负荷的血液恶性肿瘤（如伯基特淋巴瘤、急性淋巴细胞白血病 ALL、高负荷急性髓系白血病 AML、侵袭性非霍奇金淋巴瘤）及敏感实体瘤；突发严重心悸、肢体麻木发冷、手足抽搐或尿量锐减时，必须立刻急诊求助，不可自行观察等待。

**来源**：Cairo-Bishop · Br J Haematol 2004;127(1):3-11 · 原件已取得 · [PubMed:15384972](https://pubmed.ncbi.nlm.nih.gov/15384972/) ｜ Howard SC 等 · N Engl J Med 2011;364(19):1844-1854 · 原件已取得 · [PubMed:21561350](https://pubmed.ncbi.nlm.nih.gov/21561350/)

### 医学资料规范和指南情况

| 机构 | 文件 | 版本 / 年份 | 原件 | 本台的用途 |
|---|---|---|---|---|
| Cairo-Bishop | Tumour lysis syndrome: new therapeutic strategies and classification | 2004 年 | [PubMed 全文收录 ↗](https://pubmed.ncbi.nlm.nih.gov/15384972/) | 明确实验室 TLS 与临床 TLS 代谢指标阈值与时间窗口 |
| NEJM | The Tumor Lysis Syndrome (Howard et al.) | 2011 年 | [PubMed 全文收录 ↗](https://pubmed.ncbi.nlm.nih.gov/21561350/) | 对齐病理生理机制、水化出入量监测与电解质监护要点 |
| ASCO | Management of Pediatric and Adult Tumor Lysis Syndrome | 经典指南 | [官方支持治疗入口 ↗](https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues) | 对齐危险度分层标准（低/中/高危）与降尿酸策略描述 |
| BSH | Guidelines on the management of tumour lysis syndrome in children and adults | 2015 / 2025 更新 | [PubMed 全文收录 ↗](https://pubmed.ncbi.nlm.nih.gov/25876990/) | 核对代谢监测频度、防延误安全核对与肾替代治疗指征 |
| US FDA | Elitek (rasburicase) Prescribing Information | 官方批件说明书 | [FDA 官方 PDF 原件 ↗](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/103946s5153lbl.pdf) | 事实陈述拉布立酶说明书黑框警告与 G6PD 缺乏症禁忌 |
| NCI CTCAE | Common Terminology Criteria for Adverse Events | v5.0 | [官方 PDF 原件 ↗](https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf) | 高尿酸血症、高钾血症、高磷血症、低钙血症与急性肾损伤对照 |
| ClinicalTrials.gov | Tumor Lysis Syndrome 临床研究检索快照 | 2026-11-28 | [官方检索入口 ↗](https://clinicaltrials.gov/search?cond=Tumor+Lysis+Syndrome) | 展示临床研究三要素与粗筛对账（登记状态未核实） |

- 本工作台仅原话照录生化检验报告（UA、K+、PO4、Ca、SCr、LDH）、24 小时出入量与医生医嘱，不作自主诊断与分级判定。
- 临床试验条目源自官方检索快照，状态未核实，不作为就医推荐依据。

**来源**：见上表逐行。

### 目前治疗全景概要

按**受累器官与病情轻重**分组，只列公开文献与临床指南中陈述的干预手段类别（平列呈现、不排序、不比较优劣）：

- **危险度分层与预防性水化**：指南依据肿瘤增殖速率、基线肿瘤负荷、外周血白细胞/LDH 水平及预定化疗方案将患者分为低危、中危与高危层级；静脉水化为各级指南一致列出的基础措施（旨在维持充足尿量以加速代谢废物排泄），同时需连续记录 24 小时出入水量与体重波动；对于碳酸氢钠碱化尿液，近年指南指出碱化可促使磷酸钙在肾小管沉淀，已不再作常规推荐。
- **降尿酸药物分类与特征**：黄嘌呤氧化酶抑制剂（如别嘌醇、非布司他）通过阻断嘌呤转化为尿酸的途径减少新尿酸生成，但不降解体内已存在的尿酸结晶；重组尿酸氧化酶（拉布立酶 rasburicase）通过酶促反应催化体内现有尿酸氧化为高溶解度的尿囊素，起效较为迅速。
- **拉布立酶黑框警告与 G6PD 缺乏禁忌（事实陈述）**：FDA 及药品说明书黑框警告明确载明，拉布立酶禁用于葡萄糖-6-磷酸脱氢酶（G6PD）缺乏症患者；因其催化过程产生的过氧化氢在 G6PD 缺乏者红细胞内无法有效清除，可诱发严重的急性溶血性贫血与高铁血红蛋白血症。高危人群使用前须由医生评估或筛查。
- **电解质紊乱应对与肾替代治疗**：高钾血症可采取促钾内移、排钾树脂或拮抗心律毒性等急诊对症手段；严重高磷血症限制外源性摄入并可配合磷结合剂，在未控制的高磷血症下严禁盲目静脉补钙（以防钙磷乘积过高加剧软组织与肾脏钙化）；对于药物难以控制的严重高钾、高磷、严重酸中毒或急性少尿无尿性肾衰竭，血液净化（如血液透析、持续肾替代治疗 CRRT）为指南列出的终末救治通道。

> 以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。

**来源**：ASCO · Guidelines for the Management of Pediatric and Adult Tumor Lysis Syndrome · [ASCO 官方支持治疗入口](https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues) ｜ BSH · Guidelines on the management of TLS · [PubMed:25876990](https://pubmed.ncbi.nlm.nih.gov/25876990/)

### 发展趋势

只记录已发生的事实，每项均标明公开日期与版本号：

1. 2025 年 9 月：英国血液学学会（BSH）于《British Journal of Haematology》（2025;207(4):1248–1258）发表更新版儿童与成人恶性血液病肿瘤溶解综合征管理指南，强化了基于国家患者安全警报的防延误、防遗漏多学科安全核对制度。
2. 2020 年 12 月：中国国家药品监督管理局（NMPA）批准注射用重组尿酸氧化酶（拉布立酶，进口药品注册证号：SJ20200028）上市，用于恶性肿瘤患者高尿酸血症的控制。
3. 2017 年 11 月：美国国家癌症研究所（NCI）正式发布 CTCAE v5.0，对高尿酸血症、高钾血症、高磷血症与低钙血症维持 1–4 级绝对生化指标对照标准。
4. 截至 2026-11-28：ClinicalTrials.gov 以检索词「Tumor Lysis Syndrome」检索到 137 条相关研究登记，其中干预性研究 102 条、观察性研究 35 条；阶段分布包含 I 期 28 条、II 期 39 条、III 期 15 条、IV 期 8 条及其他 47 条。
5. 2004 年 10 月：Cairo 与 Bishop 于《British Journal of Haematology》（2004;127(1):3–11）确立 Cairo-Bishop 分级标准，奠定了实验室 TLS 与临床 TLS 国际通行的分类口径。

**来源**：BSH 2025 更新指南 · [PubMed:25876990](https://pubmed.ncbi.nlm.nih.gov/25876990/) ｜ NCI CTCAE v5.0 · [官方 PDF 原件](https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf) ｜ ClinicalTrials.gov · [官方检索入口](https://clinicaltrials.gov/search?cond=Tumor+Lysis+Syndrome)

## 开发顺序

先共创SPEC和候选数据关系，再交付HTML交互工作台；由用户确认对应版本/模块后，复核SCHEMA/API并实现生产功能。确认记录见docs/PROTOTYPE-REVIEW.md；模型不依赖前端Tab/流程。模板骨架不是业务已确认。

## 当前能力

- **双红线**：看板首屏常驻「急诊红旗（高钾致命心律失常 / 少尿无尿）」与「拉布立酶 G6PD 缺乏绝对禁忌」，安全专护相关页同步显示。
- **Cairo-Bishop 要素整理**：实验室四要素与临床要素、医生风险结论、G6PD 检测结果均为病历原话照录，系统不推算、不分级；指标徽章仅「对照」Cairo-Bishop 2004 绝对阈值。
- **4 组 8 项指标 + 3D 翻转卡 + 一图秀**：每条曲线按该指标全期独立归一化，治疗泳道（别嘌醇 / 非布司他 / 拉布立酶 / 水化 / 肾内科）与数据分层，单点不连线。
- **水化出入量打卡、高钾与心电记录、G6PD 与降尿酸核对、肾内科会诊记录**：四类日志落本机 SQLite（25 张表，0 判读列，私密记录三出口隔离）。
- **30 条临床试验离线快照**（`data/trials-2026.json`）：只陈述登记事实，登记状态一律未核实，不判断入组资格。
- 双演示档案（均为虚构合成示例，0 患者访谈 · 0 临床审核）：陈国栋（Burkitt 淋巴瘤诱导化疗）、林淑敏（CLL 维奈克拉爬坡 · G6PD 偏低）。

## 开发与本地验收

需要 Node.js 22+、Git、包管理器和可用 DSH Desktop；采用 SQLite 时另核验 node:sqlite 版本条件。宿主 peers 的范围仅是模板基线，请与目标 Desktop 实际依赖核对。

```bash
npm install
npm run check
npm run pack:check
npm pack
```

`npm run check` 只保证"能装"（语法 + 装包合同），第一天就该是绿的。`npm run audit` 管"还是不是家族里的一员"：版本三处一致、`lib/layout.js` 面板参数单一来源、检查链完整、文档与密钥卫生，**只看代码与文件，不看文档自述**。新项目刚生成时 audit 必然有 fail，那是待办清单；交付/发布前必须清零，存在 fail 不得发布（`npm run release:check` 一次跑完两者）。

跑的时间点：**每次改完**跑 `check`；**G2 原型确认后、写业务代码前**先跑一次 `audit`（这时缺的多是 `lib/layout.js`、`VERSION` 这类结构，越早补越便宜）；**交付/装机前**必须跑 `release:check`；**发布或投稿前**把 `npm run audit --json` 的 `xx/xx 通过 · N 失败 · M 待人工` 抄进 `docs/RELEASE.md` 的「家族一致性」一行。`✗` 是结构缺口（补齐，或在 `docs/DEV-REQUIREMENTS-<日期>.md` 写明偏离理由并由用户确认），`!` 是需人工判断的项（逐条给「已人工确认 / 确实没有」）。

`npm install` 可能按 npm 策略解析 peer；勿为消警告重复打包宿主 runtime。客户端本身是单文件；引入 TS/组件库后需添加构建步骤并保留单文件导出。

本地安装入口以当前 Desktop/CLI 帮助为准。安装后按 [docs/06-VALIDATION-AND-RELEASE.md](docs/06-VALIDATION-AND-RELEASE.md) 与官方自测完成真实 UI 验收，并填写 [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md)。静态检查不代表已加载。

Logo 来源与使用限制见 assets/README.md。许可证、作者、仓库/发布策略由本项目维护者确认后填写；模板默认为 private/UNLICENSED。

感谢小x宝社区、DataElement 社区，以及 sam / hhx / 繁华的 ❤️ 贡献。

初始化来源记录见 `.dsh-wb-starter.json`。更新社区脚手架不会覆盖本项目；需要升级时先用相同确认配置在临时目录生成，再审阅差异。CLI 用法见 [docs/CLI-GIT.md](docs/CLI-GIT.md)。

## HTML先行与数据演进

业务开发前先交付HTML交互工作台原型、实际预览并由用户确认版本/hash和范围。数据设计先区分领域事实、流程状态和页面读模型，走查前端/流程变化、兼容与迁移；原型对象不直接作为表。见[规范](docs/14-HTML-AND-DATA-CONTRACT.md)。
