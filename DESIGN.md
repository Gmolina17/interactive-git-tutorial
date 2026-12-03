---
name: GitHub from Zero
description: Interactive Git and GitHub practice course, shelved as a steel card catalog.
colors:
  cab-950: "#151d1a"
  cab-900: "#1c2622"
  cab-850: "#222d29"
  cab-800: "#27332e"
  cab-700: "#2e3b36"
  cab-600: "#3b4a44"
  cab-500: "#51635b"
  cab-300: "#97a89f"
  cab-200: "#c2cfc8"
  cab-100: "#e2e9e5"
  card: "#fbfaf5"
  card-2: "#f3f1e8"
  card-edge: "#e2ddcf"
  card-lifted: "#ffffff"
  editor-paper: "#fffefb"
  ruled: "#dbe3ea"
  rule-red: "#c8322b"
  ink: "#1b231f"
  ink-2: "#47524c"
  ink-3: "#6b7570"
  stamp: "#55408f"
  stamp-wash: "#ece7f6"
  brass: "#b4883a"
  brass-hi: "#dcb56a"
  brass-lo: "#7f5d22"
  brass-ink: "#20180a"
  chalk: "#f4f1e6"
  note-hint-bg: "#fbf4e4"
  note-hint-edge: "#e8d4a8"
  note-hint-ink: "#4d3a14"
  note-wrong-bg: "#fbeceb"
  note-wrong-edge: "#eac0bd"
  note-wrong-ink: "#6b1e1a"
  note-explain-edge: "#d2c8ea"
  note-explain-ink: "#2e2350"
typography:
  display:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "clamp(1.35rem, 1.05rem + 0.9vw, 1.75rem)"
    fontWeight: 750
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: "26px"
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "26px"
    fontFeature: "tnum"
  body-sm:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 620
    lineHeight: 1.5
  label:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.04em"
  call:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.02em"
  command:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "14.5px"
    fontWeight: 700
    lineHeight: 1.35
  code:
    fontFamily: "ui-monospace, SF Mono, Cascadia Mono, Menlo, Consolas, Ubuntu Mono, monospace"
    fontSize: "0.86em"
    fontWeight: 400
rounded:
  slip: "2px"
  card: "3px"
  drawer: "4px"
  ui: "6px"
spacing:
  xxs: "4px"
  xs: "6px"
  sm: "8px"
  md: "12px"
  gutter: "14px"
  lg: "16px"
  card-inset: "22px"
  line: "26px"
components:
  button:
    backgroundColor: "{colors.card-lifted}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.ui}"
    padding: "6px 11px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.card}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.ui}"
    padding: "6px 11px"
  button-primary-hover:
    backgroundColor: "{colors.cab-700}"
    textColor: "{colors.card}"
  button-ghost:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.ui}"
    padding: "6px 11px"
  button-ghost-hover:
    backgroundColor: "{colors.card-2}"
    textColor: "{colors.ink}"
  type-this:
    backgroundColor: "{colors.cab-800}"
    textColor: "{colors.chalk}"
    typography: "{typography.command}"
    rounded: "{rounded.ui}"
    padding: "8px 12px"
  type-this-action:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.brass-ink}"
    padding: "7px 12px"
  type-this-action-hover:
    backgroundColor: "{colors.brass-hi}"
    textColor: "{colors.brass-ink}"
  lesson-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "16px 22px"
  catalog-slip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.slip}"
    padding: "9px 12px 10px"
  catalog-slip-current:
    backgroundColor: "{colors.card-lifted}"
    textColor: "{colors.ink}"
  commit-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.slip}"
    width: "128px"
    height: "80px"
    padding: "4px 8px 0"
  drawer-frame:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "4px 8px"
  file-chip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.slip}"
    padding: "1px 6px"
  segmented:
    backgroundColor: "{colors.card-2}"
    textColor: "{colors.ink-2}"
    padding: "2px"
  segmented-on:
    backgroundColor: "{colors.card-lifted}"
    textColor: "{colors.ink}"
  tab:
    backgroundColor: "{colors.cab-800}"
    textColor: "{colors.cab-200}"
    padding: "6px 14px 7px"
  tab-selected:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
  rail-link:
    backgroundColor: "{colors.cab-800}"
    textColor: "{colors.cab-100}"
    rounded: "{rounded.ui}"
    padding: "8px 10px"
  rail-link-on:
    textColor: "{colors.brass-hi}"
  note-hint:
    backgroundColor: "{colors.note-hint-bg}"
    textColor: "{colors.note-hint-ink}"
    rounded: "{rounded.ui}"
    padding: "10px 14px"
  note-wrong:
    backgroundColor: "{colors.note-wrong-bg}"
    textColor: "{colors.note-wrong-ink}"
    rounded: "{rounded.ui}"
    padding: "10px 14px"
  note-explain:
    backgroundColor: "{colors.stamp-wash}"
    textColor: "{colors.note-explain-ink}"
    rounded: "{rounded.ui}"
    padding: "10px 14px"
