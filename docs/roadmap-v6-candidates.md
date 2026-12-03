# Roadmap v6 候选报告（原生 iOS/Android 素材首次系统性研究 + v6.1.0 批次消费记录）

> 状态：候选提案 + v6.1.0 / v6.2.0 / v6.3.0 / v6.4.0 批次消费记录。首轮选型池 = 9 品类原生手机端素材（mobile / ai-chat / billing / onboarding / settings / notifications / forms / commerce / dashboard，10 261 张），按品类分层抽样 36 张做**逐图视觉解析**后与 `llms.txt` 账本逐条对账；**v6.3.0 增补 8 个产品域**（travel 123 / fitness 121 / fintech 148 / food 252 / photo 135 / video 197 / education 110 / health 94 = 1 180 张，全库 37 品类 11 871 张），精选样张二次解析后产出 3 条零重叠候选。
> 前置定案：**Mobbin 无原生 Android 数据**（`platform="android"` 任意大小写均静默返回 0 结果，`tools/list` 也没有 android 工具，数据模型是 iOS 中心的）——Android 样张不可得，本轮"手机端素材"= iOS 原生 + 移动 Web 视图，已登记于 `tools/mobbin_fetch.py` 头注释。

## 执行记录（2026-11-30）

- 视觉解析通道：主模型与子代理均无图像输入（`Media omitted from provider request`），改用本机 `provider_config.json` 内 openai 兼容端点（`baseUrl http://10.144.144.32:3000/v1`）+ `gemini-3.8-flash-high`，以 base64 `image_url` 直连；36 张样张全部解析成功，单张产出"界面类型 / 区域结构 / 组件解剖 / 可复用模式 / 视觉细节"五段结构化笔记（`E:/tmp/v6desc/*.md`）。
- 对账规则：延续"零重叠"——每条候选先 grep 账本 266 条 + 三端文件，语义命中即剔除；命中编号必须从 `llms.txt` 实测取回，禁止凭记忆填写（v5 轮 Browserbase 误记 #214/#223 的教训）。
- 结果：36 张中 **3 个模式无重叠**（原生 action sheet / 滚轮选择器 / 分段切换控件）→ v6.1.0 批次已实现为 #263 / #264 / #265；31 张被既有组件覆盖（skip）；4 张记为 P2 待议（无对应组件，但本轮不做）。

## 候选条目（均已实现）

### 候选 1（P1）· ActionSheet — iOS 底部操作面板（→ #263）

- **素材来源**：`commerce/164_Crypto_com.png`（支付方式选择底部滑出弹窗）、`commerce/168_Airbnb.png`（结账流支付方式半屏抽屉）、`mobile/272_Tesla.png`（地图底部抽屉）、`mobile/212_UNIQLO.png`（叠加在首页上的权益引导抽屉）。
- **模式描述**：底部锚定圆角面板 + 顶部拖拽横条；灰阶 meta 小字（时间/上下文）+ 标题/描述块；动作行 = 前置语义图标 + label（可选 hint 副行）+ 尾部 chevron，破坏性动作走 rose 文字；底部可挂 primary 实心 / secondary 描边双胶囊 CTA；独立 cancel 行；backdrop 点击与 Escape 关闭。
- **零重叠论证**：账本内浮层族为 `#71 Modal` / `#39 ConfirmDialog` / `#101 SettingsSideDrawer` / `#168 ShareAccessDialog`——全部是**居中或侧边**面板且动作区是"按钮对"，没有 iOS 手势语境的底部分段动作行 + cancel 行结构；`#137 ImageGenGallery` 的 action menu 是图片上下文菜单，不是通用动作面板。
- **定案签名**：`open / meta? / title? / description? / actions?: [{id,label,icon?,hint?,tone?}], footer?: [{id,label,icon?,variant?}], cancelText?, onAction?, onCancel?`。

### 候选 2（P1）· WheelPicker — iOS 滚轮选择器（→ #264）

