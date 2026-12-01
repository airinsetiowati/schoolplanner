---
name: Academic Clarity
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#434655'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#712ae2'
  on-secondary: '#ffffff'
  secondary-container: '#8a4cfc'
  on-secondary-container: '#fffbff'
  tertiary: '#006242'
  on-tertiary: '#ffffff'
  tertiary-container: '#007d55'
  on-tertiary-container: '#bdffdb'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#eaddff'
  secondary-fixed-dim: '#d2bbff'
  on-secondary-fixed: '#25005a'
  on-secondary-fixed-variant: '#5a00c6'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.025em
  display-md:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0.005em
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.015em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.025em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-compact: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

The design system embodies a contemporary, institutional-grade administrative suite tailored for vocational high schools (SMK) and modern educational institutions. The design direction merges Corporate Modern precision with warm Minimalist utility. It projects efficiency, discipline, intellectual vitality, and systematic transparency without feeling bureaucratic or intimidating.

The user interface caters to educators, academic administrators, department heads, and students managing dense data: scheduling curriculums, tracking vocational competencies, monitoring attendance, and orchestrating school milestones. The visual tone evokes clarity, dependable structure, and calm focus under operational load. Interactions feel crisp, surfaces remain light and breathable, and dense informational clusters maintain strict visual hierarchy through restrained elevation and subtle borders.

## Colors

The palette relies on high-luminance, pristine backgrounds paired with targeted high-contrast chromatic accents for visual guidance and operational feedback.

### Core Roles
- **Primary Blue (`#2563EB`, active `#1D4ED8`)**: Anchors primary workflows, system commands, active navigational states, and focus triggers. Represents trust and structural dependability.
- **Secondary Violet (`#7C3AED`, hover/active `#6D28D9`)**: Serves as a sophisticated accent for specialized academic achievements, vocational tracks (SMK competencies), milestone indicators, and analytical highlights.
- **Neutral Core**:
  - Surface Background: `#F8FAFC` (Slate 50) for canvas backgrounds.
  - Surface Card/Panel: `#FFFFFF` (Pure White) for content cards, modals, and navigation drawers.
  - Border Subdued: `#E2E8F0` (Slate 200) for structural division and grid outlines.
  - Text Primary: `#0F172A` (Slate 900) for titles and critical data points.
  - Text Secondary: `#334155` (Slate 700) for regular body content and descriptive notes.
  - Text Muted: `#64748B` (Slate 500) for captions, meta tags, and inactive icons.

### Semantic Status Palette
- **Success (`#10B981`)**: Completed curriculum modules, verified attendance, and on-track status. Background tint: `#ECFDF5`.
- **Warning (`#F59E0B`)**: Pending approvals, room scheduling conflicts, and upcoming deadlines. Background tint: `#FFFBEB`.
- **Critical/Destructive (`#EF4444`)**: Unscheduled exams, severe attendance deficits, and deletion operations. Background tint: `#FEF2F2`.

## Typography

The design system implements a single, high-performance grotesque sans-serif: **Inter**. Built for numerical legibility, dense tabular data, and micro-labeling, Inter provides uniform optical density across large desktop displays and compact split-screen panes.

### Typographic Principles
- **Tabular Figures**: For scheduling slots, time indicators, and student identification numbers (NISN), always enable font feature settings `"tnum"` (tabular figures) to ensure clean vertical alignment.
- **Hierarchy Separation**: High-level headers (`display-lg`, `headline-lg`) utilize negative tracking (`-0.025em` to `-0.015em`) with semi-bold to bold weights to command context without adding visual clutter.
- **Body & Captions**: Body levels prioritize generous line height ratios (1.5x–1.6x) in muted neutrals to reduce cognitive fatigue during prolonged operational periods.

## Layout & Spacing

The architecture operates on an 8-point baseline grid with a desktop-first dashboard structure. 

### Structural Layout
- **Fixed Navigation Sidebar**: 260px fixed width on desktop displays (`>= 1024px`), collapsible to 72px icon-rail mode on intermediate displays (`768px - 1023px`), and tucked into an off-canvas drawer on mobile (`< 768px`).
- **Fixed Top Header**: 64px fixed height pinned across the content canvas, accommodating institutional branding, search mechanisms, quick notification triggers, and user profile metadata.
- **Main Canvas Grid**: A fluid 12-column content container bounded by a maximum content width of 1600px, flanked by `margin` (`2rem`) on desktop. For modular dashboards, widgets span 3, 4, 6, 8, or 12 columns with standard 24px (`1.5rem`) gutters.

### Responsive Breakpoints
- **Desktop (>= 1280px)**: 12 columns, 24px gutters, persistent full sidebar, dual-pane master-detail workflows allowed.
- **Laptop / Tablet Landscape (1024px – 1279px)**: 12 columns, 16px gutters, collapsed 72px navigation rail, single primary view with contextual modals.
- **Tablet Portrait (768px – 1023px)**: 8 columns, 16px gutters, off-canvas navigation.
- **Mobile (< 768px)**: 4 columns, 16px canvas margins, vertical card stacking with unified tap targets (minimum 44px).

