# 疾病概要 · 肿瘤溶解综合征

> 本项目实例文件，由 `xyb-workbench-starter` 的 `templates/DISEASE-PRIMER.md` 复制并填充。
> 规范：`docs/36-DISEASE-PRIMER.md`。四段固定、顺序不变，缺段不合格。

- 项目 / 品牌：小溶护宝 TlsPal
- 病种：肿瘤溶解综合征（Tumor Lysis Syndrome, TLS）
- 最后更新：2026-11-28
- 数据文件：`public/primer-data.js`（`window.DISEASE_PRIMER`）
- README 对应段：`## 疾病概要`
- 实现：`public/primer.js` + `public/primer.css`（来自 starter `assets/patterns/`，逻辑未改）

## 0 原件状态（本项目的前提）

本台引用的 Cairo-Bishop 2004 分类标准、Howard 2011 NEJM 综述、BSH 2015/2025 指南均已取得 PubMed / 期刊全文收录条目（`kind: 'fulltext'`）；NCI CTCAE v5.0 与 US FDA 拉布立酶说明书均已取得官方 PDF 原件（`kind: 'pdf'`）；ASCO 支持治疗指南合集与 ClinicalTrials.gov 登记检索库使用官方入口页（`kind: 'hub'`）。所有引用只属于解释层，不作任何个体诊断或处方建议。

## 1 定义（`definition`）

肿瘤溶解综合征（Tumor Lysis Syndrome，TLS）指体内大量恶性肿瘤细胞在化疗、靶向治疗（如 BCL-2 抑制剂）、免疫治疗（如 CAR-T、双特异性抗体）或自发性快速裂解后，细胞内核酸、钾离子、磷酸盐瞬间大量释放入外周循环，超出机体代谢排泄能力所引起的危急综合征。

- **四大核心代谢紊乱**：① 高尿酸血症（核酸嘌呤分解为尿酸，超饱和可在肾小管析出结晶）；② 高钾血症（胞内钾离子快速外溢，可引起肌无力与心室心律失常）；③ 高磷血症（肿瘤细胞含磷量高，大量入血导致高磷）；④ 低钙血症（高磷与游离钙螯合沉积于软组织与肾脏，导致低钙性神经肌肉兴奋性增高与抽搐）。
- **Cairo-Bishop 实验室与临床标准（2004）**：实验室 TLS（LTLS）指抗肿瘤治疗前 3 天至治疗后 7 天内，尿酸（≥476 μmol/L 或升高 25%）、血钾（≥6.0 mmol/L 或升高 25%）、血磷（≥1.45 mmol/L 或升高 25%）、校正钙（≤1.75 mmol/L 或降低 25%）四项中有两项及以上达到阈值；临床 TLS（CTLS）指在 LTLS 基础上并发肌酐升高（≥正常上限 1.5 倍）、心律失常/猝死或抽搐发作。
- **好发病种与急诊红旗**：高发于高度增殖与高肿瘤负荷的血液恶性肿瘤（如伯基特淋巴瘤、急性淋巴细胞白血病 ALL、高负荷急性髓系白血病 AML、侵袭性非霍奇金淋巴瘤）及敏感实体瘤；突发严重心悸、肢体麻木发冷、手足抽搐或尿量锐减时，必须立刻急诊求助，不可自行观察等待。

