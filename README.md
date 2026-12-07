This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

### Turnstile

The contact form and the admin code request require Turnstile. Set these variables
for the [Vercel environment](https://vercel.com/docs/environment-variables) you are deploying:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | `0x4AAAAAAGhGYFTA-kNa0E26` |
| `TURNSTILE_SECRET_KEY` | The matching widget secret from Cloudflare, stored as a Vercel Secret |
| `TURNSTILE_HOSTNAMES` | `website-resume-git-codex-resume-c-0e025d-keanu-tibules-projects.vercel.app` for Preview or `keanudane.vercel.app` for Production |

Use bare hostnames listed on the widget in Cloudflare. Use the stable branch
preview for testing. After setting the variables, deploy the rebuild to Preview
and test both forms. Once that deployment can save contact messages with the
server-side Supabase service role, apply
`20261205131758_protect_contact_messages.sql` to the CMS database to remove
direct public inserts. If the initial schema was applied manually, apply only
the new migration after verifying the existing schema.

### Security release prerequisites

- `ADMIN_SESSION_SECRET` must be a dedicated, random secret of at least 32 characters.
  The OTP hardening changes the session signature, so existing admins sign in again once.
- Apply `20261207222008_harden_portfolio_requests.sql` before deploying the version
  that uses it. It adds service-role-only access to OTP and request rate limits;
  the app fails closed without it. Confirm the target database first: Preview
  and Production can share a project. Do not rerun the initial schema migration.
- Run `bun run test:security` with Node 24. Follow the
  [portfolio release skill](.agents/skills/portfolio-release-check/SKILL.md) for the live checks.

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
