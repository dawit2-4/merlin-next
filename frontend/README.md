# AdadiNEXT Frontend

Next-generation learning platform frontend built with [Next.js](https://nextjs.org) (App Router), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), and [TypeScript](https://www.typescriptlang.org).

---

## 🏗️ Architecture & Project Structure

The project follows a modular, feature-driven architecture adhering to Next.js App Router conventions, separation of concerns, and industry best practices.

```text
frontend/
├── public/                    # Static assets
│   ├── images/                # Brand, card, and hero illustrations
│   ├── icons/                 # Public icon assets
│   └── fonts/                 # Public font files
│
├── src/
│   ├── app/                   # Next.js App Router (pages, layouts, routes)
│   │   ├── (auth)/            # Route group: Authentication (/login, /register, /verify-email)
│   │   ├── (dashboard)/       # Route group: Learner, Educator & Parent dashboards
│   │   ├── admin/             # Administrator console & authentication
│   │   ├── onboarding/        # Multi-step guided registration flows
│   │   ├── layout.tsx         # Root layout with font and AuthProvider injection
│   │   ├── page.tsx           # Landing page root
│   │   ├── globals.css        # Tailwind CSS imports & custom styling
│   │   └── ...
│   │
│   ├── components/            # Reusable UI components
│   │   ├── ui/                # Generic UI primitives (steppers, modal wrappers)
│   │   ├── layout/            # Global navigation, navbar, footer
│   │   ├── forms/             # Form elements and document upload widgets
│   │   ├── shared/            # Brand components (e.g., Logo)
│   │   └── ...
│   │
│   ├── features/              # Feature modules (domain-driven encapsulation)
│   │   ├── auth/              # Authentication screens, modals, hooks & types
│   │   ├── dashboard/         # Role-specific dashboard views (Student, Educator, Parent)
│   │   ├── onboarding/        # Profile selection and setup screens
│   │   ├── admin/             # Admin management screens, modals & RBAC views
│   │   └── landing/           # Marketing sections and landing components
│   │
│   ├── config/                # Environment and site-wide configuration
│   ├── constants/             # Application constants (storage keys, routes, roles)
│   ├── hooks/                 # Global reusable React hooks
│   ├── lib/                   # API clients and third-party library configurations
│   ├── services/              # Centralized API service layer
│   ├── store/                 # Global state management (AuthContext & state providers)
│   ├── types/                 # TypeScript interfaces and domain type definitions
│   └── utils/                 # Utility helpers (cn, formatters, validation)
│
├── .env.example               # Example environment variable template
├── .env.local                 # Local environment overrides
├── next.config.mjs            # Next.js configuration
├── tailwind.config.ts         # Tailwind CSS configuration
├── tsconfig.json              # TypeScript configuration
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.17.0+
- **Backend API**: Running on `http://localhost:8080/api/v1` (or configured via `NEXT_PUBLIC_API_URL`)

### Installation & Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local

# 3. Start development server
npm run dev

# 4. Run type check
npx tsc --noEmit

# 5. Run linter
npm run lint

# 6. Build for production
npm run build
```

---

## 🔒 Key Design Conventions

1. **Route Groups `(auth)` & `(dashboard)`**: Used in `src/app` to organize routes logically without modifying public URL paths.
2. **Feature Encapsulation**: Domain-specific logic, components, types, and services reside in `src/features/<feature>`.
3. **Storage & Route Constants**: Key identifiers and routes are centralized in `src/constants/` to prevent magic strings and typos.
4. **Backward-Compatible Interfaces**: Barrel re-exports ensure existing import paths continue to work without breaking consumer components.