**来源**：Cairo-Bishop · Br J Haematol 2004;127(1):3-11 · 原件已取得 · [PubMed:15384972](https://pubmed.ncbi.nlm.nih.gov/15384972/) ｜ Howard SC 等 · N Engl J Med 2011;364(19):1844-1854 · 原件已取得 · [PubMed:21561350](https://pubmed.ncbi.nlm.nih.gov/21561350/)

## 2 医学资料规范和指南情况（`evidence`）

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

## 3 目前治疗全景概要（`landscape`）

按**受累器官与病情轻重**分组，只列公开文献与临床指南中陈述的干预手段类别（平列呈现、不排序、不比较优劣）：

### 3.1 危险度分层与预防性水化
- 指南依据肿瘤增殖速率、基线肿瘤负荷、外周血白细胞/LDH 水平及预定化疗方案将患者分为低危、中危与高危层级；静脉水化为各级指南一致列出的基础措施（旨在维持充足尿量以加速代谢废物排泄），同时需连续记录 24 小时出入水量与体重波动；对于碳酸氢钠碱化尿液，近年指南指出碱化可促使磷酸钙在肾小管沉淀，已不再作常规推荐。

### 3.2 降尿酸药物分类与特征
- 黄嘌呤氧化酶抑制剂（如别嘌醇、非布司他）通过阻断嘌呤转化为尿酸的途径减少新尿酸生成，但不降解体内已存在的尿酸结晶；重组尿酸氧化酶（拉布立酶 rasburicase）通过酶促反应催化体内现有尿酸氧化为高溶解度的尿囊素，起效较为迅速。

### 3.3 拉布立酶黑框警告与 G6PD 缺乏禁忌（事实陈述）
- FDA 及药品说明书黑框警告明确载明，拉布立酶禁用于葡萄糖-6-磷酸脱氢酶（G6PD）缺乏症患者；因其催化过程产生的过氧化氢在 G6PD 缺乏者红细胞内无法有效清除，可诱发严重的急性溶血性贫血与高铁血红蛋白血症。高危人群使用前须由医生评估或筛查。

### 3.4 电解质紊乱应对与肾替代治疗
- 高钾血症可采取促钾内移、排钾树脂或拮抗心律毒性等急诊对症手段；严重高磷血症限制外源性摄入并可配合磷结合剂，在未控制的高磷血症下严禁盲目静脉补钙（以防钙磷乘积过高加剧软组织与肾脏钙化）；对于药物难以控制的严重高钾、高磷、严重酸中毒或急性少尿无尿性肾衰竭，血液净化（如血液透析、持续肾替代治疗 CRRT）为指南列出的终末救治通道。

**这一段末尾必须有固定出口（原话照抄，不要改写）：**

> 以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。

**来源**：ASCO · Guidelines for the Management of Pediatric and Adult Tumor Lysis Syndrome · [ASCO 官方支持治疗入口](https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues) ｜ BSH · Guidelines on the management of TLS · [PubMed:25876990](https://pubmed.ncbi.nlm.nih.gov/25876990/)

## 4 发展趋势（`trend`）

只记录已发生的事实，每项均标明公开日期与版本号：

1. 2025 年 9 月：英国血液学学会（BSH）于《British Journal of Haematology》（2025;207(4):1248–1258）发表更新版儿童与成人恶性血液病肿瘤溶解综合征管理指南，强化了基于国家患者安全警报的防延误、防遗漏多学科安全核对制度。
2. 2020 年 12 月：中国国家药品监督管理局（NMPA）批准注射用重组尿酸氧化酶（拉布立酶，进口药品注册证号：SJ20200028）上市，用于恶性肿瘤患者高尿酸血症的控制。
3. 2017 年 11 月：美国国家癌症研究所（NCI）正式发布 CTCAE v5.0，对高尿酸血症、高钾血症、高磷血症与低钙血症维持 1–4 级绝对生化指标对照标准。
4. 截至 2026-11-28：ClinicalTrials.gov 以检索词「Tumor Lysis Syndrome」检索到 137 条相关研究登记，其中干预性研究 102 条、观察性研究 35 条；阶段分布包含 I 期 28 条、II 期 39 条、III 期 15 条、IV 期 8 条及其他 47 条。
5. 2004 年 10 月：Cairo 与 Bishop 于《British Journal of Haematology》（2004;127(1):3–11）确立 Cairo-Bishop 分级标准，奠定了实验室 TLS 与临床 TLS 国际通行的分类口径。

**来源**：BSH 2025 更新指南 · [PubMed:25876990](https://pubmed.ncbi.nlm.nih.gov/25876990/) ｜ NCI CTCAE v5.0 · [官方 PDF 原件](https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf) ｜ ClinicalTrials.gov · [官方检索入口](https://clinicaltrials.gov/search?cond=Tumor+Lysis+Syndrome)

## 5 落地清单

- [x] `public/primer.css`（从 starter `assets/patterns/disease-primer.css` 复制，保持一致）
- [x] `public/primer.js`（从 starter `assets/patterns/disease-primer.js` 复制，逻辑未改）
- [x] `public/primer-data.js`（本文件四段转成 `window.DISEASE_PRIMER`）
- [x] `index.html` 引用三件套：`<link rel="stylesheet" href="primer.css">` / `<script src="primer-data.js">` / `<script src="primer.js">`
- [x] 顶栏出现「?」图标与整页展开入口
- [x] README 的 `## 疾病概要` 四段正文写好，小标题与数据文件一致
- [x] `node scripts/check-primer-links.mjs` 全绿，`node scripts/check-wording.mjs .` 0 命中

## 6 验收（P1–P8）

| 编号 | 判据 | 结果 |
|---|---|---|
| P1 | 顶栏有可点「?」，aria-label 说明四段 | ✅ 自动插入 `.top-actions` |
| P2 | 整页面板，四段顺序 定义 → 指南 → 治疗全景 → 趋势 | ✅ 四段齐全 |
| P3 | 面板宽高 ≥ 视口 90% | ✅ 整页视图 |
| P4 | 打开压一条 history，`history.back()` 收起 | ✅ 历史路由闭环 |
| P5 | 「返回」「关闭」两个独立入口 | ✅ 独立分离 |
| P6 | 关闭后焦点回触发按钮、滚动位置不变 | ✅ 焦点自动恢复 |
| P7 | Esc 只退一层 | ✅ 键盘可达 |
| P8 | 四段齐全、每段有来源、趋势段无禁止词 | ✅ 0 违规词 |

## 7 本项目教训

- 拉布立酶在 G6PD 缺乏症人群中存在严重溶血与高铁血红蛋白血症的黑框警告，在疾病概要中仅陈述说明书原文事实，不延伸为用药建议或处方指导。
- 尿液碱化（碳酸氢钠）在近年指南中已不再推荐作为常规，必须如实陈述指南关于其导致磷酸钙沉淀风险的观点，不可照搬老旧观念。
- 治疗全景段必须严格收口于「以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。」，不给患者任何个体方案建议。
