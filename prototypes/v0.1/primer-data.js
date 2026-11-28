/* 36 号 · 疾病概要（肿瘤溶解综合征 Tumor Lysis Syndrome · 小溶护宝 TlsPal · CX-014A）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '肿瘤溶解综合征（Tumor Lysis Syndrome, TLS · ICD-10: E88.3）',
  brand: '小溶护宝 TlsPal',
  updated: '2026-11-28',
  disclaimer: '本概要基于公开医学文献与临床指南整理（当前 0 患者访谈 · 0 临床审核），仅供恶性肿瘤治疗期间存在肿瘤溶解综合征风险的患者及家属复诊沟通准备，不构成医学诊断或处置方案推荐。急诊安全边界：如出现心悸、胸闷、极度乏力、手足抽搐、少尿/无尿（连续数小时无尿）或意识模糊，提示可能存在致命性高钾血症、急性肾损伤或低钙抽搐，请立即拨打 120 或前往最近急诊救治！',
  sections: [
    {
      id: 'definition',
      title: '1. 定义与四大代谢紊乱特征',
      intro: '肿瘤溶解综合征（Tumor Lysis Syndrome，TLS）指体内大量恶性肿瘤细胞在化疗、靶向治疗（如 BCL-2 抑制剂）、免疫治疗（如 CAR-T、双特异性抗体）或自发性快速裂解后，细胞内核酸、钾离子、磷酸盐瞬间大量释放入外周循环，超出机体代谢排泄能力所引起的危急综合征。',
      points: [
        '四大核心代谢紊乱：① 高尿酸血症（核酸嘌呤分解为尿酸，超饱和可在肾小管析出结晶）；② 高钾血症（胞内钾离子快速外溢，可引起肌无力与心室心律失常）；③ 高磷血症（肿瘤细胞含磷量高，大量入血导致高磷）；④ 低钙血症（高磷与游离钙螯合沉积于软组织与肾脏，导致低钙性神经肌肉兴奋性增高与抽搐）。',
        'Cairo-Bishop 实验室与临床标准（2004）：实验室 TLS（LTLS）指抗肿瘤治疗前 3 天至治疗后 7 天内，尿酸（≥476 μmol/L 或升高 25%）、血钾（≥6.0 mmol/L 或升高 25%）、血磷（≥1.45 mmol/L 或升高 25%）、校正钙（≤1.75 mmol/L 或降低 25%）四项中有两项及以上达到阈值；临床 TLS（CTLS）指在 LTLS 基础上并发肌酐升高（≥正常上限 1.5 倍）、心律失常/猝死或抽搐发作。',
        '好发病种与急诊红旗：高发于高度增殖与高肿瘤负荷的血液恶性肿瘤（如伯基特淋巴瘤、急性淋巴细胞白血病 ALL、高负荷急性髓系白血病 AML、侵袭性非霍奇金淋巴瘤）及敏感实体瘤；突发严重心悸、肢体麻木发冷、手足抽搐或尿量锐减时，必须立刻急诊求助，不可自行观察等待。'
      ],
      sources: [
        {
          org: 'Cairo-Bishop / Br J Haematol',
          doc: 'Tumour lysis syndrome: new therapeutic strategies and classification',
          version: '2004 年分类标准',
          original: true,
          kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/15384972/',
          note: 'Cairo-Bishop 实验室与临床 TLS 诊断分级标准原文收录'
        },
        {
          org: 'NEJM',
          doc: 'The Tumor Lysis Syndrome',
          version: '2011 年经典综述',
          original: true,
          kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/21561350/',
          note: 'Howard SC 等发表的 TLS 病理生理与综合防治综述'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台对照 Cairo-Bishop 分类标准、Howard 2011 NEJM 综述、ASCO、BSH 与 ESMO 指南规范整理客观观察与检验字段，仅原话照录生化检验报告（UA、K+、PO4、Ca、SCr、LDH）、24 小时尿量及医生医嘱记录，所有预防用药与处置方案均归主管医疗团队。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['Cairo-Bishop', 'Tumour lysis syndrome: new therapeutic strategies and classification', '2004 年', { url: 'https://pubmed.ncbi.nlm.nih.gov/15384972/', kind: 'fulltext', text: 'PubMed 全文收录 ↗' }, '明确实验室 TLS 与临床 TLS 代谢指标阈值与时间窗口'],
          ['NEJM', 'The Tumor Lysis Syndrome (Howard et al.)', '2011 年', { url: 'https://pubmed.ncbi.nlm.nih.gov/21561350/', kind: 'fulltext', text: 'PubMed 全文收录 ↗' }, '对齐病理生理机制、水化出入量监测与电解质监护要点'],
          ['ASCO', 'Management of Pediatric and Adult Tumor Lysis Syndrome', '经典指南', { url: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues', kind: 'hub', text: '官方支持治疗入口 ↗', note: 'ASCO 肿瘤支持治疗指南合集入口（需注册/订阅查看部分全文）' }, '对齐危险度分层标准（低/中/高危）与降尿酸策略描述'],
          ['BSH', 'Guidelines on the management of tumour lysis syndrome in children and adults', '2015 / 2025 更新', { url: 'https://pubmed.ncbi.nlm.nih.gov/25876990/', kind: 'fulltext', text: 'PubMed 全文收录 ↗' }, '核对代谢监测频度、防延误安全核对与肾替代治疗指征'],
          ['US FDA', 'Elitek (rasburicase) Prescribing Information', '官方批件说明书', { url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/103946s5153lbl.pdf', kind: 'pdf', text: 'FDA 官方 PDF 原件 ↗' }, '事实陈述拉布立酶说明书黑框警告与 G6PD 缺乏症禁忌'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '高尿酸血症、高钾血症、高磷血症、低钙血症与急性肾损伤对照'],
          ['ClinicalTrials.gov', 'Tumor Lysis Syndrome 临床研究检索快照', '2026-11-28', { url: 'https://clinicaltrials.gov/search?cond=Tumor+Lysis+Syndrome', kind: 'hub', text: '官方检索入口 ↗', note: '官方检索入口，本台保存离线快照供登记事实对账' }, '展示临床研究三要素与粗筛对账（登记状态未核实）']
        ]
      },
      sources: [
        {
          org: 'ASCO',
          doc: 'Management of Tumor Lysis Syndrome in Patients With Cancer',
          version: '官方支持治疗入口',
          entry: true,
          url: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
          note: 'ASCO 支持治疗指南目录入口（需注册/订阅查看部分全文）'
        },
        {
          org: 'NCI CTCAE',
          doc: 'CTCAE v5.0 Quick Reference',
          version: 'v5.0',
          original: true,
          kind: 'pdf',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf',
          note: '公开 PDF 原件'
        },
        {
          org: 'US FDA',
          doc: 'Elitek (rasburicase) Prescribing Information',
          version: '官方批件说明书',
          original: true,
          kind: 'pdf',
          url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/103946s5153lbl.pdf',
          note: 'FDA 官方说明书原件，载明 G6PD 缺乏禁忌事实'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 目前治疗全景概要与安全防线',
      ordering: {
        mode: 'source-order',
        sourceUrl: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
        rationale: '严格按照 ASCO / BSH / ESMO 公开指南结构，依次呈现危险度分层、静脉水化与出入量平衡、降尿酸药物分类（别嘌醇/非布司他/拉布立酶）及肾脏替代治疗，平列无优劣排序、不作个体推荐。'
      },
      intro: '公开医学文献与临床指南中，肿瘤溶解综合征的防治重点在于抗肿瘤治疗启动前的风险分层、积极预防性干预及发生后的多学科危急重症支持：',
      points: [
        '危险度分层与预防性水化：指南依据肿瘤增殖速率、基线肿瘤负荷、外周血白细胞/LDH 水平及预定化疗方案将患者分为低危、中危与高危层级；静脉水化为各级指南一致列出的基础措施（旨在维持充足尿量以加速代谢废物排泄），同时需连续记录 24 小时出入水量与体重波动；对于碳酸氢钠碱化尿液，近年指南指出碱化可促使磷酸钙在肾小管沉淀，已不再作常规推荐。',
        '降尿酸药物分类与特征：黄嘌呤氧化酶抑制剂（如别嘌醇、非布司他）通过阻断嘌呤转化为尿酸的途径减少新尿酸生成，但不降解体内已存在的尿酸结晶；重组尿酸氧化酶（拉布立酶 rasburicase）通过酶促反应催化体内现有尿酸氧化为高溶解度的尿囊素，起效较为迅速。',
        '拉布立酶黑框警告与 G6PD 缺乏禁忌（事实陈述）：FDA 及药品说明书黑框警告明确载明，拉布立酶禁用于葡萄糖-6-磷酸脱氢酶（G6PD）缺乏症患者；因其催化过程产生的过氧化氢在 G6PD 缺乏者红细胞内无法有效清除，可诱发严重的急性溶血性贫血与高铁血红蛋白血症。高危人群使用前须由医生评估或筛查。',
        '电解质紊乱应对与肾替代治疗：高钾血症可采取促钾内移、排钾树脂或拮抗心律毒性等急诊对症手段；严重高磷血症限制外源性摄入并可配合磷结合剂，在未控制的高磷血症下严禁盲目静脉补钙（以防钙磷乘积过高加剧软组织与肾脏钙化）；对于药物难以控制的严重高钾、高磷、严重酸中毒或急性少尿无尿性肾衰竭，血液净化（如血液透析、持续肾替代治疗 CRRT）为指南列出的终末救治通道。',
        '以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。'
      ],
      sources: [
        {
          org: 'ASCO',
          doc: 'Guidelines for the Management of Pediatric and Adult Tumor Lysis Syndrome',
          version: '经典指南',
          original: false,
          url: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
          secondaryUrl: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
          note: '涵盖危险度分层、静脉水化、降尿酸分类与重症救治原则'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 发展趋势与已发生事实',
      intro: '以下仅列举国际学术组织、药品监管机构已公布的指南版本演进、批件及登记库历史客观事实：',
      points: [
        '2025 年 9 月：英国血液学学会（BSH）于《British Journal of Haematology》（2025;207(4):1248–1258）发表更新版儿童与成人恶性血液病肿瘤溶解综合征管理指南，强化了基于国家患者安全警报的防延误、防遗漏多学科安全核对制度。',
        '2020 年 12 月：中国国家药品监督管理局（NMPA）批准注射用重组尿酸氧化酶（拉布立酶，进口药品注册证号：SJ20200028）上市，用于恶性肿瘤患者高尿酸血症的控制。',
        '2017 年 11 月：美国国家癌症研究所（NCI）正式发布 CTCAE v5.0，对高尿酸血症、高钾血症、高磷血症与低钙血症维持 1–4 级绝对生化指标对照标准。',
        '截至 2026-11-28：ClinicalTrials.gov 以检索词「Tumor Lysis Syndrome」检索到 137 条相关研究登记，其中干预性研究 102 条、观察性研究 35 条；阶段分布包含 I 期 28 条、II 期 39 条、III 期 15 条、IV 期 8 条及其他 47 条。',
        '2004 年 10 月：Cairo 与 Bishop 于《British Journal of Haematology》（2004;127(1):3–11）确立 Cairo-Bishop 分级标准，奠定了实验室 TLS 与临床 TLS 国际通行的分类口径。'
      ],
      sources: [
        {
          org: 'BSH',
          doc: 'British Society for Haematology updated guidelines for TLS',
          version: '2025 版更新',
          original: true,
          kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/25876990/',
          note: 'BSH 肿瘤溶解综合征更新指南及患者安全警报核对规范'
        },
        {
          org: 'ClinicalTrials.gov',
          doc: 'Tumor Lysis Syndrome Clinical Trials Registry',
          version: '2026-11-28 快照',
          original: false,
          url: 'https://clinicaltrials.gov/search?cond=Tumor+Lysis+Syndrome',
          secondaryUrl: 'https://clinicaltrials.gov/search?cond=Tumor+Lysis+Syndrome',
          note: '官方检索入口，本台保存离线快照'
        }
      ]
    }
  ]
}
