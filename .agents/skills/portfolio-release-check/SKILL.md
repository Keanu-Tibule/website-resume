---
name: portfolio-release-check
description: Verify this portfolio before pushing to Vercel Preview or releasing to production, covering dependencies, the three public themes, Supabase access, contact delivery, and admin OTP.
---

# Portfolio Release Check

1. Confirm the branch, exact commit, and intended environment. A preview check does not authorize merging, promoting, creating a deployment share link, or changing a shared database.
2. With Node 24, run `bun run lint`, `bun run typecheck`, `bun run test:security`, and `bun run build`. Audit resolved `bun.lock` versions against current advisories. Distinguish affected runtime packages from build tooling and report residual findings.
3. Before deploying code that requires a migration, identify the live database used by the target. Check migration history, access grants, and Vercel variable scopes without reading values. Flag a database shared by Preview and Production before applying any migration. Do not replay the initial schema on an existing database.
4. On the exact Preview commit, check desktop and phone in Minimalist, Brutalism, and Glassmorphism. Switch modes from below the fold, test reduced motion, open and return from a themed case study, and switch between differently sized glass project previews. Verify the real resume and uploaded media.
5. Verify signed-out visitors see published content but cannot read or write inbox data, drafts, or private OTP state. Confirm admin writes require a valid session and all public files are intentional. With approval for real writes and email, submit one marked contact message and confirm inbox and notification, then test one owner OTP sign-in. Otherwise leave these checks for the owner.
6. Report pass, fail, and not verified separately. Stop before production for unresolved runtime advisories, permission regressions, auth or form issues, or missing migrations. Report the verified Preview URL and commit without implying production was deployed.
