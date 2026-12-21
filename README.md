# BaganNet Website

Bilingual (English / Myanmar) starter website for BaganNet.

## Stack
- Astro 5 + TypeScript
- Cloudflare Workers with Workers Assets
- GitHub Actions build verification
- Static-first architecture; database and admin features are deferred until requirements are confirmed.

## Local development
```bash
npm install
npm run dev
npm run build
```

## Cloudflare Workers deployment
1. Open the Cloudflare dashboard and choose **Workers & Pages → Create application → Import an existing Git repository**.
2. Connect the GitHub account and grant Cloudflare's GitHub App access to `baganetkl/Baganet-Project`.
3. Select the `main` branch and repository root (`/`).
4. Use build command `npm run build` and deploy command `npx wrangler deploy`.
5. The Worker name must be `bagannet-website`, matching `wrangler.jsonc`.

After the first deployment, Cloudflare Workers Builds can build and deploy later commits pushed to `main`.

## Before public launch
- Verify all business contact details and office address.
- Replace or supplement the abstract hero illustration with company-owned or properly licensed photographs.
- Review all service, immigration, visa and legal copy.
- Add a privacy notice and secure intake only after the required data-handling process is approved.
- Confirm all social links and service availability.

This repository is an initial scaffold, not a production-ready legal, immigration or booking platform.
