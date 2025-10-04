# ExesManen - MERN Expense Approval Design Guidelines

## Design Approach: Utility-First with Professional Polish

This is a utility-focused enterprise application where efficiency, clarity, and data visualization are paramount. The design follows a modern SaaS dashboard pattern with professional polish and accessibility.

## Theme System

### Dual Theme Implementation
**Dark Theme (Primary)**
- Background: `#0f1724` (charcoal)
- Surface: `#111827`
- Primary: `#06b6d4` (teal/cyan)
- Accent: `#f59e0b` (amber)
- Text: Chalk-white with muted grays for secondary text

**Light Theme**
- Background: `#ffffff`
- Surface: `#f8fafc` (subtle gray)
- Primary: `#0f172a` (deep indigo)
- Accent: `#06b6d4` (teal)
- Text: Dark charcoal with muted grays

**Theme Toggle**: Persistent localStorage preference, respect `prefers-color-scheme`, accessible toggle in navbar

## Typography & Spacing

**Font Families**
- UI Text: Inter or Manrope
- Display (optional dark mode): Chalk-style display font for headings
- Monospace: For currency amounts and data

**Spacing System**
- Use Tailwind spacing primitives: 2, 4, 8, 12, 16, 20, 24 units
- Consistent padding: Cards use p-6, sections use py-12 or py-16
- Border radius tokens: sm (0.25rem), md (0.5rem), lg (1rem)

## Color Semantics

Define semantic color tokens in Tailwind config:
- `primary`: Main brand color (teal/indigo based on theme)
- `accent`: Highlight color (amber/teal)
- `success`: Approval states (#10b981)
- `warning`: Pending states (#f59e0b)
- `danger`: Rejection/errors (#ef4444)
- `muted`: Secondary text and borders

## Component Library

### Core Components
**AppShell**
- Top navbar: Logo left, search center, user menu + theme toggle right
- Left collapsible sidebar: Navigation with icons and labels
- Main content area: Responsive with max-width constraints

**Card**
- Elevated surface with subtle shadow in light mode
- Border + subtle glow in dark mode
- Consistent padding (p-6) and border-radius (lg)

**DataTable** (TanStack Table)
- Sticky header with column sorting
- Server-side pagination controls
- Row hover effects with subtle elevation
- Filter controls in toolbar
- Export buttons (Excel/PDF) in table actions
- Responsive: Stack on mobile or horizontal scroll

**FormField**
- Label with required indicator
- Input with focus ring (primary color)
- Helper text below (muted)
- Error state with danger color and icon
- Consistent spacing between fields

**Buttons**
- Primary: Solid background, white text, subtle shadow
- Ghost: Transparent with hover background
- Outline: Border with transparent background
- Hover: Scale-up micro-interaction (scale-105)
- When on images: Blurred background for outline variant

**FileUpload**
- Drag-and-drop area with dashed border
- Thumbnail preview after selection
- OCR progress bar (Tesseract processing)
- Clear/retry affordances
- Upload icon and microcopy

**Stepper** (Approval Chain)
- Horizontal stepper with avatar bubbles
- Connecting lines between steps
- Status indicators (completed/pending/rejected)
- Timestamps below each step
- Current step highlighted

**ApprovalChip**
- Pill-shaped status badges
- Color-coded: Green (Approved), Yellow (Pending), Red (Rejected)
- Icon + text combination

**Modal/Dialog**
- Headless UI Dialog for accessibility
- Backdrop blur
- Card-style content with elevation
- Close button (X) in top-right
- Action buttons in footer

**Toast Notifications**
- react-toastify or custom implementation
- Position: top-right
- Auto-dismiss with progress bar
- Success/error/info variants with icons

**Avatar**
- Circular with border
- Fallback: Initials on colored background
- Size variants: sm, md, lg

### Manager-Specific Components

**Approvals List (Left Pane)**
- Table or card grid layout
- Columns: Subject, Request Owner, Category, Status, Amount (converted), Actions
- Bulk selection checkboxes
- Quick approve button per row
- Sticky header for scrolling

**Detail Panel (Right Pane)**
- Split-screen or modal view
- Header: Subject, owner info, total amount display
- Converted amount display: `Total amount (in company's currency) = 49,896 USD` with conversion rate shown
- Receipt preview carousel
- Approval chain stepper (visual progress)
- Approval logs timeline (vertical with timestamps)
- Action buttons: Approve (comment modal), Reject (comment modal), Escalate, Undo
- Percentage progress circle for percentage-rule approvals
- Badge for specific approver rules (e.g., "CFO Required")

## Layout Patterns

### Admin Dashboard
- Grid layout for metrics cards (3-4 columns on desktop, stack on mobile)
- DataTable for all expenses with filters
- User management section with create user modal
- Approval rules configuration panel

### Employee Expense Create
- Two-column layout on desktop (form left, receipt preview right)
- Single column on mobile
- OCR detected fields highlighted with "edit" affordance
- Currency selector with country flags
- Category dropdown with icons
- Date picker component
- Submit button with loading state

### Manager Approvals
- Two-pane layout (list left 40%, detail right 60%)
- Responsive: Stack on mobile with tabs or accordion
- Bulk actions toolbar when items selected
- Real-time currency conversion display
- Filter panel (collapsible): Date range, status, category, owner

## Animation & Interactions

**Entry Animations** (Framer Motion)
- Page transitions: Fade + slight slide
- List items: Stagger children on mount
- Modals: Scale + fade from center
- Toast: Slide in from top-right

**Micro-interactions**
- Button hover: Scale-up (scale-105) + brightness increase
- Card hover: Subtle elevation increase (shadow transition)
- Table row hover: Background color transition
- File upload: Pulse animation during OCR processing

**Loading States**
- Skeleton loaders for lists (shimmer animation)
- Spinner for form submissions
- Progress bars for file uploads and OCR

**Empty States**
- Friendly illustrations (SVG)
- Helpful microcopy ("No expenses yet. Create your first one!")
- Primary CTA button

## Accessibility

- Headless UI for dialogs, menus, dropdowns (keyboard + screen reader support)
- WCAG AA contrast ratios (minimum 4.5:1 for text)
- Focus visible states with custom ring color
- Semantic HTML (headers, landmarks, lists)
- Alt text for all images and icons
- Aria labels for icon-only buttons
- Skip to main content link

## Visual Polish

- Smooth color transitions between themes (300ms ease)
- Consistent shadows: Use CSS variables `--card-shadow`, `--glass`
- Subtle glassmorphism effects in dark mode (backdrop-blur)
- Professional data visualization for metrics (if charts needed)
- Consistent iconography (Heroicons throughout)
- Friendly, concise microcopy ("Approve" not "Submit Approval")

## Responsive Breakpoints

- Mobile: < 640px (single column, stacked navigation)
- Tablet: 640px - 1024px (collapsible sidebar, 2-column layouts)
- Desktop: > 1024px (full multi-column, side-by-side panels)

## Images

**Login/Signup**: Optional branded illustration or abstract pattern background (non-distracting)
**Empty States**: Custom SVG illustrations for no data scenarios
**Receipts**: Always show thumbnail previews with zoom capability
**User Avatars**: Profile pictures with initials fallback

This application prioritizes clarity, efficiency, and professional polish suitable for enterprise expense management workflows.