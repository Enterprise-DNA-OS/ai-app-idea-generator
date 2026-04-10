# CLAUDE.md -- Project Guide for AI Tools

This file is the source of truth for AI coding tools (Claude Code, Cursor, GitHub Copilot) working on AI App Idea Generator. It captures project conventions, architecture decisions, and common patterns so AI tools can produce code that fits.

## Project Overview

**AI App Idea Generator** is a React + Supabase web app that turns rough app ideas into build-ready product specifications. Users describe an idea, answer a guided questionnaire, and receive a full set of generated documents (outline, requirements, tech stack, file structure, implementation plan, tasks). Generation is powered by OpenAI via Supabase Edge Functions.

### Tech Stack

- **Frontend**: Vite + React 18 + TypeScript
- **Styling**: Tailwind CSS 3 + shadcn/ui (Radix primitives)
- **State**: Zustand + TanStack Query
- **Routing**: React Router DOM v6
- **Forms**: React Hook Form + Zod
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions)
- **AI**: OpenAI API via Supabase Edge Functions (Deno runtime)
- **Deployment**: Netlify (frontend) + Supabase (backend)

## Agent Team Quick Reference

See [AGENTS.md](AGENTS.md) for the full agent specification. TL;DR:

| Task type | Agent |
|---|---|
| Database schema changes | `database-schema` |
| New login/signup flow | `auth-ui` |
| New AI generation endpoint | `ai-generation` |
| Supabase client helpers | `api-client` |
| New page / route | `frontend-pages` |
| Landing page section | `landing-ui` |
| shadcn/ui primitives | `ui-primitives` |
| Project/questionnaire logic | `project-domain` |

## When Tasks Span Multiple Agents

Order of operations: **Database → Edge Function → API client → Page → Landing UI**.

Example: adding a new "Generate cost estimate" feature.

1. `database-schema` adds a `cost_estimates` table (optional, if persistence is needed)
2. `ai-generation` creates `supabase/functions/generate-cost-estimate/index.ts`
3. `api-client` adds a typed helper (optional)
4. `project-domain` adds a button on the project details page that calls `supabase.functions.invoke("generate-cost-estimate", ...)`

## Shared Conventions

### Import Aliases

Always use `@/` which maps to `src/`:

```typescript
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/UserContext";
```

Never use relative `../../../` imports.

### Supabase Client Usage

There is exactly **one** Supabase client for the frontend, exported from `@/integrations/supabase/client`:

```typescript
import { supabase } from "@/integrations/supabase/client";

// Read
const { data, error } = await supabase.from("user_projects").select("*").eq("user_id", userId);

// Invoke edge function
const { data, error } = await supabase.functions.invoke("generate-title", { body: { description } });

// Auth
const { data: { user } } = await supabase.auth.getUser();
```

The client uses the anon key. Row Level Security in Postgres enforces per-user data isolation.

### Auth Pattern

Every protected page gets the user from `UserContext`:

```typescript
import { useUser } from "@/contexts/UserContext";

function MyPage() {
  const { user, loading } = useUser();
  if (loading) return <Loader />;
  if (!user) return null; // ProtectedRoute handles the redirect
  // ...
}
```

Pages wrapped in `<ProtectedRoute>` (see `src/App.tsx`) automatically redirect to `/auth` if there's no user.

### Edge Function Pattern

Edge functions live in `supabase/functions/<name>/index.ts` and follow this template:

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { OPENAI_CONFIG } from "../_shared/openai-config.ts";