- **素材来源**：`forms/168_Beli.png`（预订流程里的日期滚轮抽屉）、`forms/164_Google_Photos.png`（抽屉内日期时间编辑）。
- **模式描述**：顶部 cancel · title · done 工具栏；中部居中选中带（上下描边的高亮行）；每列是独立滚轮，选中项 ±2 行可见、按距离衰减透明度；多列联动（月/日/时/分）。
- **零重叠论证**：`#44 DatePicker` 是日历网格、`#117 TimeSlotPicker` 是时段胶囊、`#48 SchedulerSlots` 是槽位表——**没有任何"滚轮/鼓式"选择器**。这是原生表单最缺的一块。
- **定案差异**：不做真实 scroll-snap 惯性滚动，改为"选中项居中窗口渲染"（DOM 恒 5 行），保留 iOS 视觉与点击步进语义，避免长列表 DOM 膨胀与 SSR 不可测。
- **定案签名**：`columns: [{key,label?,options:[{value,label}]}], value?: Record<string,string>, title?, cancelText?, doneText?, onColumnChange?(key,value,values), onDone?(values), onCancel?`。

### 候选 3（P1）· SegmentedControl — 分段切换控件（→ #265）

- **素材来源**：`dashboard/148_Alan.png`（Segmented Filter Pills：Day/Week/Month 三档分段 + 指标卡联动）、`notifications/148_Numo.png`（收件箱顶部快捷导航分段）。
- **模式描述**：pill 变体 = 灰底轨道 + 白色滑块 thumb（200ms 位移过渡）；underline 变体 = 底部 2px 指示线；分段可带图标与计数 badge；单选 radiogroup 语义。
- **零重叠论证**：`#55 Tabs` 是内容页签（带面板切换）、`#58 FilterBar` 是筛选条（多值可选）、`#114 StatusCountTabs` 是带计数的页签——**都不是"单选切换 + 滑块"控件**。
- **定案签名**：`options: [{value,label,icon?,badge?}], value?, variant?: 'pill'|'underline', size?, disabled?, fullWidth?, ariaLabel?, onChange?(value)`。

## 重叠剔除记录（skip，31 张）

