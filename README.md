# Mo Deula (ମୋ ଦେଉଳ)

Multilingual devotional platform. See `CLAUDE.md`, `docs/01-architecture-and-diagrams.md` and `docs/02-roadmap-and-phases.md`.

## Run the mobile app (Phase 1, mock data)

```bash
pnpm install
pnpm dev:mobile      # then scan the QR code with Expo Go, or press i / a
pnpm typecheck
```

## Layout

- `apps/mobile` — Expo + React Native app (Expo Router, routes in `src/app`)
- `packages/shared-types` — Zod schemas shared by mobile, web and the future Fastify API
- `packages/ui-tokens` — `tokens.json` plus Lucky Colour theme resolution
