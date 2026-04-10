# Contributing to AI App Idea Generator

Thanks for your interest in contributing! This guide will help you get started.

## Development Setup

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)
- An [OpenAI API key](https://platform.openai.com/api-keys)

### Getting Started

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/ai-app-idea-generator.git
cd ai-app-idea-generator

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your Supabase credentials

# Link Supabase project
npx supabase link --project-ref YOUR_PROJECT_REF

# Push database schema
npx supabase db push

# Deploy edge functions
npx supabase functions deploy

# Set the OpenAI secret
npx supabase secrets set OPENAI_API_KEY=sk-your-openai-key

# Start dev server
npm run dev
```

## Project Structure

```
src/
  components/      React components (landing, auth, UI primitives)
  contexts/        React contexts (user session)
  hooks/           Custom React hooks
  integrations/    Supabase client + generated types
  pages/           Top-level routes
  lib/             Utilities
supabase/
  functions/       17 Deno edge functions for AI generation
AGENTS.md          Agent architecture definitions
CLAUDE.md          AI-tool-friendly project guide
```

See `CLAUDE.md` and `AGENTS.md` for detailed architecture documentation.

## Making Changes

### Before You Start

1. Check existing [issues](https://github.com/Enterprise-DNA-OS/ai-app-idea-generator/issues) for the feature/bug
2. Open an issue to discuss significant changes before implementing
3. Read `CLAUDE.md` for coding conventions and patterns

### Coding Standards

- **TypeScript strict mode** -- no `any` types where avoidable
- **Tailwind CSS only** -- no inline styles, no CSS modules
- **Lucide React** -- the only icon library
- **`@/` imports** -- always use the path alias, never relative `../../../`
- **Mobile-first** -- base styles are for mobile, add `sm:`, `md:`, `lg:` for larger screens

### Key Patterns to Follow

**Supabase client** -- import the singleton from `@/integrations/supabase/client`:

```typescript
import { supabase } from "@/integrations/supabase/client";
```

**Edge function invocation** -- always use `supabase.functions.invoke`:

```typescript
const { data, error } = await supabase.functions.invoke("generate-idea", {
  body: { industry, businessFunction, dailyTasks },
});
```

**Protected routes** -- wrap in `<ProtectedRoute>` in `App.tsx`. The component redirects to `/auth` if no user.

**UI components** -- use the shadcn/ui primitives in `src/components/ui/`. If a primitive doesn't exist, add one using the shadcn CLI.

**Forms** -- use React Hook Form + Zod for validation.

### Adding a New AI Generation Function

1. Create a new folder under `supabase/functions/generate-<your-feature>/`
2. Add `index.ts` following the pattern of existing functions (e.g. `generate-idea/index.ts`)
3. Add a `verify_jwt = false` entry in `supabase/config.toml` if the function should be callable without auth
4. Deploy with `npx supabase functions deploy generate-<your-feature>`
5. Invoke from the frontend via `supabase.functions.invoke("generate-<your-feature>", { body: {...} })`

### Verification

Before submitting a PR, run:

```bash
# Type check
npx tsc --noEmit

# Build
npm run build
```

Both must pass with zero errors.

## Pull Request Process

1. **Fork** the repo and create a feature branch
2. **Make your changes** following the coding standards above
3. **Verify** with `npx tsc --noEmit && npm run build`
4. **Write a clear PR description** explaining what and why
5. **Submit** -- maintainers will review within a few days

### PR Title Convention

- `Add: export generated specs as markdown`
- `Fix: questionnaire page crash on empty answer`
- `Improve: loading states on generate buttons`

### What Makes a Good PR

- Focused on one thing (don't mix features with refactors)
- Includes context on why, not just what
- Doesn't break existing features
- Follows the existing code patterns
- Works on mobile

## Reporting Bugs

Open an issue with:

1. What you expected to happen
2. What actually happened
3. Steps to reproduce
4. Browser/device info
5. Screenshots if applicable

## Feature Requests

Open an issue describing:

1. The problem you're trying to solve
2. Your proposed solution
3. Alternatives you've considered

## AI-Assisted Development

AI-assisted development is welcome and encouraged. Many contributors use tools like:

- **Claude Code** -- the project includes agent definitions in `AGENTS.md` for specialized development
- **Cursor** / **Copilot** -- great for working within established patterns
- Any other AI coding tool

When submitting AI-assisted PRs, please review the generated code for correctness and ensure it follows the project's conventions.

## Code of Conduct

Be respectful. We're all here to build something great. Harassment, discrimination, and toxic behavior will not be tolerated.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