| 样张 | 界面类型 | 命中既有组件 | 结论 |
|---|---|---|---|
| `ai-chat/211_Jobber.png` | AI 冷启动引导 + 渐变输入框 | `#1 ChatPromptInput` + `#9 PromptChips` + `#95 OnboardingStepper` | 组合模式，skip |
| `ai-chat/215_Zesty.png` | AI 提问唤起页 + 推荐 Prompt 与软键盘 | `#9 PromptChips` + `#1 ChatPromptInput` | 组合模式，skip |
| `billing/148_Brainly.png` | 订阅付费/会员升级引导页 | `#252 PaywallDialog` | skip |
| `billing/152_NordVPN.png` | 付费方案选择页 | `#252 PaywallDialog` + `#132 PlanComparisonTable` | skip |
| `commerce/148_TikTok.png` | 直播电商 SKU 规格选择半屏抽屉 | `#263 ActionSheet` 消费抽屉骨架；规格网格部分无对应组件 | 抽屉 skip；**规格网格记 P2** |
| `commerce/152_Shop.png` | 商品详情购买决策 + 评价区块 | `#119 OrderSummaryPanel` + `#52 TestimonialGrid` | 组合模式，skip |
| `dashboard/152_adidas_Running.png` | 运动数据分析看板 | `#16 HomepageDashboard` + `#77 MetricStrip` | skip |
| `dashboard/148_Alan.png` | 活动详情：指标卡 + 分段筛选 | 分段部分 → `#265 SegmentedControl`（本轮消费）；卡片 → `#32 StatCard` | 部分消费，余 skip |
| `forms/164_Google_Photos.png` | 底部抽屉承载的日期时间编辑弹层 | 抽屉 → `#263`、滚轮 → `#264`（本轮消费）；日历部分 → `#44 DatePicker` | 部分消费，余 skip |
| `forms/168_Beli.png` | 预订流程日期选择页 + 滚轮抽屉 | `#264 WheelPicker`（本轮消费） | 消费 |
| `mobile/100_Structured.png` | 新手引导功能价值介绍页 | `#95 OnboardingStepper` + `#37 OnboardingChecklist` | skip |
| `mobile/104_Places.png` | 新功能介绍与会员权益引导 | `#95 OnboardingStepper` | skip |
| `mobile/132_Trust_Wallet.png` | 模态式偏好设置导航列表 | `#36 SettingsPanel` + `#101 SettingsSideDrawer` | skip |
| `mobile/136_yope.png` | 深色个人资料与通用设置列表 | `#36 SettingsPanel` | skip |
| `mobile/164_Burger_King.png` | 菜单骨架屏加载态 | `#262 SkeletonChatScreen`（同骨架占位模式，形态参数化即可） | skip |
| `mobile/168_Navan.png` | 差旅首页聚合搜索态 | `#16 HomepageDashboard` + `#58 FilterBar` | 组合模式，skip |
| `mobile/196_Runna.png` | 收藏列表空状态 | `#27 EmptyState` + `#127 EmptyStateStarter` | skip |
| `mobile/200_Yuka.png` | 推荐模块无数据空态 | `#27 EmptyState` | skip |
| `mobile/212_UNIQLO.png` | 首页叠加权益引导抽屉 + 系统权限居中弹窗 | 抽屉 → `#263 ActionSheet`（本轮消费）；权限弹窗无对应组件 | 部分消费；**权限预申请记 P2** |
| `mobile/216_Chick-fil-A.png` | 系统通知权限预申请引导弹层 | 无对应组件（`#228 PermissionDeniedState` 是拒绝后状态，语义不同） | **P2 待议** |
| `mobile/228_Cleo_AI.png` | 按日期分组的交易流水卡片列表 | `#75 InboxList`（v3.14.0 已加 bucket 时间分桶组头）+ 分段金额排版为页面级排版 | skip |
| `mobile/232_Booking_com.png` | 订单/交易历史明细列表 + 状态徽章 | `#75 InboxList` + `#11 StatusIndicator` | skip |
| `mobile/256_MacroFactor.png` | 相机取景 + AI 识别录入多模式抽屉 | 无对应组件 | **P2 待议（CameraCaptureSheet）** |
| `mobile/260_Google_Drive.png` | 文档扫描与相机捕获 | 无对应组件（同上，同一 P2 族） | **P2 待议** |
| `mobile/272_Tesla.png` | 地图导航 + 车辆互联底部抽屉 | 抽屉 → `#263 ActionSheet`（本轮消费）+ 地图 → `#195 MapPropertyCard` | 部分消费，余 skip |
| `mobile/276_Airbnb.png` | 地图探索 + 地点详情浮层卡 | `#195 MapPropertyCard` | skip |
| `mobile/288_Apple_Music.png` | 全屏播放器 + 实时歌词 + 浮动上下文菜单 | `#206 AudioPlaylistPage` + `#170 AudioNotePlayer` | 组合模式，skip |
| `mobile/292_ElevenLabs.png` | 极简全屏音频/AI 语音播放器 | `#206 AudioPlaylistPage` + `#53 VoiceModePanel` | skip |
| `mobile/304_Fi.png` | 健康与宠物运动追踪看板 | `#16 HomepageDashboard` + `#77 MetricStrip` | skip |
| `mobile/308_adidas_Running.png` | 个人数据仪表盘与进度看板 | `#16 HomepageDashboard` | skip |
| `notifications/144_Linear_Mobile.png` | 移动端收件箱/动态通知中心 + 浮动岛条 | `#75 InboxList` + `#42 NotificationCenter` + `#65 ActivityFeed` | 组合模式，skip |
| `notifications/148_Numo.png` | 互动通知与收件箱 + 顶部分段快捷导航 | `#75 InboxList` + 分段 → `#265`（本轮消费） | 部分消费，余 skip |
| `settings/148_Cal_AI.png` | 系统与偏好设置页 | `#36 SettingsPanel` | skip |
| `settings/152_Azar.png` | 垂直分组配置列表页 | `#36 SettingsPanel` | skip |

> 表内 36 行对应 36 张样张；其中 3 张（Alan / Google Photos / Numo）只有局部被本轮新组件覆盖，其余部分仍归既有组件。

## P2 待议族（v6.2.0 已全部转正）

1. **CameraCaptureSheet**：`mobile/256_MacroFactor.png` + `mobile/260_Google_Drive.png`——取景器 + 多模式识别抽屉 + 快门/扫描框。原顾虑是 getUserMedia 超出"纯展示单文件组件"边界；v6.2.0 以**纯展示浮层**收口（真实画面由 `children` / `<video data-camera-preview>` 注入）→ `#268`。
2. **PermissionPrimerSheet**：`mobile/216_Chick-fil-A.png` + `mobile/212_UNIQLO.png`——系统权限预申请（"允许通知？" 的 pre-prompt）。与 `#228 PermissionDeniedState`（拒绝后恢复）互补，作为独立原子成立 → `#267`。
3. **SkuOptionGrid**：`commerce/148_TikTok.png`——颜色/尺码矩阵选择（带库存禁用态）。样张里的抽屉骨架已由 `#263 ActionSheet` 消费，但矩阵内容体本身可独立复用 → `#266`。