---

# Design System: GitHub from Zero

## Overview

**Creative North Star: "The Card Catalog"**

Git is treated as a library that remembers every loan. The course shell is a steel-green filing cabinet, and every piece of content is a white index card filed inside it. The course map is a catalog drawer of lesson slips. The lesson is one large card with a red header rule and ruled lines. Commits are cards hung on branch rods. The four places work can live are brass-framed drawer labels along the bottom of the cabinet. Done things get a violet date stamp. The metaphor lives in materials and in a few precise motions. The shell is a clean, modern, dense desktop app, not a costume.

The shell surrounds a set of **simulated surfaces**: an OS-themed terminal, a practice copy of GitHub, and mock VS Code and PyCharm windows. These deliberately imitate real products so the learner sees what they will see at work. Each sits inside its own window frame and follows its own embedded theme (see Components, Simulated surfaces). It is not governed by the Card Catalog palette or type.

Density is high. Three columns plus a drawer strip fill a 1440x900 viewport with no page scroll, so the hierarchy comes from material contrast between dark cabinet and light card, not from whitespace.

**Key Characteristics:**
- Dark steel-green cabinet surfaces around light, slightly warm index cards.
- Three accents, each with one job: red rules headers, violet means filed or done, brass means "you are here" or "act here".
- Public Sans for all reading and UI; Courier Prime only for identifiers (call numbers, hashes, branches, commands, stamps, counts).
- Physical depth: cards cast soft shadows on the cabinet, drawers are inset wells, the current card lifts out of its drawer.
- Motion happens only when work moves, and all of it stops under reduced motion.

## Colors

A cool, low-chroma steel-green ramp carries the cabinet. Warm off-white card stock carries the content, and three saturated inks each mark one kind of meaning.

### Primary
- **Index Rule Red** (rule-red): the red header rule of an index card. It draws the 2px rule under the lesson title, the 1px rule across each catalog slip (at 55% opacity) and commit card (60%), the underline of cheat-sheet section heads, and step numbers ("01").

### Secondary
- **Date-Stamp Violet** (stamp): ink for things that are filed or done. Used for commit date stamps, the "Lesson filed" stamp, done-lesson stamps on catalog slips, completed step notches and ticks, and the drawer count when a drawer lights up. Its wash (stamp-wash) backs the "explain" note and the editor save flash. Text selection is violet at 32% mix.

### Tertiary
- **Label Brass** (brass, with brass-hi and brass-lo): the brass label frames and pulls of the four drawers, plus every "you are here / act here" marker. That covers the current step notch, the progress fill (brass-lo to brass-hi), the "Put it in the terminal" action, the HEAD tag, the waiting dot, the unread tab dot, the active rail link, and the dirty-file save button. brass-hi is the global focus ring. Text on a brass fill uses brass-ink, never white.

### Neutral
- **Cabinet Steel** (cab-950 to cab-100): page ground (cab-700), the rail (cab-900 to cab-850 gradient), the inset drawer well (cab-950), the history panel (cab-850), tabs and buttons on the cabinet (cab-800, hover cab-600), and text on the cabinet: cab-100 primary, cab-200 secondary, cab-300 for quiet labels.
- **Card Stock** (card, card-2, card-edge): the card face, recessed fields and chapter tabs on the card, and the card's own hairlines and borders. card-lifted (pure white) is reserved for the lifted state: the current catalog slip, pressed segmented button, secondary buttons and the next-lesson card.
- **Ledger Blue** (ruled): the ruled lines of the lesson body and cheat-sheet row dividers.
- **Card Ink** (ink, ink-2, ink-3): primary, secondary and tertiary text on card stock.
- **Chalk** (chalk): the command text inside the dark "Type this" strip.
- **Feedback notes**: the hint note (amber paper), the wrong-command note (pink paper) and the explain note (violet wash) each carry their own background, edge and ink tokens.

