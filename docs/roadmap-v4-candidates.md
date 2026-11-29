# Roadmap v4 候选报告（8260 张素材定版后首轮）

> 状态：候选提案（未实现）。选型池 = 2026-11-29 第四轮深度拉取定版的 8260 张素材（28 品类净增 3337 张 / +68%）；本轮从**未消费储备**抽样 9 张，逐条执行「零重叠」核查（对照 `llms.txt` 260 组件账本 + 三端文件），存活 2 个新组件候选 + 1 个既有组件增强候选 + 1 个 P2 组合注记；4 条因重叠剔除。

## 执行记录（2026-11-29）

- 审计前置：CI `93db8fb` success 57s；本地六门全绿（ledger 260 / registry 260+15+43 / retrieval 74 fixtures / gallery 260-252-58 / generated-artifacts diff clean / 915 tests）；三端 presence 260×3 实质 OK（PaperTheme `.ts/.js` 合法变体，非漂移）；registry schema 1.2.0 无版本漂移。
- 样张池（9 张，6+3）：`security/38_Front.png`（审计日志多维筛选）、`ai-monitor/122_Canny.png`（Autopilot 建议审核）、`billing/109_Grok.png`（购买积分模态）、`workflow/96_Qatalog.png`（文档版本历史）、`ai-chat/57_Dropbox_Dash.png`（AI 聊天 + Copied toast）、`empty-error/40_Customer_io.png`（服务健康态）、`forms/69_Clay.png`（行内编辑富化表格）、`ai-chat/93_Fireflies.png`（深度研究引用报告）、`onboarding/95_Lyssna.png`（邀请协作引导）。
- 样张来源语境均用 `references/<品类>.json` 元数据核实（例：Clay ← "inline editable table cell"；Fireflies ← "deep research sources cited report generation"；Lyssna ← "invite teammates referral onboarding step"），不凭文件名臆断。

## 储备池概览（本轮抽样相关品类，取数自磁盘定版）

| 品类 | 张数 | 本轮代表产品 | 状态 |
|---|---|---|---|
| ai-chat | 380 | Dropbox Dash、Fireflies | 抽样 2 张，1 存活 |
| ai-native | 366 | — | 未抽样（储备） |
| forms | 345 | Clay | 抽样 1 张，增强候选 |
| billing | 343 | Grok | 抽样 1 张，重叠剔除 |
| agent | 339 | — | 未抽样（储备） |
| ai-monitor | 320 | Canny | 抽样 1 张，1 存活 |
| security | 318 | Front | 抽样 1 张，增强参考 |
| workflow | 279 | Qatalog | 抽样 1 张，1 存活 |
| onboarding | 292 | Lyssna | 抽样 1 张，重叠剔除 |
| empty-error | 308 | Customer.io | 抽样 1 张，重叠剔除 |

## 候选条目

### 候选 1（P1）· InsightReviewQueue — AI 建议审核队列

- **素材来源**：`ai-monitor/122_Canny.png` ← Canny Autopilot（元数据品类 ai-monitor）。
- **模式描述**：左侧 Sources 侧栏（含 Paused 徽章与 Add source）；主区逐行呈现 source→suggestion 转换（原始反馈卡 → 箭头 → AI 生成的 insight 卡）；右侧动作栈 Looks good（主按钮）/ Make idea / Move insight / Delete；顶部 Credit usage 统计条。
- **零重叠论证**：`#178 AiSuggestionCard` = 聊天内单张主动建议卡（sparkle 头像 + follow-up chips + dismiss），无队列、无来源对照、无多目标路由；`#158 GuardrailReviewQueue` = 违规内容审核（rule chips + approve/reject），领域与数据结构不同（AI 输出归类 vs 内容合规）。二者均不能通过该组件的 Props 配置复用，故为零重叠。审计日志侧 `#190 AuditLogTable` 亦不覆盖（该表面向事件流水，不面向建议 triage）。
- **Props 签名（草案）**：
  ```ts
  interface InsightReviewQueueProps {
    sources: { id: string; name: string; paused?: boolean }[];
    suggestions: {
      id: string; sourceId: string; rawExcerpt: string;
      insight: string; confidence?: number;
    }[];
    actions?: { accept: string; idea: string; insight: string; delete: string };
    creditUsage?: { used: number; total: number };
    onAction?: (id: string, action: 'accept' | 'idea' | 'insight' | 'delete') => void;
    onAddSource?: () => void;
    onToggleSource?: (id: string) => void;
  }
  ```
- **落端**：react / vue / vanilla 三端 + retrieval fixture + gallery 槽位（按既有批次 SOP）。

### 候选 2（P1）· VersionHistoryPanel — 文档版本历史面板

- **素材来源**：`workflow/96_Qatalog.png` ← Qatalog 版本历史浮层。
- **模式描述**：浮层左列版本条目（头像 + 操作者 + 相对时间，可选中）；右列该版本文档预览；底部 Restore version 主操作 + 关闭；窄屏可折叠为单列。
- **零重叠论证**：库内版本相关能力仅为 `#142 SystemPromptEditor` 的 version chip（状态标识）与 `#157 PromptVariantDiff` 的 A/B 对比（prompt 文本 diff），均不含「版本列表 → 预览 → 恢复」的时间旅行工作流；docs-help 分类无版本面板组件。零重叠成立。
- **Props 签名（草案）**：
  ```ts
  interface VersionHistoryPanelProps {
    versions: {
      id: string; author: string; avatarUrl?: string;
      initials?: string; time: string; summary?: string;
      previewHtml?: string;
    }[];
    selectedId?: string;
    restoreLabel?: string;
    emptyText?: string;
    onSelect?: (id: string) => void;
    onRestore?: (id: string) => void;
    onClose?: () => void;
  }
  ```