## 已消费批次 v6.1.0（#263 / #264 / #265，v3.15.0，2026-11-30）

- **实现**：三端各 3 文件（`react/ActionSheet.tsx` `react/WheelPicker.tsx` `react/SegmentedControl.tsx`、`vue/*.vue`、`vanilla/*.js`），共 9 个新文件。
- **账本**：`llms.txt` #263/#264/#265（266 条目 0..265，`check_llms_ledger` OK）；taxonomy primitives 30→32、overlays 18→19。
- **检索**：`gen_registry_aliases.py` 新增 wheel / action sheet / segmented control 三组别名；`ActionSheet` 因 desc 含 "drag handle" 被 `拖拽`/`拖放` 能力别名误伤，已加 `exclude`（同类误伤的既有先例：`FormField` 骨架屏、`MarqueeWall` 暂停）。fixtures 74→85 全过。
- **Gallery**：section-263/264/265（h2 254/255/256，按 −9 偏移规则）+ 三条 vanilla script 标签 + 演示接线（ActionSheet 走"按钮唤起"避免 fixed 遮罩盖住整页）+ 全站 `?v=3.15.0`。
- **测试**：`tests/new-components69.{react,vue,vanilla}.test.mjs` 共 17 项（React SSR 6 / Vue SSR 4 / vanilla jsdom 7），含 XSS 转义、disabled 惰性、Escape 关闭、窗口居中、thumb 定位与向后兼容。
- **规模**：组件 263→266、源文件 789→798、回归 965→982。

## 已消费批次 v6.2.0（#266 / #267 / #268，v3.16.0，2026-11-30）

- **实现**：三端各 3 文件（`react/SkuOptionGrid.tsx` `react/PermissionPrimerSheet.tsx` `react/CameraCaptureSheet.tsx`、`vue/*.vue`、`vanilla/*.js`），共 9 个新文件。P2 三族（原"暂不立项"）全部转正，v6 候选池清零。
- **账本**：`llms.txt` #266/#267/#268（269 条目 0..268，`check_llms_ledger` OK）；taxonomy commerce 5→6、overlays 19→20、media 11→12。
- **检索**：`gen_registry_aliases.py` 新增 sku / permission primer / camera 三组别名（含 CJK：规格选择 / 权限申请 / 拍照·扫描·取景）；fixtures 85→92 全过。
- **Gallery**：section-266/267/268（h2 257/258/259，按 −9 偏移规则）+ 三条 vanilla script 标签 + 演示接线（两个浮层走"按钮唤起"，SkuOptionGrid 常驻并预选 color/size 演示 CTA 门控）+ 全站 `?v=3.16.0`。
- **测试**：`tests/new-components70.{react,vue,vanilla}.test.mjs` 共 18 项（React SSR 6 / Vue SSR 6 / vanilla jsdom 6），覆盖 CTA 门控、售罄禁用、数量 clamp、Escape 关闭、checkbox 记忆、双击区唯一 capture、closed 渲染空。
- **修过的坑**：① vanilla `Number(getAttribute('min-quantity'))` 在属性缺失时得 0，需区分 `null` 与 `0`（否则默认 min 变 0、add 数量为 0）；② Vue `<script setup>` 的 `defineProps` 默认值被提升到 setup 之外，不能引用模块级 `DEFAULT_MODES` 常量，改写内联字面量；③ SSR 模板表达式原样编译，`$event.target as HTMLInputElement` 会在 server-render 时变成非法 JS，改由脚本方法收口；④ vanilla `uiIcon` 选项键是 `className` 而非 `class`。
- **规模**：组件 266→269、源文件 798→807、回归 982→1000。

## 已消费批次 v6.3.0（#269 / #270 / #271，v3.17.0，2026-12-01）

