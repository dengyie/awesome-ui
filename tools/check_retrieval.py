#!/usr/bin/env python3
"""Retrieval-quality gate: expected-recall fixtures (CI + local).

Locks in the retrieval behavior built by gen_registry_aliases.py /
gen_registry_api.py so quality cannot silently regress. Each fixture is a
(query, must-appear component) pair reflecting how agents really ask:

  python -I tools/check_retrieval.py

Exit 0 = all fixtures recall their expected component, 1 = drift.
Zero dependencies (invokes tools/query_registry.py as a subprocess so the
exact CLI contract is exercised, not a reimplementation).
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (query, expected component name). Multi-word queries exercise the AND path;
# CJK fixtures exercise alias coverage; typo fixtures exercise autocorrect.
FIXTURES = [
    # core primitives / layouts
    ("icon", "UiIcon"),
    ("tabs", "Tabs"),
    ("accordion", "Accordion"),
    ("手风琴", "Accordion"),
    ("导航栏", "Navbar"),
    ("breadcrumb nav", "Breadcrumb"),
    ("sidebar nav", "SideNav"),
    ("pagination", "Pagination"),
    ("command menu", "CommandPalette"),
    # overlays & feedback
    ("modal", "Modal"),
    ("popup", "ConfirmDialog"),
    ("弹窗", "ConfirmDialog"),
    ("toast", "ToastStack"),
    ("tooltip", "Tooltip"),
    ("empty placeholder", "EmptyState"),
    # forms
    ("date picker", "DatePicker"),
    ("color picker", "ColorPickerPopover"),
    ("otp code", "OtpInput"),
    ("登录", "AuthForm"),
    ("wizard steps", "WizardSteps"),
    # data display & charts
    ("data table", "DataTable"),
    ("dashboard", "HomepageDashboard"),
    ("kanban board", "KanbanBoard"),
    ("gantt chart", "GanttTimeline"),
    ("chart trend", "ForecastTrendChart"),
    ("图表", "MetricStrip"),
    # AI chat / artifacts
    ("reasoning", "ThinkingBlock"),
    ("推理", "ThinkingBlock"),
    ("streaming markdown", "StreamMarkdown"),
    ("citation sources", "SourcesCitation"),
    ("chat streaming", "ChatPromptInput"),
    # agent ops
    ("tool call", "ToolCallBadge"),
    ("log stream", "LiveTailLogConsole"),
    ("deploy status", "DeploymentCard"),
    ("智能体", "AgentBuilderCard"),
    # billing / commerce
    ("billing invoice", "InvoiceHistoryTable"),
    ("计费", "UsageMeter"),
    ("pricing", "PricingTable"),
    ("order tracking", "OrderTracker"),
    # media / theming
    ("voice", "VoiceModePanel"),
    ("image gallery", "ImageGenGallery"),
    ("dark mode", "ThemeToggle"),
    ("玻璃拟态", "LiquidGlass"),
    # contract-level retrieval (api surface)
    ("cropper", "AvatarCropDialog"),
    # native interaction primitives (v3.15.0): agents ask by the iOS gesture
    # affordance ("share sheet", "操作表") and by the CJK noun they see in apps
    ("action sheet", "ActionSheet"),
    ("share sheet", "ActionSheet"),
    ("操作表", "ActionSheet"),
    ("底部菜单", "ActionSheet"),
    ("wheel picker", "WheelPicker"),
    ("drum", "WheelPicker"),
    ("滚轮选择", "WheelPicker"),
    ("日期滚轮", "WheelPicker"),
    ("segmented control", "SegmentedControl"),
    ("分段控制", "SegmentedControl"),
    ("分段切换", "SegmentedControl"),
    # v6.2.0 mobile commerce / permission / capture patterns: sku selection,
    # the pre-permission primer (before the OS prompt) and the scan overlay
    ("sku", "SkuOptionGrid"),
    ("规格选择", "SkuOptionGrid"),
    ("variants", "SkuOptionGrid"),
    ("permission prompt", "PermissionPrimerSheet"),
    ("权限申请", "PermissionPrimerSheet"),
    ("document scan", "CameraCaptureSheet"),
    ("拍照", "CameraCaptureSheet"),
    # CJK capability verbs (desc-driven CAPABILITY_ALIASES): agents ask by
    # behavior ("a table I can sort", "a drag-droppable board"), not just nouns
    ("表格 排序", "DataTable"),
    ("看板 拖拽", "KanbanBoard"),
    ("排序", "DataTable"),
    ("拖拽", "KanbanBoard"),
    ("复制", "CodeBlock"),
    ("预览", "ArtifactCanvas"),
    ("确认", "ConfirmDialog"),
    ("编辑", "DiffViewer"),
    ("批量", "DataTable"),
    ("清空", "FilterBar"),
    ("骨架屏", "ImageGenGallery"),
    ("折叠", "ThinkingBlock"),
    ("播放", "AudioNotePlayer"),
    ("收藏", "PromptLibrary"),
    ("缩放", "ZoomControlBar"),
    ("撤销", "ZoomControlBar"),
    ("静音", "VoiceOrb"),
    # natural-language composition: stopwords/inflection/concept groups let
    # agents ask in prose instead of keyword-speak
    ("a modal for destructive confirmation", "ConfirmDialog"),
    ("data table with sorting and filtering", "DataTable"),
    ("user profile card", "ProfileHeader"),
    ("price comparison table", "PlanComparisonTable"),
    ("icon library svg", "UiIcon"),
    ("文件上传 裁剪", "AvatarCropDialog"),
    ("i need a component for chat streaming", "ChatPromptInput"),
    # CJK compound fold must stay >=2 chars: "弹窗组件" folds to the suffix
    # "件" (44 junk hits via 附件/条件/组件) without the length floor, instead
    # of the correct prefix "弹窗" (aba5150)
    ("弹窗组件", "ConfirmDialog"),
    # typo tolerance
    ("poup", "Modal"),
    ("ConfimDialog", "ConfirmDialog"),
    # v3.17.0 batch — marketplace / travel / health retrieval
    ("seat map", "SeatMap"),
    ("选座", "SeatMap"),
    ("boarding pass", "TicketStub"),
    ("登机牌", "TicketStub"),
    ("activity rings", "ActivityRings"),
    ("健身环", "ActivityRings"),
    # v3.18.0 batch — product-domain expansion: reviews, playback surfaces,
    # weather radar, habit tracking and social stories
    ("review photos", "ReviewPhotoGallery"),
    ("买家秀", "ReviewPhotoGallery"),
    ("score breakdown", "ReviewPhotoGallery"),
    ("lyrics", "LyricsSyncView"),
    ("滚动歌词", "LyricsSyncView"),
    ("now playing", "NowPlayingBar"),
    ("播放条", "NowPlayingBar"),
    ("weather radar", "RadarTimelineScrubber"),
    ("雷达回放", "RadarTimelineScrubber"),
    ("habit streak", "HabitStreakGrid"),
    ("习惯打卡", "HabitStreakGrid"),
    ("stories", "StoriesRail"),
    ("限时动态", "StoriesRail"),
    # v3.19.0 batch — real-estate, crypto, dating, gaming and sports domains
    ("affordability calculator", "AffordabilityCalculator"),
    ("房贷计算器", "AffordabilityCalculator"),
    ("token swap", "TokenSwapPanel"),
    ("代币兑换", "TokenSwapPanel"),
    ("swipe deck", "SwipeDeck"),
    ("滑动卡片", "SwipeDeck"),
    ("league leaderboard", "LeagueLeaderboard"),
    ("排行榜", "LeagueLeaderboard"),
    ("reward track", "RewardTrack"),
    ("通行证", "RewardTrack"),
    ("live scoreboard", "LiveScoreboard"),
    ("实时比分", "LiveScoreboard"),
    # --event / --prop / --similar flags
    ("@event:select", "@event:select"),
    ("@prop:rows", "@prop:rows"),
    ("@similar:DataTable", "@similar:DataTable"),
]


def run_cli(args: list[str]) -> tuple[int, str]:
    r = subprocess.run(
        [sys.executable, "-I", str(ROOT / "tools" / "query_registry.py")] + args,
        capture_output=True, text=True, encoding="utf-8", cwd=ROOT,
    )
    return r.returncode, r.stdout


def names_in_output(out: str) -> set[str]:
    names = set()
    for line in out.splitlines():
        parts = line.split()
        # " 71 Modal (overlays) modal,..." — parts[0]=n, parts[1]=name
        if len(parts) > 1 and parts[0].isdigit():
            names.add(parts[1])
    return names


def main() -> int:
    failures: list[str] = []

    for fx in FIXTURES:
        if fx[0].startswith("@"):  # flag fixture: "@event:select" -> [--event, select]
            flag, _, val = fx[0].partition(":")
            rc, out = run_cli([f"--{flag[1:]}", val])
            ok = rc == 0 and fx[1] != "" and "-- 0 component(s)" not in out
            expected_desc = f"--{flag[1:]} {val} non-empty"
        else:
            rc, out = run_cli(["--search", fx[0]])
            got = names_in_output(out)
            ok = fx[1] in got
            expected_desc = f"{fx[0]!r} recalls {fx[1]!r}"
        if not ok:
            top = [l for l in out.splitlines() if l and l[:1].isdigit()][:3]
            failures.append(f"{expected_desc}\n      got: {top or '(no results)'}")

    print(f"retrieval fixtures: {len(FIXTURES) - len(failures)}/{len(FIXTURES)} pass")
    for f in failures:
        print(f"  FAIL: {f}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