const openAIApiKey = Deno.env.get("OPENAI_API_KEY");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: OPENAI_CONFIG.corsHeaders });
  }

  try {
    const { /* body params */ } = await req.json();

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "..." },
          { role: "user", content: "..." },
        ],
      }),
    });

    const data = await response.json();
    const result = data.choices[0].message.content;

    return new Response(JSON.stringify({ result }), {
      headers: { ...OPENAI_CONFIG.corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error(`Error in ${req.url}:`, error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...OPENAI_CONFIG.corsHeaders, "Content-Type": "application/json" },
    });
  }
});
```

- `OPENAI_API_KEY` is stored as a Supabase secret, never in `.env`
- Use `gpt-4o-mini` for most tasks (fast, cheap, good quality)
- Register new functions in `supabase/config.toml` with `verify_jwt = false` if they should be callable without a logged-in user

### TypeScript Rules

- Use `strict` mode (enabled in `tsconfig.json`)
- Avoid `any` -- use `unknown` and narrow when you don't know the type
- Type component props explicitly
- Use the auto-generated types from `@/integrations/supabase/types` when reading from Supabase:
  ```typescript
  import { Database } from "@/integrations/supabase/types";
  type UserProject = Database["public"]["Tables"]["user_projects"]["Row"];
  ```

### File Naming

- React components: `PascalCase.tsx` (e.g. `ProjectCard.tsx`)
- Hooks: `useCamelCase.ts` (e.g. `useProjects.ts`)
- Page components: `PascalCase.tsx` under `src/pages/`
- Utility modules: `kebab-case.ts` or `camelCase.ts` under `src/lib/`
- Edge functions: `kebab-case/index.ts` under `supabase/functions/`

### Styling Conventions

- **Tailwind classes only**. No inline styles. No CSS-in-JS. No CSS modules.
- **Responsive**: mobile-first. Base classes are for mobile, add `sm:`, `md:`, `lg:` for larger screens.
- **Dark mode**: the app is ready for dark mode via `next-themes`. Use Tailwind's `dark:` prefix when relevant.
- **Icons**: Lucide React only. Import individual icons: `import { Loader2 } from "lucide-react";`
- **Brand gradient**: `bg-gradient-to-r from-[#6654f5] via-[#b84d8f] to-[#f2b347]` -- the Enterprise DNA signature. Use for CTAs and headline accents.

### Form Pattern

```typescript
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  title: z.string().min(1, "Required"),
  description: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

function MyForm() {
  const form = useForm<FormData>({ resolver: zodResolver(schema) });
  const onSubmit = (data: FormData) => { /* ... */ };
  return <form onSubmit={form.handleSubmit(onSubmit)}>...</form>;
}
```

## Environment Variables

Two separate environments:

### Frontend (`.env` / `.env.local`)

Only `VITE_`-prefixed variables are exposed to the browser:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Never put API keys that should be secret (OpenAI, service role) in `.env`. They'd leak to the client.

### Supabase Secrets (edge functions)

Set via `npx supabase secrets set KEY=value`:

```bash
npx supabase secrets set OPENAI_API_KEY=sk-...
```

These are only accessible inside edge functions via `Deno.env.get("KEY")`.

## Project Structure Quick Reference

```
ai-app-idea-generator/
├── AGENTS.md               # Agent specification
├── CLAUDE.md               # This file
├── CONTRIBUTING.md         # Contributor guide
├── SECURITY.md             # Security policy
├── LICENSE                 # MIT
├── README.md               # Public project README
├── index.html              # Vite entry point
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── netlify.toml
├── .env.example
├── public/
│   ├── images/             # Landing page imagery (generic filenames only)
│   ├── videos/             # Landing page videos (generic filenames only)
│   └── logo.svg            # Project logo
├── src/
│   ├── App.tsx             # Routes + providers
│   ├── main.tsx            # Entry
│   ├── index.css           # Global Tailwind styles
│   ├── components/
│   │   ├── auth/           # Auth form + modal
│   │   ├── home/           # Landing page sections
│   │   ├── ui/             # shadcn/ui primitives
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── Hero.tsx
│   │   ├── SiteLogo.tsx
│   │   └── ProtectedRoute.tsx
│   ├── contexts/
│   │   └── UserContext.tsx
│   ├── hooks/              # Custom React hooks
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts   # Singleton Supabase client
│   │       └── types.ts    # Generated DB types
│   ├── lib/                # Helper modules
│   ├── pages/              # Route components
│   ├── store/              # Zustand stores (if any)
│   ├── types/              # Shared TypeScript types
│   └── utils/              # Utility functions
└── supabase/
    ├── config.toml         # Function config
    └── functions/
        ├── _shared/        # CORS helpers, OpenAI config
        └── generate-*/     # 17 AI generation functions
```

## Common Tasks

### Running the App

```bash
npm install
cp .env.example .env         # Fill in Supabase credentials
npm run dev                  # Dev server at http://localhost:8080
npm run build                # Production build
npx tsc --noEmit             # Type check
```

### Adding a shadcn/ui Component

```bash
npx shadcn-ui@latest add <component-name>
```

Components land under `src/components/ui/` and are immediately importable via `@/components/ui/<component>`.

### Deploying Edge Functions

```bash
# Deploy all
npx supabase functions deploy

# Deploy one
npx supabase functions deploy generate-title
```

### Regenerating Supabase Types

```bash
npx supabase gen types typescript --project-id your-project-id > src/integrations/supabase/types.ts
```

## Things Not To Do

- Do not put the OpenAI API key in `.env` (it would leak to the browser). Put it in Supabase secrets.
- Do not call OpenAI directly from the frontend. Always go through an edge function.
- Do not add relative `../../../` imports. Use `@/` aliases.
- Do not use `any` without a comment explaining why.
- Do not add inline styles. Use Tailwind classes.
- Do not introduce new UI libraries (Ant Design, Chakra, MUI, etc.). Stick with shadcn/ui + Radix.
- Do not commit `.env`, generated `dist/`, or `.claude/` folders. The `.gitignore` should already block these.
- Do not add personal names to asset filenames. Use generic descriptive names.

## Branding

This project is an open-source release by **Enterprise DNA**. Keep the branding in:

- README header and footer
- `SiteLogo.tsx` ("App Idea Engine / By Enterprise DNA")
- The signature gradient `#6654f5 → #b84d8f → #f2b347`
- `package.json` author field
- `LICENSE` copyright line
- `SECURITY.md` contact address

The app is MIT-licensed. Forks and derivatives are welcome and don't need to keep the branding.