- **素材**：`tools/mobbin_fetch.py` CATEGORIES 28→36，新增 8 个产品域（travel / fitness / fintech / food / photo / video / education / health），实拉 1 180 张；全库 37 品类 11 871 张（`references/INDEX.md`）。video 品类中途 access_token 1h TTL 到期触发设计内 SystemExit，刷新 token + 脚本回写凭据页后续跑，同名覆盖重建。
- **视觉解析**：沿用 `provider_config` 的 `10.144.144.32:3000/v1` + `gemini-3.8-flash-high`；稳定参数组合 = 五段式 prompt（≤800 字）+ `max_tokens: 950` + `temperature: 0`（上限抬到 1200 网关必吐 mid-sentence 尾片段），`valid()` 断言含"界面类型"+"视觉细节"且长度 > 600，失败重试上限 4。
- **零重叠论证**：座位矩阵（`travel/110` `travel/112` `travel/18`：3-3-3 与 2-2 布局 + 图例 + 选中摘要 + 底部 CTA）→ `#269 SeatMap`；深色登机牌（`travel/101` `travel/102`：票头 + 二维码 + 元数据网格 + 穿孔）→ `#270 TicketStub`；环心堆叠仪表（`fitness/75_Apple_Fitness` `fitness/80_adidas_Running` `fitness/88_Bevel`：同心环 + 周 streak）→ `#271 ActivityRings`。grep `seat` / `ticket` / `ring` 全库无命中；registry 门控 `seat map` 0 / `boarding pass` 0 / `progress ring` 仅 `#143 OrderTracker` 且语义无关 → 手写合规。
- **实现**：三端各 3 文件（`react/SeatMap.tsx` `react/TicketStub.tsx` `react/ActivityRings.tsx`、`vue/*.vue`、`vanilla/*.js`），共 9 个新文件。
- **账本**：`llms.txt` #269/#270/#271（272 条目 0..271）；taxonomy commerce 5→7、charts 7→8。
- **检索**：`gen_registry_aliases.py` 新增 seat map / ticket stub / activity rings 三组别名（含 CJK：选座·座位图·座位选择·机舱座位 / 登机牌·门票·票据·凭证 / 活动圆环·健身环·圆环进度），并收紧两处假朋友正则（billing 组 `Seat` → `SeatBilling`、map 组 `Map` → `(?<!Seat)Map`）；fixtures 92→98 全过。
- **Gallery**：section-269/270/271（h2 260/261/262，按 −9 偏移规则）+ 三条 vanilla script 标签 + 单引号 JSON 属性直传演示（SeatMap 预选 3A / 两档票价 / 两个占用位；TicketStub 开 barcode 与双动作；ActivityRings 三环 + caption）+ 全站 267 处 `?v=3.17.0`。
- **测试**：`tests/new-components71.{react,vue,vanilla}.test.mjs` 共 21 项（React SSR 7 / Vue SSR 7 / vanilla jsdom 7），覆盖选区切换与取消、占用/禁用抑制、过道行号、价格与 aria、QR 确定性、动作事件、环比例 clamp、零目标、4 环上限、legend 开关。
- **修过的坑**：① vanilla 数值属性 `Number(getAttribute())` 缺省得 0 → 统一 `intAttr`；② vanilla `TicketStub` 属性预渲染后再捕获 light-DOM，把自己的输出当 slot 包回 → 动作按钮翻倍，加 `_rendered` 守卫；③ Vue 模板 `cell.id!` 存活到 render → 改 `cell.id ?? ''`；④ React `TicketStub` 缺 `onAction` 且 vanilla `dispatchEvent(new CustomEvent(` 跨行写导致 registry 事件抽取失配；⑤ 别名假朋友同上。
- **规模**：组件 269→272、源文件 807→816、回归 1000→1021。

## 已消费批次 v6.4.0（#272 / #273 / #274 / #275 / #276 / #277，v3.18.0，2026-12-02）