- **落端**：react / vue / vanilla 三端 + retrieval fixture + gallery 槽位。

### 候选 3（P2 增强）· DataTable 行内编辑态

- **素材来源**：`forms/69_Clay.png` ← Clay 数据富化表格（"inline editable table cell click edit"）。
- **模式描述**：表格单元格点击切换编辑态（绿色高亮 + 焦点边框），列头富化状态（Up to date 勾选）、搜索框带命中计数（1/3）与上下跳转、底部 Add 行数输入。
- **零重叠论证**：`#33 DataTable` 已有排序/多选/批量条，**不含单元格编辑态**；`#131 EditableHeading` 仅作用于标题而非表格单元格。按既有规则优先做增强而非新组件：给 DataTable 增加 `editableColumns` / `onCellCommit` / 焦点导航 props（或作为独立 P3 `EditableDataGrid` 立项，需先检索 registry 确认无现成可复用实现）。
- **Props 增量（草案）**：`editableColumns?: string[]; onCellCommit?: (rowId, column, value) => void; cellEditState?: {rowId, column}`。

### P2 组合注记（非单组件）· 深度研究报告页

- **素材来源**：`ai-chat/93_Fireflies.png` ← Fireflies（"deep research sources cited report generation"）。
- **模式描述**：编号章节正文 + References 编号链接列表 + Copy/点赞/点踩行 + Suggested Questions chips + 底部 Ask anything 输入。
- **零重叠论证**：每一块均有既有组件——`#5 SourcesCitation`（领域徽章 + snippet + grid）、`#163 AiResearchPanel`（模板卡 + 自定义 prompt）、`#19 ai-chat` 分类的 `PromptChips` / `ChatPromptInput` / `MessageActionToolbar`。该模式是**组合页**而非新组件，故不立项；留给后续做示例页/组合 demo，避免重复造轮子。

## 重叠剔除记录（skip）

| 样张 | 疑似模式 | 命中既有组件 | 结论 |
|---|---|---|---|
| `billing/109_Grok.png` | 购买积分模态（金额 chips + 自定义输入 + Checkout） | `#250 TopUpBalanceDialog`（Bill-to/Currency + quick-amount chips + 结果摘要 + 校验） | 同构，skip |
| `empty-error/40_Customer_io.png` | 服务健康态表（状态点 + Normal 徽章 ×14） | `#111 ServiceStatusList`（服务表 + 状态 + checklist + 页脚） | 同构，skip |
| `onboarding/95_Lyssna.png` | 邀请协作引导（邀请列表 + 状态 + Send invites） | `InviteTeammatesCard`（forms 分类账本） | 同构，skip（元数据证实其查询为 invite teammates） |
| `security/38_Front.png` | 审计日志多维筛选 | `#190 AuditLogTable`（date & keyword 过滤 + 分段切换 + 四列日志表）+ primitives `FilterToolbar` | 仅作增强参考，不单独立项 |

## 下一批次建议

- **v4.1.0**：候选 1 + 候选 2（2 组件 × 3 端 = 6 文件 + ledger/registry/retrieval/gallery/embed/aliases/api/roster + 测试），按既有批次 SOP 一次拉完并跑六门 + 部署验收。
- **v4.2.0（可选）**：DataTable 行内编辑增强（候选 3），须先过 UI 资产门控检索 registry 是否有现成可复用组件。
- **储备**：其余 3328 张未抽样素材继续作为后续 v5+ 选型池；`references/` 为本地 gitignore 素材，仅供设计参考，禁止再分发。

## 已消费批次 v4.1.0（AI 审核与版本历史批，#260-261，2026-11-30）

上文「下一批次建议 v4.1.0」已按既有批次 SOP 执行完毕：

- **实现**：#260 `InsightReviewQueue`（agent-ops，tags panel/badge/list）+ #261 `VersionHistoryPanel`（data-display，tags panel/timeline/avatar）三端 6 文件，零 UiIcon 依赖（延续 #257-259 批惯例）。
- **账本**：llms.txt #260-261（**262 条目 0..261**，`tools/check_llms_ledger.py` OK）+ llms-full 全量重建（780→**786 文件**，glob 含 `.ts` 变体）。
- **registry**：components.json count 262；gen_registry_aliases/api/embed/roster 四连跑全绿；`tools/gen_registry_aliases.py` 新增 2 条策展 GROUPS（ReviewQueue→审核/队列、VersionHistory→版本历史/历史版本），别名 1117→1136。**勘误（2026-11-30 v5 轮发现）**：本文原记 "version 1.2.0→1.3.0" 有误——components.json 的 `version` 字段是 **registry schema 版本**（gen_registry_aliases/gen_registry_api 硬编码守护，check_registry 只校验存在性），非批次版本；schema 未变应保持 1.2.0。v5 轮已根治两生成器的硬编码重置陷阱（`reg.get("version") or "1.2.0"`），本条勘误同步 v5 报告。
- **Gallery**：section-260/261（h2 "251 ·"/"252 ·" 延续无独立 section 组件偏移 9 的既有编号）+ demo（变量后缀 51）+ `?v=3.10.0`→`?v=3.11.0`（258 refs）+ 头部落款徽章 v3.11.0（历史 sections 落款徽章保留各自版本）。
- **测试**：`tests/new-components65` 三件套 19 项，**915→934 全绿 + strict typecheck 过**。
- **SKILL.md**：#260-261 三节 + 全库计数 7 处同步（262/786/934）+ roster 生成器同步（agent-ops 31→32、data-display 39→40）；README 表格 +2 行。
