# AdadiNext – Agent Instructions

## Project Architecture
- Backend: Go with Gin framework and GORM.
- Frontend: Next.js with React and TypeScript.
- Database: PostgreSQL.
- Backend and frontend are maintained in separate directories.

## Development Rules
1. Preserve existing functionality unless explicitly instructed otherwise.
2. Follow existing architectural patterns and naming conventions.
3. Reuse existing API services, components, hooks, and utilities.
4. Do not introduce unnecessary dependencies.
5. Do not refactor unrelated modules.
6. Do not modify the existing design system, colors, or global styles unless requested.
7. Keep API response structures consistent with existing backend conventions.
8. Ensure frontend and backend changes remain compatible.

## Repository Exploration
1. Start by identifying the files directly related to the requested task.
2. Trace only the necessary dependencies.
3. Avoid repeatedly reading unrelated files.
4. Do not perform full repository analysis for localized changes.
5. Never recursively inspect node_modules or .next.
6. Exclude generated build artifacts and dependency directories
  from repository exploration.
7. Prefer source files when searching for implementation details.

## Testing
1. Run the smallest relevant test first.
2. Run backend tests only when backend code changes.
3. Run frontend checks only when frontend code changes.
4. Run full builds and test suites when explicitly requested or when the change warrants them.
5. Report which checks were actually executed.

## Implementation
1. Make focused, minimal changes.
2. Avoid changing existing behavior outside the requested scope.
3. Summarize modified files and explain important implementation decisions.
4. Report unresolved issues instead of silently ignoring them.