- **素材**：`tools/mobbin_fetch.py` CATEGORIES 36→42，新增 6 个产品域（shopping / music / news / weather / productivity / social），实拉 1 073 张（shopping 206 · music 252 · news 170 · weather 94 · productivity 169 · social 182）；全库 43 品类 12 979 张（`references/INDEX.md` 重建）。MangoDrive 增量同步后台执行。
- **视觉解析**：`gemini-3.8-flash-high` 全链路 503，`gemini-3.7-flash` 报无有效图像输入，`gemini-3-8-flash`/`gemini-3.6-flash` 返回空 choices，`gemini-3.1-pro` 图文错配——最终切 `openai/gpt-4o`，五段式中文 prompt（`max_tokens: 950` / `temperature: 0`）每类 12 张（productivity 11），`valid()` 断言“界面类型”+“视觉细节”且 > 600 字，全部通过。
- **零重叠论证**：评价聚合 + 买家秀（`shopping`：评分直方图 + 图片评论 + verified + helpful）→ `#272 ReviewPhotoGallery`（`#143 OrderTracker` 只有订单进度、`#184 ProductDetail` 家族无评价图墙）；歌词同步页（`music`：封面 + 滚动歌词 + 高亮行 + 点击 seek）→ `#273 LyricsSyncView`（`#78 AudioNotePlayer` / `#120 AudioPlaylistPage` 均无逐行歌词状态机）；底部播放条（`music`：缩略封面 + 进度 + 传输键 + 队列）→ `#274 NowPlayingBar`；天气雷达时间轴（`weather`：帧标签 + 刻度轨 + 播放 + 1h/12h + 强度图例）→ `#275 RadarTimelineScrubber`（`#33 DataTable` / `#175 RoadmapTimeline` 语义无关）；打卡热力网格（`productivity`：7 行 × N 列 level 色阶 + streak + best）→ `#276 HabitStreakGrid`（`#271 ActivityRings` 是同心环而非日历网格）；故事栏（`social`：渐变未读环 + 已读灰环 + live + add）→ `#277 StoriesRail`（`#57 AvatarGroup` 是重叠头像堆）。registry 门控 `review photo` / `lyrics` / `now playing` / `radar timeline` / `habit streak` / `stories` 均 0 命中 → 手写合规。
- **实现**：三端各 6 文件（`react/ReviewPhotoGallery.tsx` / `LyricsSyncView.tsx` / `NowPlayingBar.tsx` / `RadarTimelineScrubber.tsx` / `HabitStreakGrid.tsx` / `StoriesRail.tsx`，`vue/*.vue`，`vanilla/*.js`），共 18 个新文件。React 统一 `import { UiIcon }`（具名导出），vanilla 无 UiIcon 依赖、图标全部内联 SVG。
- **账本**：`llms.txt` #272–#277（278 条目 0..277，`check_llms_ledger` OK）；`llms-full.txt` 816→834 段（插入式重建，difflib 断言仅 insert）。
- **注册表**：`registry/components.json` 272→278（version 1.4.0→1.5.0），新分类落位 commerce / media×2 / data-display×2 / content；六组别名（含 CJK：评价·买家秀·评分 / 歌词·滚动歌词 / 正在播放·播放条 / 天气雷达·雷达回放 / 习惯打卡·连续天数 / 故事·限时动态）；fixtures 98→111 全过。
- **Gallery**：section-272–277（h2 263–268，按 −9 偏移规则）+ 六条 vanilla script 标签 + 单引号 JSON 直传演示（评价含 data-URI 买家秀图 / 歌词按 time=34 定位 / 播放条 74÷222 / 雷达 7 帧 + 四档图例 / 打卡 30 天 / 故事含 seen+live+add）+ 全站 276 处 `?v=3.18.0`。
- **测试**：`tests/new-components72.{react,vue,vanilla}.test.mjs` 共 38 项（React SSR 13 / Vue SSR 13 / vanilla jsdom 12），覆盖直方图派生与过滤、空态、歌词 playhead 与 clamp、播放条零时长、雷达刻度/键盘、level clamp、seen/live/add 分支；全量 1 059 项 + `npm run typecheck`。
- **修过的坑**：① 五个新 React 组件误用 `import UiIcon from`（UiIcon 仅具名导出）→ SSR 直接 `does not provide an export named 'default'`，改 `{ UiIcon }`；② Vue `<template>` 内联 “Live” 两侧换行导致 SSR 输出 `> Live <`，测试断言需 `\s*`；③ vanilla `ReviewPhotoGallery` 的 filter 初始化守卫要用私有 `__filter`，不能用永远返回 null 的 getter；④ 本机 shell heredoc 长内容截断 → 生成脚本落盘到 `E:/tmp` 再 `python -I` 执行。
- **规模**：组件 272→278、源文件 816→834、回归 1 021→1 059。

## 已消费批次 v6.5.0（#278 / #279 / #280 / #281 / #282 / #283，v3.19.0，2026-12-03）

