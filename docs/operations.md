# Vesper operations

## Before deploying

Explorer works without secrets. Use Node 24 and npm ci. Copy .env.example to .env.local for development only. Configure separate credentials for staging and production in the provider's secret store. Keep test fixtures out of deployment commands.

1. Register a GitHub OAuth app with the callback at the exact public origin followed by /api/auth/callback. Set NEXT_PUBLIC_SITE_URL to the HTTPS origin without a trailing slash before building. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET and generate an independent AUTH_SECRET using at least 32 random bytes. The optional GITHUB_TOKEN is for public data only. Never grant it private repository access.
2. Configure the Upstash Redis REST URL and REST token from the same isolated database. Protect the store as a credential vault. Use access controls, TLS and encryption at rest. Set REQUIRE_REDIS=1 for shared production quotas. Without a store, Explorer uses process-local memory. A configured store outage fails closed on metered routes. Production sign-in stays disabled without a valid setup.
3. Existing signed cookie sessions are incompatible with the new opaque IDs. Expect one new sign-in. The browser cookie has an absolute seven-day lifetime. The server checks revocation and a 24-hour inactivity window. Session device labels come from the user agent and can be inaccurate. Revoking a device ends its Vesper session. Disconnecting revokes the GitHub grant.
4. Check the edge proxy configuration. On Vercel the client key uses x-vercel-forwarded-for. On other providers configure TRUSTED_IP_HEADER only when the ingress overwrites the header and clients cannot reach the origin directly. If the header is unavailable all traffic shares a conservative quota. Verify the chosen configuration in staging.
5. Enable managed WAF and DDoS controls on the public hostname. Block direct origin access and restrict preview deployments. Apply edge quotas to the paths in lib/policy.ts, including dynamic page paths. Start managed bot rules in logging mode and review false positives before blocking. Keep public SVG previews available to legitimate GitHub and social crawlers. Configure platform spending limits and a named responder for usage alerts.
6. Isolate outbound probes at the network layer. Permit public TCP ports 80 and 443 and approved DNS resolution only. Deny private, loopback, link-local, special-use, internal service and cloud metadata destinations for both address families. When the hosting plan cannot enforce these controls, run probes in an isolated worker or set DISABLE_PROBE=1 until isolation is available.
7. For adaptive browser verification, register the production host with Cloudflare Turnstile and supply both NEXT_PUBLIC_TURNSTILE_SITE_KEY at build time and TURNSTILE_SECRET_KEY at runtime. After the soft threshold the user can complete verification for ten minutes and return to the dashboard. Verification never removes the hard quota. An incomplete key pair disables challenges.
8. The CSP is enforced by default. A staging rollout can set CSP_REPORT_ONLY=1 to inspect reports before switching to enforcement. Check the theme boot script, streamed pages, authentication, Turnstile, downloads and OG previews. Never leave report-only mode enabled as a substitute for enforcement.
9. Set CHECK_GITHUB_STATUS=1 to read the official GitHub status summary. The local status API distinguishes configured services from external health. Add synthetic checks at the hosting provider for the homepage, /api/status and login. Avoid sending private target data to monitors.
10. Application events use category and UTC time only. SECURITY_WEBHOOK accepts an HTTPS endpoint for JSON events. Delivery is best effort and throttled per running process. For durable alerts route platform logs and metrics to your monitoring provider. Suppress URL query strings, request bodies, OAuth codes, cookies, tokens and user content in provider logs. Alert on sustained 429, 5xx, failed login and blocked-target spikes. Set an appropriate retention period.
11. Enable GitHub secret scanning, push protection, Dependabot alerts, and branch checks. Verify CodeQL and dependency review availability on your repository plan. If default CodeQL setup is active, reconcile it with the advanced workflow before requiring both. The local secret check is a small pattern check only.

## Release checks

Run npm test, node tests/check-secrets.mjs and npm run build. The browser fixture in .github/workflows/ci.yml runs against a separate local production server. It supplies test-only repository data and simulated Speed Duel responses. Set WG_SNAP=1 to capture local screenshots in .data. Use a real staging account to verify OAuth, device revocation and disconnect. Check a shared quota from two staging instances, credential rotation, bot verification, failure alerts and a provider rollback.

## Incident controls

Set DISABLE_PROBE, DISABLE_GITHUB or DISABLE_AUTH to 1 to pause that integration. LOCKDOWN=1 pauses all three while local reports remain available. Apply changes to every instance by restarting or redeploying. These flags suspend access. They do not delete sessions or revoke provider credentials.

If a credential is exposed, revoke the affected provider grant, replace credentials and rotate AUTH_SECRET to invalidate old session lookups. Expire old server sessions in the affected environment. Preserve sanitized evidence. Restore a reviewed build with newly issued secrets and verify the privacy, status and sign-in flows before removing restrictions. Avoid restoring the earlier signed-cookie implementation with old secrets.

## Data boundaries

Private mode pauses new local investigation history and snapshots. Clear history removes both on that browser. It does not delete pinned repositories, browser navigation history or captured downloads. Raw diff and log handoffs use session storage and are removed when the receiving view reads them. Probe URLs reach the server and the target host. Never submit credentials or signed URLs. Redaction recognizes specific patterns only. Inspect exports before sharing.
