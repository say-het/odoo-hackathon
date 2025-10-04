# ExesManen - Expense Approval System

## Overview

ExesManen is a full-stack expense reimbursement and approval system built with a modern tech stack. The application enables employees to submit expense claims with receipts, managers to review and approve/reject submissions, and administrators to oversee the entire organization's expense workflow. The system includes OCR receipt scanning, multi-currency support with real-time conversion, role-based approval workflows, and comprehensive reporting capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- **React 18** with TypeScript for type-safe component development
- **Vite** as the build tool and development server for fast HMR and optimized production builds
- **Wouter** for lightweight client-side routing instead of React Router

**UI & Styling**
- **Tailwind CSS** for utility-first styling with a custom design system
- **Shadcn/ui** component library (New York variant) for pre-built, accessible UI primitives
- **Radix UI** headless components for complex interactions (dialogs, dropdowns, accordions, etc.)
- **Framer Motion** for smooth animations and transitions
- **Heroicons** for consistent iconography
- **Dual theme system** (dark/light) with localStorage persistence and `prefers-color-scheme` detection

**State Management & Data Fetching**
- **TanStack Query (React Query)** for server state management, caching, and automatic refetching
- **React Context API** for global state (authentication and theme)
- Custom hooks for reusable logic (`use-toast`, `use-mobile`)

**Form Handling**
- **React Hook Form** with **Zod resolvers** for type-safe form validation
- File upload handling with **Multer** integration on backend

### Backend Architecture

**Server Framework**
- **Express.js** on Node.js for RESTful API endpoints
- Custom middleware pipeline for request logging, error handling, and authentication
- Development server runs on port 8080 (configurable via environment)

**Authentication & Authorization**
- **JWT (jsonwebtoken)** for stateless session management
- **bcrypt** for secure password hashing
- Role-based access control (RBAC) with three roles: `admin`, `manager`, `employee`
- Custom middleware (`authenticate`, `requireRole`) for protected routes

**Approval Engine**
- Custom approval workflow engine supporting:
  - **Sequential approval chains** (step-by-step approvers)
  - **Percentage-based rules** (approval when X% of approvers approve)
  - **Specific approver rules** (designated individuals like CFO)
- Escalation mechanism for edge cases
- Approval log tracking with timestamps and comments

**File Processing**
- **Multer** for receipt upload handling (images and PDFs up to 10MB)
- Client-side OCR using **Tesseract.js** to extract expense data from receipts
- File storage in local `/uploads/receipts` directory

**Export Capabilities**
- **ExcelJS** for generating Excel reports (admin-level expense summaries)
- **PDFKit** for generating PDF expense reports (employee-level)

### Data Storage

**Database**
- **PostgreSQL** via Neon serverless driver (`@neondatabase/serverless`)
- **Drizzle ORM** for type-safe database operations and migrations
- Schema-first design with Zod validation integration

**Data Models**
- **Companies**: Multi-tenant support with base currency configuration
- **Users**: Employee profiles with role, manager relationships, and company association
- **Expenses**: Expense claims with subject, amount, currency, category, receipts, and status tracking
- **Approval Rules**: Configurable approval workflows per expense (sequence, percentage, specific approver)
- **Approval Logs**: Audit trail of all approval actions with timestamps and comments

**In-Memory Fallback**
- `MemStorage` implementation for development/testing without database dependency
- Implements same `IStorage` interface as Drizzle-based storage

### External Dependencies

**Third-Party APIs**
- **ExchangeRate API** (`api.exchangerate-api.com`) for real-time currency conversion
- **REST Countries API** (`restcountries.com`) for country-to-currency mapping and metadata

**Currency Management**
- Company-level base currency configuration
- Dynamic conversion endpoint (`/api/convert`) for multi-currency expense display
- Conversion rate tracking and display in approval workflows

**Replit Integration**
- Vite plugins for Replit-specific features:
  - `@replit/vite-plugin-runtime-error-modal` for enhanced error display
  - `@replit/vite-plugin-cartographer` for code navigation
  - `@replit/vite-plugin-dev-banner` for development environment indicators
- Development/production environment detection via `NODE_ENV` and `REPL_ID`

**Build & Development Tools**
- **TypeScript** for type safety across the entire codebase
- **ESBuild** for fast server-side bundling in production
- **tsx** for TypeScript execution in development
- **Drizzle Kit** for database schema management and migrations
- Shared types between client and server via `@shared` path alias

**Key API Endpoints**
- Authentication: `/api/auth/signup`, `/api/auth/login`
- Expenses: `/api/expenses/me`, `/api/expenses/company`, `/api/expenses/:id/submit`, `/api/expenses/:id/approve`, `/api/expenses/:id/reject`
- Approvals: `/api/approvals/pending`, `/api/approvals/:id`, `/api/approvals/:id/escalate`, `/api/approvals/:id/undo`
- Utilities: `/api/convert`, `/api/countries`
- Exports: `/api/export/excel`, `/api/export/pdf/:id`