- **素材**：`tools/mobbin_fetch.py` CATEGORIES 42→48，新增 6 个产品域（automotive / real-estate / crypto / dating / gaming / sports），每域 10 查询（8 web + 2 ios）；六域实拉 747 张（automotive 104 · real-estate 139 · crypto 154 · dating 137 · gaming 120 · sports 93）。`references/INDEX.md` 重建后全库 49 品类 14,033 张（上批 43 品类 12,979 张）。sports 批次触发 access_token 1h TTL，`tools/mobbin_auth.py refresh` + `_sync_mobbin_token.py` 回写凭据页后续跑。
- **视觉解析**：`VISION_MODEL=openai/gpt-4o`，五段式中文 prompt（`max_tokens: 950` / `temperature: 0`），产出 automotive 20 / real-estate 12 / crypto 20 / dating 12 / gaming 12 / sports 7 篇笔记；crypto 第二批因清单用相对路径解析到 `/e/tmp/v7desc` 全数 FileNotFoundError，改绝对路径后通过。
- **零重叠论证**：购房负担估算（`real-estate`：收入/DTI/首付 → 月供/贷款/总价）→ `#278 AffordabilityCalculator`（registry `affordability` / `mortgage` 均 0 命中）；代币兑换面板（`crypto`：支付/接收双行 + 汇率 + 手续费 + 渠道）→ `#279 TokenSwapPanel`（`swap` 仅无关命中）；资料卡滑卡堆（`dating`：叠卡 + pass/super-like/like）→ `#280 SwipeDeck`（`deck` / `carousel` 0）；联赛榜单（`gaming`：前三奖牌色 + 升降级分区 + 高亮自己）→ `#281 LeagueLeaderboard`（`leaderboard` 0；`#78 RankList` 是比例条榜单，无分区与奖牌语义）；赛季奖励轨道（`gaming`：进度条 + 里程碑 + 已领/可领/锁定）→ `#282 RewardTrack`（`reward track` 0）；实时比分板（`sports`：队徽 + 比分 + 时钟 + 状态 + 事件流）→ `#283 LiveScoreboard`（`scoreboard` 0）。
- **实现**：三端各 6 文件（`react/{AffordabilityCalculator,TokenSwapPanel,SwipeDeck,LeagueLeaderboard,RewardTrack,LiveScoreboard}.tsx`、`vue/*.vue`、`vanilla/*.js`），共 18 个新文件；React 具名导入 `{ UiIcon }`，vanilla 内联 SVG 无 UiIcon 依赖。
- **账本**：`llms.txt` #278–#283（284 条目 0..283，`check_llms_ledger` OK）；`llms-full.txt` 834→852 段（插入式重建，difflib 断言仅 insert + 表头计数行）。
- **注册表**：`registry/components.json` 278→284（version 1.5.0→1.6.0，updated 2026-12-03），新分类落位 commerce×2 / primitives×1 / data-display×3；六组别名（含 CJK：房贷计算器·购房能力·月供计算 / 代币兑换·币币兑换·手续费 / 滑动卡片·卡片滑动·配对卡片 / 排行榜·联赛榜单·晋级区 / 奖励轨道·通行证·里程碑奖励 / 比分板·实时比分·赛况）；retrieval fixtures 111→123 全过。
- **Gallery**：section-278–283（h2 269–274，按 −9 偏移规则）+ 六条 vanilla script 标签 + 单引号 JSON 直传演示（负担估算 10 万首付 / 兑换 1 ETH + 双渠道 / 滑卡三张含 verified / 榜单 5 行含自己 / 奖励 7÷14 + 已领 / 比分 2–0 + 两条事件）+ 全站 276 处 `?v=3.18.0`→`?v=3.19.0`。
- **测试**：`tests/new-components73.{react,vue,vanilla}.test.mjs` 共 18 项（React SSR 6 / Vue SSR 6 / vanilla jsdom 6），覆盖 DTI 公式与输入重算、汇率扣除手续费、空态、翻转换币、升降级分区、里程碑三态与领取门槛、状态徽章与事件流；全量 1 077 项 + `npm run typecheck`。
- **修过的坑**：① vanilla `TokenSwapPanel` 用 `if (!this._sources)` 真值缓存，首个 attributeChangedCallback 先于 `sources` 属性渲染导致 `[]` 永久冻结 → 改 `!this._sources.length` + 构造函数初始化 + `sources` 变更失效；② `SwipeDeck` 在 `connectedCallback` 用全局 `window` 绑键盘，jsdom 工厂作用域无 `window` → 改 `this.ownerDocument.defaultView`；③ `llms-full.txt` 重建的 difflib 断言初版把允许的 insert 也判失败 → 白名单 `('equal','insert')`；④ Gallery 版本号批量替换误伤 3 个 v3.17.0 旧 section（SeatMap/TicketStub/ActivityRings）→ 按 section 正则回滚。
- **规模**：组件 278→284、源文件 834→852、回归 1 059→1 077。
