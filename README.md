# XARF Relay

A single-page console for reporting abusive IPs to the **Abusix Global Reporting Service**.
You enter your reporter details once, pick a report type, paste source IPs, and each one is
sent as a [XARF](https://abusix.com/xarf/) report to `datachannels.abusix.com`. Abusix then
packages it and emails the responsible abuse desk on your behalf.

100% static (one `index.html`, no build step). Drops straight into GitHub Pages. Not
affiliated with Abusix.

---

## How Abusix reporting works (important)

- You POST XARF JSON to `https://datachannels.abusix.com/data/xarf` with an `x-api-key` header.
- The key is a **Data Channel** key created at <https://app.abusix.com/data-channels>.
- **New keys are reviewed and approved by Abusix after your first submissions.** Until approved,
  the API may return `permission denied` (403) — the portal shows this clearly. That's expected;
  keep the submission and contact Abusix if it persists.
- Responses: `201` = sent (returns a reference id), `400` = validation failed (your payload is
  missing/!wrong fields for that report type), `403` = permission denied, `503` = try later.

---

## Features

- **Reporter profile** (org, domain, email) entered once and attached to every report.
- **Guided builder** for the common case — pick a report class + type, paste source IPs (one per
  line, one XARF report each), set date/port/protocol/URL/description, toggle disclosure.
- **Extra Report fields (JSON)** box to add any type-specific fields the
  [XARF v4 schema](https://github.com/xarf/xarf-spec/tree/main/schemas/v4/types) requires.
- **Live payload preview** so you see the exact XARF JSON before sending.
- **Raw XARF mode** — paste a complete report and send it verbatim for full schema control.
- Per-IP results manifest (`sent` / `invalid` / `denied`) with the Abusix reference id, CSV export.
- Optional **"Remember on this device"** — stores key + profile in this browser and auto-enters
  next time. Off by default (session-only); leave off on shared machines.

---

## 1. Get a Data Channel API key

1. Sign in at <https://app.abusix.com/data-channels>
2. Create a Data Channel → copy its **API key** (the `x-api-key` value)

## 2. Host on GitHub Pages

```bash
git add index.html README.md proxy-worker.js
git commit -m "XARF Relay portal"
git push
```

Then **Settings → Pages → Deploy from a branch → main → / (root) → Save**. Live at
`https://<username>.github.io/<repo>/`.

## 3. If you hit a CORS error

Browsers block cross-origin requests from GitHub Pages to `datachannels.abusix.com`. Deploy the
included Worker (a **separate** one from your Spamhaus/AbuseIPDB workers — this forwards the
`x-api-key` header):

1. dash.cloudflare.com → **Workers & Pages → Create application → Workers → Hello World → Deploy**
2. **Edit code** → paste [`proxy-worker.js`](proxy-worker.js) → **Deploy**
3. Set `ALLOW_ORIGIN` to your Pages URL, Deploy again
4. In the portal: **Advanced → API endpoint override** → your Worker URL, **base only**:
   ```
   https://<your-worker>.workers.dev
   ```
   (No path — the portal appends `/data/xarf` itself, and the Worker forwards it.)

---

## Payload shape

The guided builder produces the structure from Abusix's own docs:

```json
{
  "Version": "4",
  "ReporterInfo": { "ReporterOrg": "...", "ReporterOrgDomain": "...", "ReporterOrgEmail": "..." },
  "Disclosure": true,
  "Report": {
    "ReportType": "Login-Attack",
    "ReportClass": "Connection",
    "Date": "2025-01-01T12:00:00Z",
    "SourceIp": "192.0.2.55"
  }
}
```

Report type determines which extra fields are required — if you get `validation failed`, check the
[XARF v4 type schemas](https://github.com/xarf/xarf-spec/tree/main/schemas/v4/types) and add the
missing fields via the Extra Fields box or Raw mode. The report-type suggestions in the dropdown
are editable, so you can enter the exact type string your channel expects.

## Security

- Key and profile live only in this browser (session storage, or local storage if you tick
  "Remember"). Cleared by re-editing your profile or clearing browser data.
- Only outbound calls are to Abusix (or your own proxy). The proxy forwards your key without
  storing it.
- Only report IPs you have evidence of abuse for; don't put personal data in descriptions.

## Files

```
index.html        the entire portal (HTML + CSS + JS)
proxy-worker.js   Cloudflare Worker for the CORS case (Abusix-specific)
README.md         this file
```

## License

MIT — no warranty.
