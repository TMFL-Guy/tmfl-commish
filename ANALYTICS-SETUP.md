# Fan Portal analytics setup

The Commish Home Dashboard reads a generated `tmfl-analytics.json` snapshot. A scheduled GitHub Actions job refreshes it every six hours. Private credentials are used only by the workflow and are never placed in browser code.

## Required repository secrets

In the `TMFL-Guy/tmfl-commish` repository, open **Settings → Secrets and variables → Actions** and add:

- `GOATCOUNTER_API_KEY`: create an API key in the GoatCounter account for `tmfl.goatcounter.com`. The key must be able to read site statistics.
- `FIREBASE_SERVICE_ACCOUNT`: the JSON contents of a Firebase service-account key for project `tmfl-d2f19`, with permission to list Firebase Authentication users. Keep this credential private and do not commit it to the repository.

The workflow uses the GoatCounter statistics API and Firebase Admin SDK. It publishes only aggregate counts and the five most-visited tracked Fan Portal sections.

## Metrics and limitations

- **Total visits** and **today's visits** come from GoatCounter. The current-day figure uses UTC.
- **Fan accounts created** counts Firebase Authentication users. It does not include old browser-only/local accounts, because those are not centrally registered.
- **Top sections** use the Fan Portal's existing `section-*` event paths.
- The snapshot refreshes every six hours; the dashboard's Refresh button reloads the latest published snapshot, it does not force the workflow to run.
- These are aggregate analytics. Visits are not a guaranteed count of distinct people.

After adding both secrets, run **Actions → Update Fan Portal Analytics → Run workflow** once. The workflow will create/update `tmfl-analytics.json`; subsequent scheduled runs keep it current.
