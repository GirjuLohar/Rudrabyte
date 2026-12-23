# Rudrabyte — MilesWeb Node.js deployment prep

## Important
This project is a TanStack Start SSR/server-functions app, not a static HTML site. This patch switches Nitro's build target to `node-server` and adds a production start script. It has NOT yet been built or smoke-tested on MilesWeb.

## Suggested MilesWeb Node.js app settings
- Start mode: Automatic / Production
- Node version: use Node 22 LTS if available (the project needs modern Node; do not use old versions)
- Startup command: `npm start`
- Working directory: the folder containing this `package.json`
- Proxy: ON, HTTP enabled
- Path: blank for the whole domain, if the domain is assigned to this app
- Port: use the port MilesWeb assigns/configures for the app; if the panel requires 3000, ensure the server listens on the platform-provided port or follow MilesWeb's Node app instructions.

## Build / install
1. Upload the project source (excluding `node_modules`) into the working directory.
2. Install dependencies using `npm install` (or the provider's supported install flow).
3. Run `npm run build:milesweb`.
4. Configure environment variables in MilesWeb's Node.js app panel.
5. Start/restart the app using `npm start`.

## Environment and services
Use `.env.example` as a checklist, but set actual values in MilesWeb's environment-variable panel. The app currently depends on Lovable Cloud / Supabase Postgres, auth, and storage. Keep the existing Supabase project available and configure its URL and keys, including the server-only service role key, or plan a separate database/auth/storage migration. Never expose `SUPABASE_SERVICE_ROLE_KEY` in client-side `VITE_` variables.

## Remaining migration work
- Confirm Supabase project remains accessible and all required environment variables are available on MilesWeb.
- Check Lovable-hosted media URLs and asset references; rehost/update them if they rely on platform-only paths.
- Configure auth redirect URLs and domain allowlists for `rudrabyte.in`.
- Test home page, internal routes, admin sign-in, CMS, lead form, uploads, sitemap/robots, and error logs.
- DNS must resolve to MilesWeb separately; Node deployment does not fix NXDOMAIN.
