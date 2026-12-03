#!/usr/bin/env python3
"""Batch-fetch Mobbin reference material for awesome-ui.

Usage: python mobbin_fetch.py [category ...]
Categories are defined in CATEGORIES below. Each run:
  1. searches MCP for screens/flows/sections per query
  2. saves JSON metadata to references/<category>.json
  3. downloads screen images to references/<category>/<idx>_<app>.png
Rate-limit friendly: 1s between MCP calls, 0.3s between image downloads.
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
TOKEN_FILE = os.path.join(HERE, "mobbin_token.json")
REF_DIR = os.path.normpath(os.path.join(HERE, "..", "references"))
MCP_URL = "https://api.mobbin.com/mcp"

CATEGORIES = {
    # AI chat & streaming
    "ai-chat": [
        ("screens", "AI chat assistant conversation with streaming markdown response", "web"),
        ("screens", "chat prompt input box with attachments and model selector", "web"),
        ("screens", "reasoning thinking chain collapsible panel", "web"),
        ("screens", "AI answer message action toolbar copy regenerate", "web"),
        ("screens", "AI chat sidebar conversation list new chat", "web"),
        ("screens", "deep research sources cited report generation", "web"),
        ("screens", "chat artifact canvas code preview side panel", "web"),
        ("screens", "voice input waveform listening chat", "web"),
        ("screens", "chat message feedback thumbs rating survey", "web"),
        ("screens", "AI chat stop generation streaming interrupt button", "web"),
        ("screens", "chat file context retrieval document preview", "web"),
        ("screens", "AI chat welcome screen suggested prompts cards", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios chat ai assistant bubbles", "ios"),
        ("screens", "ios ai chat suggestions keyboard", "ios"),

    ],
    # Agent / tools
    "agent": [
        ("screens", "agent tool call execution status card", "web"),
        ("screens", "agent task list steps timeline progress", "web"),
        ("screens", "code diff review changes view", "web"),
        ("screens", "terminal command output console panel", "web"),
        ("screens", "browser preview screenshot agent computer use", "web"),
        ("screens", "agent plan approval confirm steps", "web"),
        ("screens", "agent memory knowledge base management", "web"),
        ("screens", "multi agent orchestration workflow status", "web"),
        ("screens", "agent schedule trigger cron automation", "web"),
    ],
    # Onboarding & auth
    "onboarding": [
        ("flows", "welcome onboarding carousel walkthrough", "web"),
        ("screens", "sign up login form with social auth buttons", "web"),
        ("screens", "empty state placeholder illustration CTA", "web"),
        ("screens", "progressive profile setup personalize questions", "web"),
        ("screens", "workspace creation setup wizard steps", "web"),
        ("screens", "email verification confirm code screen", "web"),
        ("screens", "invite teammates referral onboarding step", "web"),
        ("screens", "role selection use case picker onboarding", "web"),
        ("screens", "integration connect onboarding checklist", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios onboarding permission pre-prompts", "ios"),
        ("screens", "ios sign up sign in apple google buttons", "ios"),

    ],
    # Monetization
    "paywall": [
        ("sections", "SaaS pricing section with feature comparison table", "web"),
        ("screens", "subscription upgrade paywall plan selection", "web"),
        ("screens", "free trial conversion banner upgrade prompt", "web"),
        ("screens", "annual monthly billing toggle discount", "web"),
        ("screens", "feature gated upsell modal locked", "web"),
        ("screens", "enterprise contact sales plan card", "web"),
        ("screens", "limited seats quota scarcity upgrade banner", "web"),
        ("screens", "student nonprofit discount eligibility form", "web"),
    ],
    # Dashboard & settings
    "dashboard": [
        ("screens", "analytics dashboard with charts and stat cards", "web"),
        ("screens", "settings page with sidebar navigation", "web"),
        ("screens", "workspace sidebar navigation with search", "web"),
        ("screens", "KPI metric cards row with trends sparkline", "web"),
        ("screens", "admin user management table roles", "web"),
        ("screens", "activity log recent events dashboard widget", "web"),
        ("screens", "overview homepage widgets customizable grid", "web"),
        ("screens", "onboarding progress checklist dashboard card", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios stats dashboard cards charts", "ios"),
        ("screens", "ios activity summary widgets", "ios"),

    ],
    # Base interactions
    "basics": [
        ("screens", "command palette quick action search modal", "web"),
        ("screens", "toast notification stack alerts", "web"),
        ("screens", "data table with filters and pagination", "web"),
        ("screens", "dropdown select menu with search", "web"),
        ("screens", "context menu right click actions list", "web"),
        ("screens", "slider range input value adjustment", "web"),
        ("screens", "accordion collapsible sections FAQ", "web"),
        ("screens", "stepper wizard progress indicator", "web"),
        ("screens", "avatar group overflow stack presence", "web"),
    ],
    # --- Extended coverage ---
    # Forms & inputs
    "forms": [
        ("screens", "multi step form wizard progress", "web"),
        ("screens", "search input with autocomplete suggestions dropdown", "web"),
        ("screens", "date picker calendar selector", "web"),
        ("screens", "file upload dropzone drag and drop", "web"),
        ("screens", "form validation error states inline", "web"),
        ("screens", "rich input tags chips multi select", "web"),
        ("screens", "survey questionnaire rating scale nps", "web"),
        ("screens", "conditional form fields dynamic reveal", "web"),
        ("screens", "inline editable table cell click edit", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios form text fields keyboard accessory", "ios"),
        ("screens", "ios date picker wheel sheet", "ios"),

    ],
    # Navigation & layout
    "navigation": [
        ("screens", "marketing website hero section headline CTA", "web"),
        ("sections", "footer with columns links social", "web"),
        ("sections", "testimonial section customer quotes cards", "web"),
        ("screens", "responsive navbar with mega menu dropdown", "web"),
        ("screens", "tabs and segmented control switching", "web"),
        ("screens", "breadcrumb hierarchy navigation", "web"),
        ("screens", "split view master detail two pane layout", "web"),
        ("screens", "collapsible sidebar section groups tree menu", "web"),
    ],
    # Overlays
    "overlays": [
        ("screens", "confirmation dialog destructive action warning", "web"),
        ("screens", "side drawer panel slide out settings", "web"),
        ("screens", "modal wizard with steps overlay", "web"),
        ("screens", "tooltip popover contextual info", "web"),
        ("screens", "cookie consent banner preferences", "web"),
        ("screens", "bottom sheet mobile style overlay web", "web"),
        ("screens", "full screen takeover modal marketing promo", "web"),
        ("screens", "banner announcement dismissible top bar", "web"),
        ("screens", "hover card preview link rich preview", "web"),
    ],
    # Lists & feeds
    "lists": [
        ("screens", "kanban board drag and drop columns", "web"),
        ("screens", "activity feed timeline notifications", "web"),
        ("screens", "inbox email list with unread badges", "web"),
        ("screens", "search results grid cards pagination", "web"),
        ("screens", "comment thread with replies avatars", "web"),
        ("screens", "list virtualization infinite scroll feed", "web"),
        ("screens", "grouped list sections alphabetical index", "web"),
        ("screens", "saved favorites bookmark collection grid", "web"),
    ],
    # Charts & data viz
    "charts": [
        ("screens", "line chart analytics trends visualization", "web"),
        ("screens", "bar chart comparison dashboard widget", "web"),
        ("screens", "usage meter quota progress ring", "web"),
        ("screens", "area chart with time range selector granularity", "web"),
        ("screens", "funnel conversion steps visualization", "web"),
        ("screens", "heatmap calendar activity contributions", "web"),
        ("screens", "scatter bubble plot correlation chart", "web"),
        ("screens", "gauge KPI dial target progress", "web"),
    ],
    # User & profile
    "profile": [
        ("screens", "user profile page avatar cover photo", "web"),
        ("screens", "team member list roles permissions", "web"),
        ("screens", "account switcher workspace selector dropdown", "web"),
        ("screens", "notification center list mark read", "web"),
        ("screens", "user preferences settings toggles checkboxes", "web"),
        ("screens", "organization settings workspace configuration", "web"),
        ("screens", "public profile portfolio showcase grid", "web"),
        ("screens", "profile edit modal crop avatar upload", "web"),
    ],
    # Scheduling & commerce
    "commerce": [
        ("screens", "calendar booking scheduler time slots", "web"),
        ("screens", "shopping cart checkout order summary", "web"),
        ("screens", "order history list status tracking", "web"),
        ("screens", "product detail page gallery buy box", "web"),
        ("screens", "order confirmation success receipt", "web"),
        ("screens", "pricing add-ons configurator options", "web"),
        ("screens", "product variants selector size color swatches", "web"),
        ("screens", "wishlist saved items price tracking", "web"),
        ("screens", "coupon promo code redeem input", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios product detail add to cart", "ios"),
        ("screens", "ios checkout payment sheet", "ios"),

    ],
    # Editor & canvas
    "editor": [
        ("screens", "rich text editor toolbar formatting", "web"),
        ("screens", "whiteboard canvas nodes connections", "web"),
        ("screens", "color picker palette selection", "web"),
        ("screens", "image gallery lightbox viewer", "web"),
        ("screens", "code editor syntax highlighting tabs split view", "web"),
        ("screens", "node based workflow builder drag canvas", "web"),
        ("screens", "design canvas layers panel inspect", "web"),
        ("screens", "presentation slide editor outline sidebar", "web"),
    ],
    # AI-native extras
    "ai-native": [
        ("screens", "AI voice mode interface listening speaking animation", "web"),
        ("screens", "AI image generation gallery prompts", "web"),
        ("screens", "prompt library template gallery AI", "web"),
        ("screens", "chat conversation history list sidebar", "web"),
        ("screens", "share chat conversation public page", "web"),
        ("screens", "keyboard shortcuts help overlay cheatsheet", "web"),
        ("screens", "AI writing editor rewrite improve text suggestions", "web"),
        ("screens", "chat model settings temperature system prompt config", "web"),
        ("screens", "AI avatar digital human talking video", "web"),
        ("screens", "AI meeting transcription summary notes", "web"),
    ],
    # AI observability & evaluation
    "ai-monitor": [
        ("screens", "AI agent trace span timeline waterfall view", "web"),
        ("screens", "LLM evaluation scoring rubric results table", "web"),
        ("screens", "AI model playground compare side by side outputs", "web"),
        ("screens", "token usage cost breakdown dashboard AI", "web"),
        ("screens", "prompt versioning diff A B test variants", "web"),
        ("screens", "AI guardrail moderation flagged content review", "web"),
        ("screens", "model provider configuration API keys routing", "web"),
        ("screens", "AI dataset annotation labeling review queue", "web"),
    ],
    # Docs & help center
    "docs-help": [
        ("screens", "documentation page sidebar table of contents", "web"),
        ("screens", "help center search results articles", "web"),
        ("screens", "changelog release notes timeline", "web"),
        ("screens", "API reference endpoint documentation code sample", "web"),
        ("screens", "interactive tutorial guided steps tooltip", "web"),
        ("screens", "knowledge base article feedback helpful vote", "web"),
        ("screens", "docs version switcher multi language tabs", "web"),
        ("screens", "support ticket contact form submission", "web"),
    ],
    # Media & creative tools
    "media": [
        ("screens", "video player with controls and chapters", "web"),
        ("screens", "audio podcast player waveform episodes", "web"),
        ("screens", "photo gallery masonry grid lightbox", "web"),
        ("screens", "music playlist track list player", "web"),
        ("screens", "video editing timeline clips preview", "web"),
        ("screens", "streaming catalog browse hero carousel", "web"),
        ("screens", "live streaming chat overlay view", "web"),
        ("screens", "asset library stock footage search filters", "web"),
    ],
    # Workflow & project management
    "workflow": [
        ("screens", "project timeline gantt roadmap view", "web"),
        ("screens", "task detail panel checklist assignee", "web"),
        ("screens", "calendar week schedule events grid", "web"),
        ("screens", "approval review workflow status steps", "web"),
        ("screens", "automation rules builder triggers conditions", "web"),
        ("screens", "version history compare restore changes", "web"),
        ("screens", "sprint backlog planning poker estimation", "web"),
        ("screens", "OKR goals progress key results tree", "web"),
    ],
    # Maps & location
    "maps": [
        ("screens", "map view with location pins sidebar list", "web"),
        ("screens", "delivery tracking map route status", "web"),
        ("screens", "location address picker autocomplete", "web"),
        ("screens", "geofencing zones draw area map", "web"),
        ("screens", "route planning directions steps", "web"),
        ("screens", "nearby places radius search results", "web"),
        ("screens", "delivery ETA live map courier position", "web"),
        ("screens", "store locator map list filter", "web"),
    ],
    # Security & trust
    "security": [
        ("screens", "two factor authentication otp verification code", "web"),
        ("screens", "security settings sessions devices list", "web"),
        ("screens", "audit log activity history events table", "web"),
        ("screens", "permissions roles matrix access control", "web"),
        ("screens", "privacy consent gdpr data export delete account", "web"),
        ("screens", "SSO SAML identity provider configuration", "web"),
        ("screens", "danger zone delete workspace confirm typing", "web"),
        ("screens", "recovery codes backup download show", "web"),
        ("screens", "suspicious login alert email security", "web"),
    ],
    # Marketing landing pages
    "landing": [
        ("sections", "hero section with product screenshot and headline", "web"),
        ("sections", "feature grid cards with icons benefits", "web"),
        ("sections", "logo cloud trusted by companies social proof", "web"),
        ("sections", "call to action banner gradient background", "web"),
        ("sections", "pricing plan cards three tier", "web"),
        ("sections", "FAQ accordion expandable questions", "web"),
        ("sections", "integrations partner logos grid", "web"),
        ("sections", "bento grid feature showcase mixed tiles", "web"),
        ("sections", "testimonials wall of love quotes avatars", "web"),
        ("sections", "stats band metrics big numbers", "web"),
    ],
    # Empty / error / status states
    "empty-error": [
        ("screens", "404 page not found illustration", "web"),
        ("screens", "empty state no data illustration CTA", "web"),
        ("screens", "error page something went wrong retry", "web"),
        ("screens", "loading skeleton shimmer placeholder", "web"),
        ("screens", "server maintenance status page incidents", "web"),
        ("screens", "offline mode no connection banner", "web"),
        ("screens", "permission denied access restricted screen", "web"),
        ("screens", "search no results suggestions empty", "web"),
    ],
    # Billing & account management
    "billing": [
        ("screens", "billing history invoices table download", "web"),
        ("screens", "payment method credit card management", "web"),
        ("screens", "subscription plan usage limit upgrade", "web"),
        ("screens", "team seats billing members invite", "web"),
        ("screens", "checkout payment form fields card", "web"),
        ("screens", "plan downgrade cancel retention flow", "web"),
        ("screens", "credits top up prepaid balance", "web"),
        ("screens", "tax address region billing details form", "web"),
        ("screens", "usage based metered pricing breakdown", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios paywall subscription plans", "ios"),
        ("screens", "ios in-app purchase confirm sheet", "ios"),

    ],
    # Notification & email design
    "notifications": [
        ("screens", "notification center dropdown list unread", "web"),
        ("screens", "email digest newsletter design layout", "web"),
        ("screens", "transactional email verification welcome", "web"),
        ("screens", "in-app notification preferences toggles matrix", "web"),
        ("screens", "mentions activity notifications panel", "web"),
        ("screens", "email notification settings digest frequency", "web"),
        ("screens", "push notification permission prompt banner", "web"),
        ("screens", "notification empty state all caught up", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios notification center list", "ios"),
        ("screens", "ios in-app inbox notifications feed", "ios"),

    ],
    # Mobile form factor (web responsive / app mirrors)
    "mobile": [
        ("screens", "mobile web navigation bottom tab bar", "web"),
        ("screens", "mobile responsive hero landing page", "web"),
        ("screens", "mobile chat conversation bubbles input", "web"),
        ("screens", "mobile settings list rows toggles", "web"),
        ("screens", "mobile onboarding carousel progress dots", "web"),
        ("screens", "mobile bottom sheet actions menu", "web"),
        ("screens", "mobile swipeable cards deck gestures", "web"),
        ("screens", "mobile floating action button compose", "web"),
        # --- native iOS (2026-11-30 mobile deepening) ---
        ("screens", "ios onboarding carousel welcome screens", "ios"),
        ("screens", "ios bottom sheet action menu", "ios"),
        ("screens", "ios settings profile list rows", "ios"),
        ("screens", "ios chat conversation keyboard input", "ios"),
        ("screens", "ios tab bar navigation home", "ios"),
        ("screens", "ios paywall subscription upgrade screen", "ios"),
        ("screens", "ios empty state illustration", "ios"),
        ("screens", "ios push notification permission prompt", "ios"),
        ("screens", "ios finance transaction list cards", "ios"),
        ("screens", "ios floating action button compose", "ios"),
        # --- native Android: NOT available via Mobbin MCP. platform="android" (any case)
        #     returns 0 results silently and tools/list has no android tool — the data model
        #     is iOS-centric. The 10 android queries added 2026-11-30 were removed the same
        #     day; do not re-add blindly. Re-test only if Mobbin ships android support.
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios camera scanner capture ui", "ios"),
        ("screens", "ios maps location navigation sheet", "ios"),
        ("screens", "ios media player now playing controls", "ios"),
        ("screens", "ios health stats rings progress", "ios"),

    ],
    # Advanced tables & dense data UI
    "tables": [
        ("screens", "spreadsheet style table inline editing cells", "web"),
        ("screens", "data table column resize sort multi select", "web"),
        ("screens", "table grouping rows expandable details", "web"),
        ("screens", "airtable style grid base views", "web"),
        ("screens", "financial transactions table reconciled status", "web"),
        ("screens", "leaderboard ranking table with avatars", "web"),
        ("screens", "table bulk actions toolbar selection", "web"),
        ("screens", "table saved views filters tabs", "web"),
    ],
    # Settings center & preferences
    "settings": [
        ("screens", "account settings center anchors sections", "web"),
        ("screens", "workspace preferences general configuration", "web"),
        ("screens", "integration settings connect service cards", "web"),
        ("screens", "API keys tokens management regenerate", "web"),
        ("screens", "webhooks endpoint configuration events", "web"),
        ("screens", "appearance theme display preferences", "web"),
        ("screens", "domain custom URL configuration verify", "web"),
        ("screens", "danger zone account deletion transfer", "web"),
        # --- native platform expansion (2026-11-30) ---
        ("screens", "ios settings profile detail rows", "ios"),
        ("screens", "ios preferences toggles sections", "ios"),

    ],
    # --- product-domain expansion (2026-12-01, round 7) ---
    # Travel & booking
    "travel": [
        ("screens", "flight search results list fare cards", "web"),
        ("screens", "airline seat map selection cabin", "web"),
        ("screens", "boarding pass mobile ticket qr code", "web"),
        ("screens", "trip itinerary timeline days", "web"),
        ("screens", "hotel room booking detail photos", "web"),
        ("screens", "flight status gate change alert", "web"),
        ("screens", "check-in flow steps confirmation", "web"),
        ("screens", "travel wallet documents wallet passes", "web"),
        ("screens", "ios flight boarding pass wallet card", "ios"),
        ("screens", "ios seat map pick seat", "ios"),
    ],
    # Fitness & training
    "fitness": [
        ("screens", "activity rings move exercise stand", "web"),
        ("screens", "workout live metrics heart rate timer", "web"),
        ("screens", "interval rest timer countdown workout", "web"),
        ("screens", "exercise picker muscle group list", "web"),
        ("screens", "streak calendar habit consistency grid", "web"),
        ("screens", "personal record stats best lifts", "web"),
        ("screens", "training program week plan schedule", "web"),
        ("screens", "ios workout summary rings celebration", "ios"),
        ("screens", "ios rest timer between sets", "ios"),
        ("screens", "ios strength exercise set logging", "ios"),
    ],
    # Personal finance & banking
    "fintech": [
        ("screens", "bank account balance transactions list", "web"),
        ("screens", "money transfer amount keypad confirm", "web"),
        ("screens", "payment card management freeze virtual card", "web"),
        ("screens", "spending insights category breakdown budget", "web"),
        ("screens", "savings goal progress contribution", "web"),
        ("screens", "scheduled recurring payments list", "web"),
        ("screens", "transaction detail receipt merchant", "web"),
        ("screens", "ios wallet card stack balance", "ios"),
        ("screens", "ios transfer send money keypad", "ios"),
        ("screens", "ios transactions grouped by date", "ios"),
    ],
    # Food & delivery
    "food": [
        ("screens", "restaurant menu categories dish list", "web"),
        ("screens", "dish detail modifiers add to cart", "web"),
        ("screens", "delivery order live tracking map", "web"),
        ("screens", "table reservation date party size", "web"),
        ("screens", "grocery list shopping cart items", "web"),
        ("screens", "recipe steps ingredients cooking mode", "web"),
        ("screens", "split bill tip calculator group", "web"),
        ("screens", "ios restaurant menu ordering", "ios"),
        ("screens", "ios food delivery cart checkout", "ios"),
        ("screens", "ios order tracking courier map", "ios"),
    ],
    # Photo & imaging
    "photo": [
        ("screens", "photo library grid selection mode counter", "web"),
        ("screens", "photo editor filter strip thumbnails", "web"),
        ("screens", "photo adjustment sliders brightness contrast", "web"),
        ("screens", "crop rotate straighten photo tool", "web"),
        ("screens", "before after image comparison slider", "web"),
        ("screens", "collage layout picker photo grid", "web"),
        ("screens", "image metadata exif info panel", "web"),
        ("screens", "ios photo picker multi select", "ios"),
        ("screens", "ios photo edit filters sliders", "ios"),
    ],
    # Video & streaming
    "video": [
        ("screens", "video player scrubber chapters markers", "web"),
        ("screens", "continue watching rail thumbnails progress", "web"),
        ("screens", "episode selector season list", "web"),
        ("screens", "playback speed subtitle audio track menu", "web"),
        ("screens", "cast to device sheet devices", "web"),
        ("screens", "video trim editor timeline handles", "web"),
        ("screens", "short form vertical video feed", "web"),
        ("screens", "ios video player controls overlay", "ios"),
        ("screens", "ios streaming detail episodes", "ios"),
    ],
    # Learning & education
    "education": [
        ("screens", "course player lesson list sidebar progress", "web"),
        ("screens", "quiz question multiple choice answer", "web"),
        ("screens", "flashcard flip study deck", "web"),
        ("screens", "learning progress dashboard streak", "web"),
        ("screens", "certificate achievement completion", "web"),
        ("screens", "assignment submission upload rubric", "web"),
        ("screens", "ios lesson course player", "ios"),
        ("screens", "ios flashcards study session", "ios"),
    ],
    # Health & medical
    "health": [
        ("screens", "medication reminder schedule pills list", "web"),
        ("screens", "symptom log severity tracker", "web"),
        ("screens", "vitals trend blood pressure chart", "web"),
        ("screens", "sleep stages hypnogram chart", "web"),
        ("screens", "appointment booking doctor slot", "web"),
        ("screens", "lab test results report values range", "web"),
        ("screens", "ios medication schedule reminders", "ios"),
        ("screens", "ios symptom check body map", "ios"),
        ("screens", "ios sleep tracking stages", "ios"),
    ],
    # --- product-domain expansion (2026-12-02) ---
    "shopping": [
        ("screens", "order tracking delivery status timeline", "web"),
        ("screens", "delivery ETA parcel map courier", "web"),
        ("screens", "customer review photo gallery rating breakdown", "web"),
        ("screens", "size guide fit selector chart", "web"),
        ("screens", "promo code entry discount applied summary", "web"),
        ("screens", "checkout address shipping method steps", "web"),
        ("screens", "store pickup availability locator", "web"),
        ("screens", "flash sale countdown deal banner", "web"),
        ("screens", "wishlist saved items grid", "web"),
        ("screens", "return refund request item picker", "web"),
        ("screens", "ios order tracking delivery map", "ios"),
        ("screens", "ios product detail sticky buy bar", "ios"),
        ("screens", "ios cart checkout sheet", "ios"),
    ],
    "music": [
        ("screens", "now playing full screen album art controls", "web"),
        ("screens", "play queue up next reorder list", "web"),
        ("screens", "synchronized lyrics scrolling view", "web"),
        ("screens", "playlist header cover track list", "web"),
        ("screens", "album grid library browse", "web"),
        ("screens", "artist page top tracks similar artists", "web"),
        ("screens", "mini player bottom bar progress", "web"),
        ("screens", "equalizer audio settings sliders", "web"),
        ("screens", "sleep timer playback settings sheet", "web"),
        ("screens", "podcast episode player chapters", "web"),
        ("screens", "ios now playing sheet queue", "ios"),
        ("screens", "ios lyrics full screen view", "ios"),
        ("screens", "ios mini player tab bar", "ios"),
    ],
    "news": [
        ("screens", "article reader typography scroll progress", "web"),
        ("screens", "breaking news alert banner live", "web"),
        ("screens", "topic chips feed personalization", "web"),
        ("screens", "live blog updates timeline timestamps", "web"),
        ("screens", "audio news brief player transcript", "web"),
        ("screens", "saved articles reading list", "web"),
        ("screens", "newsletter subscribe inline card", "web"),
        ("screens", "newspaper column editorial layout", "web"),
        ("screens", "search trending topics results", "web"),
        ("screens", "ios article reader share actions", "ios"),
        ("screens", "ios headline feed cards", "ios"),
    ],
    "weather": [
        ("screens", "hourly forecast horizontal strip", "web"),
        ("screens", "ten day forecast list rows", "web"),
        ("screens", "weather radar precipitation map", "web"),
        ("screens", "severe weather alert warning banner", "web"),
        ("screens", "air quality index card pollutants", "web"),
        ("screens", "sunrise sunset arc daylight", "web"),
        ("screens", "precipitation chance chart bars", "web"),
        ("screens", "location switcher saved cities", "web"),
        ("screens", "weather widget compact variants", "web"),
        ("screens", "ios weather hourly detail", "ios"),
        ("screens", "ios radar map layers", "ios"),
    ],
    "productivity": [
        ("screens", "kanban task board columns drag", "web"),
        ("screens", "pomodoro focus timer session", "web"),
        ("screens", "calendar week view events", "web"),
        ("screens", "habit tracker streak grid", "web"),
        ("screens", "note editor slash command menu", "web"),
        ("screens", "task inbox triage list", "web"),
        ("screens", "project timeline gantt bars", "web"),
        ("screens", "daily agenda today view", "web"),
        ("screens", "time blocking schedule planner", "web"),
        ("screens", "ios focus timer live activity", "ios"),
        ("screens", "ios habit grid streaks", "ios"),
    ],
    "social": [
        ("screens", "feed post card likes comments", "web"),
        ("screens", "stories rail avatars seen unseen", "web"),
        ("screens", "post composer media attachments", "web"),
        ("screens", "comment thread replies nested", "web"),
        ("screens", "reaction bar emoji picker", "web"),
        ("screens", "follow suggestions people cards", "web"),
        ("screens", "profile header stats tabs", "web"),
        ("screens", "activity notifications likes follows", "web"),
        ("screens", "direct message list chat", "web"),
        ("screens", "quote repost share sheet", "web"),
        ("screens", "ios feed post card actions", "ios"),
        ("screens", "ios stories viewer progress", "ios"),
    ],
    # v6.5.0 product-domain expansion (automotive / real-estate / crypto /
    # dating / gaming / sports). Web-first with two iOS probes per domain.
    "automotive": [
        ("screens", "ev charging station map list connector detail", "web"),
        ("screens", "car companion app vehicle status dashboard", "web"),
        ("screens", "trip computer drive summary stats", "web"),
        ("screens", "parking spot finder booking", "web"),
        ("screens", "car insurance policy detail coverage", "web"),
        ("screens", "vehicle service booking appointment", "web"),
        ("screens", "fuel price comparison station list", "web"),
        ("screens", "car listing browse filters compare", "web"),
        ("screens", "ios ev charging session live activity", "ios"),
        ("screens", "ios car status widget lock screen", "ios"),
    ],
    "real-estate": [
        ("screens", "property listing card photos price specs", "web"),
        ("screens", "apartment detail floor plan gallery", "web"),
        ("screens", "mortgage affordability calculator", "web"),
        ("screens", "schedule home tour time slots", "web"),
        ("screens", "saved homes collection board", "web"),
        ("screens", "neighborhood map amenities", "web"),
        ("screens", "agent profile contact card", "web"),
        ("screens", "rent application status timeline", "web"),
        ("screens", "ios property listing gallery", "ios"),
        ("screens", "ios rent payment schedule", "ios"),
    ],
    "crypto": [
        ("screens", "token detail price chart buy sell", "web"),
        ("screens", "wallet asset list balances", "web"),
        ("screens", "swap token quote slippage", "web"),
        ("screens", "staking validator rewards list", "web"),
        ("screens", "transaction detail hash status", "web"),
        ("screens", "portfolio allocation donut", "web"),
        ("screens", "gas fee estimate confirmation", "web"),
        ("screens", "watchlist price alerts", "web"),
        ("screens", "ios crypto token chart", "ios"),
        ("screens", "ios wallet send receive", "ios"),
    ],
    "dating": [
        ("screens", "profile card swipe photos prompts", "web"),
        ("screens", "match celebration mutual like", "web"),
        ("screens", "filters distance age preferences", "web"),
        ("screens", "conversation starter prompt reply", "web"),
        ("screens", "date planning venue suggestions", "web"),
        ("screens", "safety block report sheet", "web"),
        ("screens", "profile editor photo grid prompts", "web"),
        ("screens", "discover stack cards actions", "web"),
        ("screens", "ios swipe deck profile", "ios"),
        ("screens", "ios match screen", "ios"),
    ],
    "gaming": [
        ("screens", "match lobby players ready countdown", "web"),
        ("screens", "leaderboard ranks tiers avatars", "web"),
        ("screens", "achievement badge unlocked detail", "web"),
        ("screens", "season pass reward track", "web"),
        ("screens", "player profile stats recent matches", "web"),
        ("screens", "tournament bracket rounds", "web"),
        ("screens", "inventory item grid rarity", "web"),
        ("screens", "match result scoreboard summary", "web"),
        ("screens", "ios game leaderboard", "ios"),
        ("screens", "ios achievement unlocked", "ios"),
    ],
    "sports": [
        ("screens", "live scoreboard game clock quarters", "web"),
        ("screens", "player stat comparison head to head", "web"),
        ("screens", "team lineup formation pitch", "web"),
        ("screens", "match schedule fixtures list", "web"),
        ("screens", "league standings table form", "web"),
        ("screens", "highlight reel video feed", "web"),
        ("screens", "ticket selection seating match", "web"),
        ("screens", "training workout plan drills", "web"),
        ("screens", "ios live score card", "ios"),
        ("screens", "ios player stats", "ios"),
    ],
}


def load_token():
    with open(TOKEN_FILE, encoding="utf-8") as f:
        return json.load(f)["access_token"]


def mcp_call(token, payload, retries=3):
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
    }
    for attempt in range(retries):
        req = urllib.request.Request(MCP_URL, data=json.dumps(payload).encode(), headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                raw = resp.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("Retry-After", "5"))
                print(f"  429 rate-limited, waiting {wait}s...")
                time.sleep(wait)
                continue
            raise
        m = re.search(r"data: (.*)", raw)
        return json.loads(m.group(1))
    raise RuntimeError("MCP call failed after retries")


def search(token, kind, query, platform, limit=8):
    tool = {"screens": "search_screens", "flows": "search_flows", "sections": "search_sections"}[kind]
    args = {"query": query, "limit": limit}
    if platform:
        args["platform"] = platform
    last_err = None
    for attempt in range(3):
        try:
            res = mcp_call(token, {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                                   "params": {"name": tool, "arguments": args}})
            break
        except Exception as ex:  # network/SSL hiccups: retry with backoff
            last_err = ex
            wait = 3 * (attempt + 1)
            print(f"  network error ({type(ex).__name__}), retry in {wait}s...")
            time.sleep(wait)
    else:
        print(f"  query failed after retries: {last_err}")
        # 401 = access_token expired (1h TTL). Abort the whole run instead of
        # burning the remaining categories with empty results (2026-11-17 and
        # 2026-11-30 rounds: silent 401s overwrote category JSONs with empty
        # blocks and wasted the rest of the queue). Stop -> refresh -> resume.
        if "401" in str(last_err):
            raise SystemExit("401: access_token expired — refresh and resume from this category")
        return {}
    content = res.get("result", {}).get("content", [])
    # The MCP response may prepend a non-JSON notice (e.g. AI usage banner);
    # skip text items that don't parse and use the first JSON payload instead.
    fallback = None
    for item in content:
        if item.get("type") == "text":
            try:
                return json.loads(item["text"])
            except json.JSONDecodeError:
                if fallback is None:
                    fallback = {"raw": item["text"]}
    return fallback or {}


def download(url, path, tries=3):
    # The CDN intermittently drops mid-stream (SSL EOF / IncompleteRead). Writing
    # straight to `path` left 0-byte files behind whenever that happened, so buffer
    # to a .part file and only rename on success; retry transient failures here.
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    tmp = path + ".part"
    last = None
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = resp.read()
            if not data:
                raise IOError("empty response")
            with open(tmp, "wb") as f:
                f.write(data)
            os.replace(tmp, path)
            return
        except Exception as ex:  # network/SSL hiccup: back off and retry
            last = ex
            time.sleep(2 * (i + 1))
    if os.path.exists(tmp):
        os.remove(tmp)
    raise last


def fetch_category(token, cat, queries):
    cat_dir = os.path.join(REF_DIR, cat)
    os.makedirs(cat_dir, exist_ok=True)
    all_results = []
    img_i = 0
    for kind, query, platform in queries:
        print(f"[{cat}] {kind}: {query[:60]}...")
        data = search(token, kind, query, platform, limit=16)
        entries = data.get("screens") or data.get("flows") or data.get("sections") or []
        all_results.append({"kind": kind, "query": query, "platform": platform, "results": data})
        for e in entries:
            img_url = e.get("image_url")
            if not img_url:
                continue
            app = re.sub(r"[^A-Za-z0-9_-]+", "_", e.get("app_name", "unknown"))
            ext = ".png"
            img_i += 1
            dest = os.path.join(cat_dir, f"{img_i:02d}_{app}{ext}")
            try:
                download(img_url, dest)
                print(f"  saved {os.path.basename(dest)}")
            except Exception as ex:
                print(f"  download failed: {ex}")
            time.sleep(0.3)
        time.sleep(1.0)
    with open(os.path.join(REF_DIR, f"{cat}.json"), "w", encoding="utf-8") as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)
    print(f"[{cat}] done: {img_i} images")


def main():
    cats = sys.argv[1:] or list(CATEGORIES)
    token = load_token()
    os.makedirs(REF_DIR, exist_ok=True)
    for cat in cats:
        if cat not in CATEGORIES:
            print(f"unknown category: {cat}; available: {list(CATEGORIES)}")
            sys.exit(1)
        fetch_category(token, cat, CATEGORIES[cat])


if __name__ == "__main__":
    main()