### Named Rules
**The Cabinet and Card Rule.** Reading content goes on card stock in ink tones. The cabinet carries only navigation, status and frames, in cab-100 to cab-300 text. A paragraph of prose never sits directly on steel.

**The One Job Per Ink Rule.** Red rules headers and numbers. Violet means filed, done or explained. Brass means current or actionable. Do not borrow an ink for another meaning: no violet buttons, no red status, no brass headings.

## Typography

**Body Font:** Public Sans (with system-ui, sans-serif), variable weight 100 to 900, self-hosted.
**Label/Mono Font:** Courier Prime (with Courier New, monospace) at 400 and 700, self-hosted.
**Code Font:** the platform monospace stack (ui-monospace, SF Mono, Cascadia Mono, Menlo, Consolas, Ubuntu Mono) for inline code, file chips and the practice editor.

**Character:** a neutral civic sans does all the reading. A typewriter face plays the catalog clerk who types call numbers onto cards. Public Sans uses intermediate weights freely (450, 560, 600, 620, 650, 680, 700, 750), and the body sets tabular numerals.

### Hierarchy
- **Display** (750, clamp 1.35 to 1.75rem, 1.15, -0.02em): the lesson title on the lesson card. The cheat-sheet title takes the same voice at 28px.
- **Headline** (700, 18px, 26px line): step titles and the lesson outro heading. Sits on the 26px ruled pitch.
- **Title** (600, 13.5px, 1.3): lesson names on catalog slips.
- **Body** (400, 15px, 26px line, max 68ch): lesson prose, ruled. The summary under the title is 14px in ink-2, max 60ch.
- **Body small** (620, 13px): buttons and rail links. Notes are 14px on a 22px line.
- **Label** (650 to 700, 11.5 to 12.5px, 0.02 to 0.04em, sentence case): section labels on the cabinet ("History", "Where your work is"), chapter tabs, tab labels, drawer titles. These are always sentence case, never uppercase.
- **Call** (Courier Prime 400, 11.5 to 13px, 0.02em): call numbers such as "005 LOOP · 6 min", the rod (branch) labels.
- **Command** (Courier Prime 700, 11 to 14.5px): commands to type, commit hashes, drawer counts, drawer command hints, stamps, HEAD tags, cheat-sheet commands.

### Named Rules
**The Call Number Rule.** Courier Prime carries identifiers that are real data: a lesson number with its chapter code and duration, a commit hash, a branch, a command, a date stamp, a count. If the text would still make sense as a decorative caption with the data removed, it does not get Courier Prime and does not go above a heading.

**The Ruled Line Rule.** Lesson prose and step headings set on a 26px line so they share the pitch of the card's ruled lines (1px ledger-blue rule every 26px). Paragraph gaps are half a line (13px).

## Layout

The desktop shell is a full-viewport grid with no page scroll: a 272px rail, the lesson column (minmax 360px, 0.92fr), and the workbench (minmax 520px, 1.3fr). Below the lesson and workbench runs the drawer strip. Gaps are 14px vertical and 16px horizontal. The rail bleeds to the top and bottom edges. The lesson column stacks the lesson card over the History panel. The workbench stacks the terminal over the tabbed panel (GitHub / Editor / IDE) and rebalances its row ratio when a lesson focuses on one or the other.

Spacing is a tight 4 to 8 to 12 to 14 to 16 step with a 22px inset inside the lesson card. Panels scroll internally. The lesson body, the catalog drawer and the history strip each own their scroll.

Responsive behavior, as built:
- At 1280px and below the rail narrows to 248px.
- At 1120px and below the rail leaves the grid and becomes a 290px off-canvas drawer over a scrim, opened by a "Lessons" menu button in the lesson card. The history strip caps at 150px.
- At 820px and below everything stacks in one column: lesson card, workbench (terminal 300px, panel 560px), history, drawers. The lesson body caps at 38vh, the summary hides, the drawers go two by two, and the "Type this" action spans full width.
- When the viewport is 980px tall or shorter, the summary hides and the history strip caps at 160px.

## Elevation & Depth

Depth is physical and hybrid. Cards cast layered, slightly green-black shadows onto the cabinet. Drawers and the catalog well are recessed with inset shadows. The current item lifts with a deeper shadow. Inside a card everything is flat and separated by hairlines in card-edge. The steel surfaces get a faint top highlight (an inset 1px white line at 4 to 6%) to read as metal.

