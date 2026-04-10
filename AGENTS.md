# Agent Coordination Protocol

This file defines the specialist agent architecture for AI App Idea Generator. Each agent owns a specific domain of the codebase. When using AI tools like Claude Code, invoke the right agent for the task at hand.

## Agent Roster

| Agent | Domain | Key Files |
|---|---|---|
| `database-schema` | Supabase schema, RLS, migrations | `supabase/config.toml`, future `supabase/migrations/` |
| `auth-ui` | Auth pages, session context, protected routes | `src/pages/Auth.tsx`, `src/pages/Register.tsx`, `src/components/auth/`, `src/contexts/UserContext.tsx`, `src/components/ProtectedRoute.tsx` |
| `ai-generation` | Supabase Edge Functions, OpenAI prompts, generation endpoints | `supabase/functions/generate-*/`, `supabase/functions/_shared/` |
| `api-client` | Supabase client, generated types, invocation helpers | `src/integrations/supabase/`, `src/lib/` |
| `frontend-pages` | Top-level routes and page logic | `src/pages/` |
| `landing-ui` | Landing page sections and marketing components | `src/components/home/`, `src/components/Hero.tsx`, `src/components/Navbar.tsx`, `src/components/Footer.tsx` |
| `ui-primitives` | shadcn/ui components and design system | `src/components/ui/`, `tailwind.config.ts`, `src/index.css` |
| `project-domain` | Project CRUD, questionnaire, generated docs | `src/pages/Projects.tsx`, `src/pages/ProjectDetails.tsx`, `src/pages/Questionnaire.tsx`, `src/pages/GenerateDocuments.tsx` |

## Ownership Boundaries

Each agent **owns** a set of files (exclusive write) and **reads** other files for context. When crossing boundaries, coordinate through the shared contract points below.

### Owned vs Read-Only

| Agent | Owns | Read-Only |
|---|---|---|
| `database-schema` | `supabase/config.toml`, `supabase/migrations/`, `src/integrations/supabase/types.ts` | Everything else |
| `auth-ui` | `src/pages/Auth.tsx`, `src/pages/Register.tsx`, `src/components/auth/`, `src/contexts/UserContext.tsx`, `src/components/ProtectedRoute.tsx` | `src/integrations/supabase/client.ts` |
| `ai-generation` | `supabase/functions/` | `src/integrations/supabase/` |
| `api-client` | `src/integrations/supabase/client.ts`, `src/lib/` | `supabase/functions/` |
| `frontend-pages` | `src/pages/*.tsx` (except auth) | `src/components/`, `src/hooks/`, `src/integrations/` |
| `landing-ui` | `src/components/home/`, `src/components/Hero.tsx`, `src/components/Navbar.tsx`, `src/components/Footer.tsx` | `src/components/ui/` |
| `ui-primitives` | `src/components/ui/`, `tailwind.config.ts`, `src/index.css`, `components.json` | Nothing writable, cross-cutting concern |
| `project-domain` | Project/questionnaire pages and related hooks | `src/components/`, `supabase/functions/` |

### Shared Contract Points

Changes to these files require coordination across multiple agents:

- **`src/integrations/supabase/types.ts`** -- generated types, regenerated from the database schema. Database agent owns, all other agents read.
- **`src/integrations/supabase/client.ts`** -- the singleton Supabase client. Auth, API, and project-domain agents read this.
- **`package.json`** -- dependencies shared across everything.
- **`src/App.tsx`** -- routing and top-level providers. Any new page must be registered here.

## Feature Implementation Checklist

When adding a new feature, work through these domains in order:

1. **`database-schema`** -- If the feature needs a new table or column, add a migration first and regenerate types.
2. **`ai-generation`** -- If the feature calls the LLM, write the edge function and deploy it.
3. **`api-client`** -- Add any frontend helper functions for the new endpoint.
4. **`frontend-pages`** / **`project-domain`** -- Add the page and wire up the data flow.
5. **`landing-ui`** / **`ui-primitives`** -- Update shared components if the feature needs new UI primitives or landing-page sections.
6. **`auth-ui`** -- Only touch auth if the feature changes authentication behavior.

## Coordination Patterns

### Adding a New Generation Endpoint

1. `ai-generation` creates `supabase/functions/generate-<feature>/index.ts`
2. `ai-generation` adds the function to `supabase/config.toml` with `verify_jwt = false` if appropriate
3. `ai-generation` deploys with `npx supabase functions deploy generate-<feature>`
4. `frontend-pages` or `project-domain` calls `supabase.functions.invoke("generate-<feature>", { body })` from the UI

### Modifying the Landing Page

1. `landing-ui` updates the section component in `src/components/home/`
2. `landing-ui` updates `src/pages/Index.tsx` if a new section is added or removed
3. Images/videos live in `public/images/` and `public/videos/` -- keep generic filenames (no personal names)

### Adding a New Protected Page

1. `frontend-pages` creates the page file under `src/pages/`
2. `frontend-pages` adds a route inside the `<ProtectedRoute>` block in `src/App.tsx`
3. If the page needs new UI primitives, coordinate with `ui-primitives`

## Communication Pattern

Agents don't talk directly. They communicate through:

- **Database schema** -- the shared contract in `src/integrations/supabase/types.ts`
- **Routes** -- the shared contract in `src/App.tsx`
- **Component APIs** -- TypeScript types at component boundaries
- **This file** -- when changing ownership or adding new agents

## New Agent Definition Process

If you need a new agent domain, open an issue describing:

1. What files would the agent own?
2. What files would it read?
3. What contract points does it touch?
4. How does it coordinate with existing agents?
