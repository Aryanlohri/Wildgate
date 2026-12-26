# Vesper upgrade checklist

Each row follows the original numbering. The notes distinguish implemented behavior from provider setup and deliberately scoped effects. See [operations](operations.md) for activation and recovery. No live deployment is implied.

## Experience

| # | Implementation | Location |
|---|---|---|
| 01 | Shared moon and repository title transitions on supported links, with normal navigation as fallback | Experience |
| 02 | Skippable session intro with assembling stippled moon and orbital sweep | LandingReveal |
| 03 | Smooth desktop wheel scrolling on the landing page, native touch and reduced motion | Experience |
| 04 | Subtle theme-aware moving light and particles | experience.css |
| 05 | Scroll-responsive light and orbital tilt in the hero, wing markers and a closing setting moon | Moon, LandingView |
| 06 | Masked headline and delayed italic line | experience.css |
| 07 | Contextual cursor labels over interactive objects | Experience |
| 08 | Highlighted edges and theme-specific surface depth | experience.css |
| 09 | Eleven original line icons | Instruments |
| 10 | Open dashboard sections, repository ledger and map entry | DashboardView |
| 11 | Magnetic primary controls and press feedback | Experience |
| 12 | Route loading skeletons with descriptive labels, no simulated progress stages | LoadingReport |
| 13 | Animated totals, heat cells, mirrored bars and grades | Count, ActivityStrip |
| 14 | Keyboard search with pins, history, highlighted matches and desktop preview | CommandPalette |
| 15 | Stacked action notifications, opt-in tick and undo for removed pins | Experience, feedback |
| 16 | Draggable orbital instrument map with recent visits | Instruments |
| 17 | SVG constellation export based on contributor or language samples | Atlas |
| 18 | Local report timeline with grade, activity, ownership and bus factor. No synthetic history | Atlas |
| 19 | Pausable paired moons and comparison marker on both comparison tools | Duel |
| 20 | Focus controls with F and Escape outside editable fields | Experience |

## Security

| # | Implementation | External dependency |
|---|---|---|
| 01 | Validate addresses and each redirect, pin connections, bound reads and time | Network isolation at host |
| 02 | Shared page and API budgets with atomic Redis counters | Redis and trusted ingress |
| 03 | Application quotas and documented firewall policy | WAF, DDoS and billing settings at host |
| 04 | Revocable opaque sessions, idle and absolute expiry | Production Redis |
| 05 | No authentication secret fallback or default credentials | Secret store and rotation |
| 06 | PKCE, one-time state, canonical callback and timeouts | GitHub OAuth app |
| 07 | Same-origin state changes and POST logout | Trusted origin |
| 08 | Request nonces and CSP report endpoint | Stage with provider configuration |
| 09 | Permissions, opener, resource, cache and referrer policies | Check final edge response |
| 10 | Session list, device revocation, sign out everywhere and disconnect | Live GitHub grant |
| 11 | Shared target and parameter checks | Local |
| 12 | Bounded reads, caches, concurrency, coalescing and outage backoff | Platform caps recommended |
| 13 | Public reports separated from private dashboard and account data | Public-only token |
| 14 | Temporary paste cleanup, known-secret redaction, private history option and URL cleanup | Browser storage |
| 15 | Adaptive challenge with server-side validation | Turnstile keys |
| 16 | Redesigned 404 and missing GitHub target handling | Local |
| 17 | Shared error messages and recovery views, root boundary, HTTP and JSON responses | Host errors remain provider-managed |
| 18 | Sanitized application events, CSP reporting and optional webhook | Log routing, alerts and monitoring |
| 19 | Pinned CI actions, dependency review, CodeQL, Dependabot, tests and secret checks | Repository settings and hosted CI |
| 20 | Independent integration shutdown flags and recovery guide | Operator restart or redeploy |

## Footer

| # | Implementation |
|---|---|
| 01 | Responsive full-width serif wordmark |
| 02 | Cropped, rotating setting moon |
| 03 | Scroll-linked reveal with static fallback |
| 04 | Four navigation groups with real routes and project links |
| 05 | Illuminated divider with moving satellite |
| 06 | Vertical link rolls |
| 07 | Scroll progress ring and keyboard-accessible return to top |
| 08 | Pointer-responsive particles on the wordmark |
| 09 | Drawn connector from the navigation horizon to the active column |
| 10 | Pointer-following light |
| 11 | Service status panel and optional GitHub status feed. Enabled denotes configuration only |
| 12 | UTC and local time display |
| 13 | Astronomy Engine phase, illumination and next full and new moons |
| 14 | Theme, motion, voice, audio and local privacy preferences |
| 15 | Footer investigation input using the shared intent router |
| 16 | Consolidated final invitation |
| 17 | Creator attribution and profile link |
| 18 | Changelog based on actual commits and repository releases. No invented version |
| 19 | Select the lunar symbol five times for Deep Space |
| 20 | Full homepage footer, collapsible phone groups, compact workspace footer and print rules |