### Shadow Vocabulary
- **Card rest** (shadow-card): the lesson card, the workbench panel and the cheat sheet resting on the cabinet.
- **Lift** (shadow-lift): the current catalog slip, the open rail on narrow screens, terminal windows, a card mid-flight.
- **Slip** (`0 1px 2px rgb(0 0 0 / 0.35)`): catalog slips and file chips sitting in a drawer.
- **Drawer well** (`inset 0 2px 6px rgb(0 0 0 / 0.55), inset 0 0 0 1px rgb(0 0 0 / 0.4)`): the recessed catalog drawer in the rail.

### Named Rules
**The Lift Means Current Rule.** Only the item the learner is on lifts. The current catalog slip shifts out 10px, turns card-lifted white and takes shadow-lift. Hover nudges a slip 4px with no extra shadow.

## Shapes

Corners are small and paper-like. Slips, chips and commit cards are 2px, the lesson card is 3px, drawer housings 4px, and interactive controls 6px. Tabs round only their top corners (6px for workbench tabs, 5px for chapter tabs) so they read as file-folder tabs sitting on what is below them. Hard-edged rules carry the identity: the red header rule, the ruled lines, and the 2px brass frame with its 1px brass-lo inner and outer line. The only round things are status dots, the brass drawer pull (a 46x6px tab rounded at the bottom) and the rod rings on commit cards.

## Components

### Buttons
- **Shape:** gently squared (6px).
- **Default:** card-lifted face, card-edge border, ink text, 13px at 620, 6px 11px padding, faint 1px shadow. Hover darkens the border to ink-3. Active presses down 1px.
- **Primary:** ink fill with card-colored text. Hover goes to cab-700.
- **Ghost:** no fill or border, ink-2 text. Hover fills card-2.
- **Focus:** the global 2px brass-hi outline, 2px offset.
- Icons are 16px inline SVGs from one authored set, drawn as fills on a 16px grid.

### Type This strip
The signature call to action: a dark cabinet strip set into the card. A cab-900 "Type this" label, the command in chalk Courier Prime 700, and a brass "Put it in the terminal" action on the right (brass-ink text, hover brass-hi). On narrow screens the action wraps to full width.

### Cards / Containers
- **Lesson card:** card stock, 3px corners, shadow-card. The head holds the call number, OS and language segmented controls, the title, the summary, a 2px red rule bleeding edge to edge, and step notches (18x6px pills: card-edge pending, violet done, brass current scaled 1.35 high). The body is ruled. The foot has a card-edge top hairline and holds the waiting line and actions.
- **Notes:** 6px corners, 1px border, 10px 14px padding. Hint (amber paper), wrong (pink paper, plays a 0.4s sideways nudge), explain (violet wash).
- **Next-lesson card:** card-lifted with a card-edge border, 6px.

### Catalog slips (course map)
Lesson slips stacked in a recessed cab-950 drawer under chapter tabs. Chapter tabs alternate left, center and right placement in a 3-step cycle, like real divider tabs. Each slip shows a call number and minutes, a faint red header rule, and the title. A done slip gets a small rotated violet stamp after its call number.

### Chips
- **File chip:** card stock, platform mono 11.5px, 2px corners, slip shadow, truncating. Up to four show per drawer, then a cab-500 "+n" chip.

### Navigation
- **Rail:** brand mark (a tiny index card with a red rule), progress ("0/17 filed" with the count in brass-hi and a 4px brass bar in an inset track), the catalog drawer, and cab-800 rail links in the foot (active one gets a brass border and brass-hi text).
- **Workbench tabs:** cab-800 folder tabs with cab-200 text. The selected one turns to card stock and joins the panel below. A brass-hi dot marks a tab with unseen changes.
- **Segmented controls:** card-2 track with card-edge border at 7px. The pressed option is card-lifted with a 1px shadow.

### History strip (signature)
A cab-850 panel where each branch is a rod: a Courier Prime label (branch name, with HEAD in brass-hi) over a 3px steel rod line. Commits are 128x80px index cards hung on the rod by a ring. Each card has a hash call line ruled in red, a two-line message, the author's first name, and a violet date stamp rotated -3deg. A brass HEAD tag sits top right, and merge commits use card-2 stock. Forks are drawn as a 2px steel elbow with a 10px radius. A new commit card drops in (0.9s, from 46px above with a slight tilt) and gets its date stamp thumped on 0.55s later.

