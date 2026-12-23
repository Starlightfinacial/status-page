# Status page

A status page that checks your sites once a minute, with uptime, response times, incidents and alert emails. One Cloudflare Worker serves the page and runs the checks, and a D1 database keeps the history.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Starlightfinacial/status-page)

The button copies this repo to your GitHub or GitLab account, creates the database and deploys the page. After that, every push to your copy deploys again.

## After you deploy

The page is live straight away, with no sites on it. You add those in `/admin`, which stays locked until you set up sign-in.

### 1. Give the page your own address

In the Cloudflare dashboard, open the Worker, then **Settings** > **Domains & Routes**, and add a custom domain such as `status.example.com`. The domain has to be on Cloudflare. Sign-in needs this step, because it protects only `/admin` and leaves the rest public.

### 2. Set up sign-in

1. In Cloudflare Zero Trust, add a self-hosted Access application for your address with the path `admin`.
2. Give it an Allow policy that lists the email addresses to let in.
3. In `wrangler.jsonc`, set `ACCESS_TEAM_DOMAIN` to your team domain, such as `example.cloudflareaccess.com`, and `ACCESS_AUD` to the application's Application Audience (AUD) Tag. Then push.

### 3. Add your sites

Open `/admin` and choose **Add site**. You can also edit and remove sites there, set a status by hand, and post or edit incident messages.

## Settings

These are in `vars` in `wrangler.jsonc`. Change them there and push, because a deploy replaces any you set in the dashboard.

| Setting | What it's for |
| --- | --- |
| `SITE_NAME` | Your name, as shown on the page and in emails |
| `APP_URL` | Optional. Where the **Open app** button goes. Without it, there's no button |
| `TIME_ZONE` | When each day starts in the uptime history, such as `Europe/London`. Visitors see incident times in their own time zone |
| `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` | Sign-in for `/admin` |
| `STATUS_URL` | Optional. The page's address, for the button in alert emails |
| `ALERT_FROM` | The address alert emails come from |

## Alert emails

Optional. An email goes out each time the checks open, update or close an incident.

1. Set up Cloudflare Email Sending for a domain of yours, such as `alerts.example.com`.
2. In `wrangler.jsonc`, set `ALERT_FROM` to an address on it, uncomment `send_email` with the same address (add a comma before it), and push.
3. In the dashboard, open the D1 database's console and add who to email:

       INSERT INTO alert_emails (email, timezone) VALUES ('you@example.com', 'Europe/London');

## How it works

| Status | Meaning |
| --- | --- |
| Operational | Answered normally |
| Degraded | Took longer than 1 second |
| Outage | No answer in 10 seconds, or an HTTP error |

A failing check is tried again after 3 seconds, so one blip doesn't open an incident. An incident closes after 10 minutes without an error. You can check up to 20 sites, which keeps within Cloudflare's free limits on requests.

The wording of incident messages is in `src/checker/messages.ts`.

## Run it on your computer

    yarn install
    yarn dev

This uses a local database, and `/admin` skips the sign-in. Checks don't run by themselves here. To run them, use `yarn preview`, then:

    curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"

## Licence

[MIT](LICENSE)
