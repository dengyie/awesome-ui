# Roadmap v5 候选报告（8260 张储备第二轮抽样）

> 状态：候选提案 + v5.1.0 批次消费记录。选型池 = 8260 张素材储备的**第二轮未消费抽样**（v4 轮已抽 9 张，本轮再抽 4 张；两轮合计 13/8260）。延续「零重叠」规则：每条候选先查 `llms.txt` 账本 260+ 组件与三端文件，语义命中即剔除。

## 执行记录（2026-11-30）

- v4.2.0（DataTable 行内编辑增强 #33）已消费后继续：本轮从 agent / ai-native / media / lists / billing 五池抽样 4 张。
- 样张语境核验：`references/ai-native.json` 对 Expensify 样张**无元数据命中**（早期轮次拉取、同查询重跑覆盖了 JSON）——该样张的模式判定以图面直接观察为准（聊天双栏骨架屏形态无歧义），报告如实登记元数据缺口。
- 剔除 3 条（见下），存活 1 条 P1 → **v5.1.0 批次已消费**（本文末）。

## 候选条目

### 候选 1（P1）· SkeletonChatScreen — 聊天骨架屏加载态（→ 已实现为 #262）

- **素材来源**：`ai-native/29_Expensify.png` ← Expensify Chats（元数据缺口，图面直接判定）。
- **模式描述**：双栏聊天界面加载占位——左栏会话列表行（头像圆 + 两行条）、主区消息气泡（头像圆 + 宽度交替条），全灰阶 + pulse 脉冲动画。
- **零重叠论证**：库内 **零 skeleton 组件**——`grep skeleton|shimmer` 仅 3 处附带提及（#3 ThinkingBlock 的 shimmer 计时器、#83 FormField 的"字段骨架"结构语义、#137 ImageGenGallery 的生成中脉冲 tile），均非通用加载占位模式；#26 ChatSessionList 是真实数据列表非占位。加载骨架在 262 组件中是真空缺。
- **Props 签名（草案→定案）**：
  ```ts
  interface SkeletonChatScreenProps {
    variant?: 'two-pane' | 'thread' | 'list';
    listRows?: number;
    threadRows?: number;
    animated?: boolean;
    className?: string;
  }
  ```
- **落端**：react / vue / vanilla 三端 + retrieval fixture 语境 + Gallery section-262（v5.1.0 已执行）。

## 重叠剔除记录（skip）

| 样张 | 疑似模式 | 命中既有组件 | 结论 |
|---|---|---|---|
| `media/27_Suno.png` | 播放列表页（渐变封面 + 曲目行 + Remix 下拉 + 底部播放条 + Queue 面板） | `#206 AudioPlaylistPage`（本就是 Suno audio workspace pattern 实现） | 同构，skip |
| `lists/33_Notion_Mail.png` | 邮件保存视图（筛选 chips + 时间分桶 + 未读计数侧栏） | chips ≈ `#58 FilterBar` + 保存视图 ≈ `#230 TableSavedViews` + 邮件行 ≈ `#75 InboxList` | 组合模式不立项；时间分桶组头记 InboxList 增强注记 |
| `billing/32_Navan.png` | 支付方式管理（personal/corporate 分组卡 + 默认单选 + 编辑/删除） | `#120 PaymentMethodCard`（brand tile + 掩码号 + Change/Add） | 变体组合，skip |
| `agent/25_Browserbase.png` | Agent run 详情（goal+status+run-id+步骤流 Prompt/Reason/Tool+HTTP probe 列表+Result JSON） | **`#186 AgentSessionTimeline`**（账本明载即 "Browserbase agent session — summary chips + segmented activity strip, Reason/Tool step list and request panel" pattern，本库已实现）；另 `#34 AgentRunLog` / `#212 SessionDiagnosticsPanel` 同域 | **重叠 skip**（2026-11-30 经 PIL 降采样复查 + 账本对照定案；v5 初稿误记编号 #214/#223——编号必须 grep 账本核实的老教训再次应验） |

**方法论补记（2026-11-30）**：超过图片预算的大 WebP 样张可用 PIL 降采样转存后查看（`Image.thumbnail` → PNG），Browserbase 样张经此路径解锁——此前"超预算=不可查"的样本不再是死区。

## 已消费批次 v5.2.0（InboxList 时间分桶增强 → #75，v3.14.0，2026-11-30）

上文 skip 表中 Notion Mail 行的"时间分桶组头记 InboxList 增强注记"已消费：

- **实现**：#75 `InboxList` 三端加 `bucket?: string` 字段——相邻行 bucket 值变化处渲染 sticky 大写组头（Notion Mail Yesterday/Last 7 days/Last 30 days 模式）；无 bucket 字段保持平铺（向后兼容）；行分隔从 divide-y 改 per-row `border-t first:border-t-0` 以便组头干净穿插。
- **测试**：`tests/new-components68` 三件套 8 项（react 2 / vue 2 / vanilla 4 含 XSS 转义与 select 回归），957→**965 全绿** + typecheck 过（react 侧 bucketLabel 中间变量解决 TS 收窄）。
- **Gallery**：section-75 demo 四行消息带三桶组头 + 副标题加 Time Buckets + 头部落款徽章 v3.14.0（261 refs）。
- **账本/文档**：#75 desc 更新 + llms-full 重建 + registry regen 幂等 + SKILL #75 节 + README 行。
- **零重叠论证**：#58 FilterBar 是筛选 chips（下拉选项多选），#75 此前无分组能力；`bucket` 字段为纯展示分组，不引入查询语义。

## 已消费批次 v5.1.0（骨架屏批，#262，2026-11-30）

- **实现**：#262 `SkeletonChatScreen`（feedback，tags animated/list）三端 3 文件，零 UiIcon 依赖；variants 两栏/单栏/列表；`animate-pulse` 沿用 #137 既有惯用法。
- **账本**：llms.txt #262（**263 条目 0..262**，check_llms_ledger OK）+ llms-full 全量重建（786→**789 文件**）。
- **registry**：components.json **version 保持 1.2.0（schema 版本，见下勘误）、count 262→263** + 生成器四连跑 + 幂等验证。**生成器缺陷根治**：`gen_registry_aliases.py`/`gen_registry_api.py` 原各自硬编码 `reg["version"] = "1.1.0"/"1.2.0"`，链式重跑以后写者为准——v4.1.0 轮的 1.3.0 bump 即被静默回滚；本轮改为 `reg.get("version") or "1.2.0"`（保留现值，仅缺省时补 schema 版本），重跑 md5 幂等验证通过。v4 报告相应字段已加勘误。
- **Gallery**：section-262（h2 "253 ·"）+ demo 变量后缀 52 + `?v=3.12.0`→`?v=3.13.0` + 头部落款徽章。
- **测试**：`tests/new-components67` 三件套，947→**957 全绿** + typecheck 过；SKILL #262 节 + 计数同步；README +1 行。