## Elevation & Depth

Visual hierarchy uses **low-contrast borders combined with ultra-diffused, ambient drop shadows**. Surfaces remain close to the canvas, avoiding theatrical layers in favor of institutional clarity.

### Depth Levels
- **Level 0 (Base Canvas)**: Background color `#F8FAFC`. Zero elevation, zero shadow.
- **Level 1 (Cards, Tables, Panels)**: `#FFFFFF` resting on `#F8FAFC`. Structured using a 1px continuous outline in `#E2E8F0` and an ambient shadow: `0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.05)`.
- **Level 2 (Interactive Hover & Flyouts)**: Elevated card states, small dropdown menus, and popovers. Outline remains `#E2E8F0` with shadow: `0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05)`.
- **Level 3 (Modals & Command Palettes)**: Centered contextual overlays. Layered over a Slate-900 backdrop with 40% opacity (`rgba(15, 23, 42, 0.4)`). Shadow: `0 20px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)`.

No pure black shadows are allowed; all shadows are tinted with the neutral tone (`rgba(15, 23, 42, ...)`).

## Shapes

The design uses a **Rounded** shape language (Level 2), providing a gentle balance between technical precision and modern ergonomics.

### Standardized Geometry
- **Micro Elements (Badges, Status Tags, Small Inputs)**: `rounded` (0.5rem / 8px).
- **Standard Controls (Buttons, Inputs, Selects, Dropdowns)**: `rounded-lg` (0.75rem / 12px) to provide a soft, tactile target.
- **Cards & Data Tables**: `rounded-xl` (1rem / 16px) for major bounding boxes, framing content cleanly against `#F8FAFC`.
- **Pill Variant (`rounded-full`)**: Reserved exclusively for dynamic status badges, active filter tags, avatar frames, and floating action shortcuts.

## Components

### Buttons
- **Primary**: Solid `#2563EB` fill, `#FFFFFF` text, `rounded-lg` (12px), 40px height for standard actions (padding: `0.5rem 1rem`), font `label-lg`. Hover: `#1D4ED8`. Active: scale 0.99. Focus: 2px ring `#2563EB` with 2px white offset.
- **Secondary (Vocational/Accent)**: Solid `#7C3AED` fill, `#FFFFFF` text. Hover: `#6D28D9`. Used for distinctive actions like scheduling automation or grade finalization.
- **Tertiary / Outline**: Background `#FFFFFF`, border 1px solid `#E2E8F0`, text `#334155`. Hover: background `#F8FAFC`, border `#CBD5E1`.
- **Ghost**: Background transparent, text `#64748B`. Hover: background `#F1F5F9`, text `#0F172A`.

### Input Fields & Selects
- 40px height, background `#FFFFFF`, border 1px solid `#E2E8F0`, `rounded-lg` (12px), font `body-md`.
- Placeholder text in `#94A3B8`.
- Focus state: Border transitions to `#2563EB` with a `0 0 0 3px rgba(37, 99, 235, 0.15)` focus ring.
- Error state: Border `#EF4444`, ring `0 0 0 3px rgba(239, 68, 68, 0.15)`.

### Cards & Container Panels
- Surface: `#FFFFFF` fill, 1px border `#E2E8F0`, `rounded-xl` (16px), elevation Level 1.
- Padding: `1.5rem` (`space-lg`) for primary body. Divided internally by 1px horizontal borders in `#F1F5F9`.

### Chips & Status Badges
- Displayed as `rounded-full` or `rounded-md` with `label-sm` tracking.
- Success: Background `#ECFDF5`, text `#065F46`, optional 6px dot `#10B981`.
- Warning: Background `#FFFBEB`, text `#92400E`, optional 6px dot `#F59E0B`.
- Danger: Background `#FEF2F2`, text `#991B1B`, optional 6px dot `#EF4444`.
- Neutral/Info: Background `#EFF6FF`, text `#1E40AF`, optional 6px dot `#2563EB`.

### Checkboxes & Radio Controls
- Checkbox: 18x18px, `rounded` (4px), border 1.5px solid `#CBD5E1`. Checked state: background `#2563EB`, border `#2563EB`, checkmark icon in pure white.
- Radio: 18x18px, circular (`rounded-full`), border 1.5px solid `#CBD5E1`. Selected state: border `#2563EB`, with a 6px centered `#2563EB` inner dot.

### Specialized School Management Components
- **Timetable / Schedule Block**: High-clarity micro-cards positioned within calendar grids. Background: `#F8FAFC`, left border 3px solid primary (`#2563EB`) or secondary (`#7C3AED`), containing class code, teacher name, room indicator, and duration metrics.
- **Attendance Matrix Grid**: Clean matrix layout with compact interactive pill buttons displaying status icons (Present, Excused, Absent) with corresponding semantic tinting.
- **Student Performance Metric Card**: Minimalist card with integrated visual progress bars (4px height, background `#F1F5F9`, indicator `#2563EB` or `#7C3AED`) and trend tags.