### Drawer labels: "Where your work is" (signature)
Four steel drawer fronts (working folder, staging area, local repository, GitHub origin), each with a brass label frame holding a card-stock label: icon, title, and a Courier count. Below the frame are the contents (file chips or a status line) and the command that moves work to the next drawer. A brass pull sits at the bottom edge. When a drawer's contents change it lights: the frame lifts 2px and warms to a pale brass card over 1.4s, and the count turns violet. Moved files fly between drawers as chips on a 720ms arc with a 90ms stagger, skipped entirely under reduced motion.

### Lesson filed stamp (signature)
On completion a double-ruled violet rubber stamp ("Lesson filed" plus a date line, Courier Prime 700, 22px, 0.14em) lands at -8deg with multiply blending. It thumps in from 1.9x scale with a blur over 0.6s.

### Practice editor
Built from shell tokens: editor-paper ground, card-2 tab bar, platform-mono 13px on a 20px line, a 44px gutter. Save is the primary button and turns brass while the file is dirty. Saving flashes the tab violet. Merge-conflict regions use pale green (ours) and pale blue (theirs) bands.

### Simulated surfaces (embedded themes, not Card Catalog)
These imitate real products for teaching. Their colors, fonts, glyph chrome and casing belong to the imitated product and live in their own stylesheets, scoped under their root class.
- **Terminal** (`.term[data-os]`): macOS Terminal "Basic" (white, SF Mono 12.5px, traffic lights, 10px corners); Windows Terminal with PowerShell in the Campbell scheme (#0c0c0c, Cascadia Mono 13px, tab strip and caption buttons); Ubuntu GNOME Terminal (aubergine #300a24, Ubuntu Mono 13px, header-bar buttons, 12px corners). Each has its own ANSI palette. Terminal windows take shadow-lift. A missed instruction pulses a brass-hi ring.
- **Practice GitHub** (`.ghp`): Primer light tokens (fg #1f2328, accent #0969da, success #1f883d, done #8250df) and system UI type, inside a neutral browser chrome. The one Card Catalog element inside the frame is the **Practice simulation** badge: Public Sans 650 11px on pale brass, so the learner always knows it is not GitHub.
- **VS Code** (`.vs`, Dark Modern) and **PyCharm** (`.pc`, New UI dark): each product's own panel colors, blue accents, file status colors and console header casing.

### Named Rules
**The Frame Boundary Rule.** A simulated surface's look stops at its window frame. Its colors, fonts, uppercase console heads and glyph caption buttons never leak into the shell, and shell tokens never restyle the inside of the imitation. The only exceptions are the Practice simulation badge and the brass nudge ring around the terminal.

## Do's and Don'ts

### Do:
- **Do** put every reading surface on card stock (card, 3px corners, shadow-card) and keep steel for frames, navigation and status.
- **Do** keep each ink to its job: rule-red for header rules and step numbers, stamp violet for filed, done and explained, brass for current and actionable.
- **Do** set lesson prose at 15px on a 26px line, inside 68ch, on the ruled card.
- **Do** use Courier Prime only for real identifiers: call numbers, hashes, branches, commands, counts, stamps.
- **Do** put text on brass fills in brass-ink (#20180a), and use brass-hi for the 2px focus outline everywhere in the shell.
- **Do** tie motion to work actually moving (a commit filed, a stamp, a drawer lighting, a file flying) and gate every animation behind `prefers-reduced-motion`, as the base stylesheet and the JS flyer already do.
- **Do** keep label text in sentence case at 11.5 to 12.5px, weight 650 to 700.
- **Do** draw shell icons as 16px inline SVGs from the authored set.

### Don't:
- **Don't** set prose or long text directly on the cabinet.
- **Don't** use violet or red for buttons, or brass for headings or body text.
- **Don't** use cab-400 or darker for text on cabinet surfaces. Quiet cabinet text is cab-300, and only on cab-700 or darker grounds.
- **Don't** let the stamp vocabulary spread past its three homes: commit date stamps, done-lesson slip stamps, and the Lesson filed stamp.
- **Don't** put a Courier Prime label above a heading unless it is a real call number carrying data.
- **Don't** apply Card Catalog tokens inside the terminal, GitHub, VS Code or PyCharm frames, or carry their product styling (uppercase console heads, glyph caption buttons, Primer blue) into the shell.
- **Don't** add page-level scroll on desktop. Panels own their scroll.
