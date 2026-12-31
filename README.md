# Wardline — Hospital Management System

![Wardline logo](logo.svg)

A responsive, open-source **hospital administration workspace** that runs on GitHub Pages. Wardline demonstrates operational workflows using a static HTML/CSS/JavaScript application, without a backend or external dependencies.

> **Sample records only.** Do not enter real patient information, clinical details, medical decisions or personal data. This is not a medical device, electronic health record, scheduling service for a real hospital, or production system.



The welcome dashboard includes visit counts by current status, assigned beds by ward and current readiness counts. Charts come directly from sample administrative records and do not represent patient care capacity or clinical judgments. Use GitHub Discussions for administrative workflow ideas and contributions.

## Explore the site

The first-visit walkthrough navigates to the actual working sections. Select **Explore guide** in the header anytime to reopen it, or read the [feature guide](GUIDE.md) for a step-by-step tour. The walkthrough does not modify workspace records.

## Ten core workflows

Ten numbered controls on the overview launch working dialogs or grouped views.

| # | Workflow |
|---|---|
| 1 | Add a sample patient label and administrative department. |
| 2 | Search and edit directory records. |
| 3 | Delete an unused patient label (blocked while appointments or beds reference it). |
| 4 | Book a sample appointment. |
| 5 | Filter and reschedule 30-minute demo appointments; conflicting patient/provider slots are rejected. |
| 6 | Change administrative appointment status: scheduled, checked in, completed or cancelled. |
| 7 | Assign an available demo bed, or release an occupied bed to turnover. |
| 8 | Change unoccupied bed readiness: Available, Turnover or Maintenance; non-available beds cannot be assigned. |
| 9 | Filter local bed-event history by bed or calendar date and export matching CSV. |
| 10 | View provider appointment counts by date and current ward readiness, and export aggregate CSVs. |

Supporting features include dashboard counts, current-day schedule, ward occupancy, provider summary, appointment deletion, duplicate assignment checks, confirmation dialogs and demo reset. Only demo administrative labels are accepted; no clinical care information is stored.

## Public workspace access

Open the home page and use the public sample account `admin@wardline.com` with password `Admin#9999`. The shared account is an interface preview, not server authentication or authorization. Do not enter personal records. Sign out to return to the home page. The booking shortcut opens the existing locally validated scheduling workflow after sign-in. The map is an illustrative floor plan with links to related workspace views, not a real venue. The dashboard and workflow steps use the existing sample-state metrics.

## Start locally

No application dependencies or package installation are required. To serve the ES modules over HTTP:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a modern browser. A direct `file://` URL is not supported by most browsers for ES modules.

For the optional automated tests, install Node.js 20+ and run:

```sh
npm test
```

### Deploy to GitHub Pages

1. Create or fork this public repository and push the project files to the default `main` branch.
2. Under **Settings → Pages**, choose **Deploy from a branch**.
3. Select **main**, **/(root)**, then **Save**.
4. Wait for GitHub to finish deploying and open the URL shown in Pages settings.

All application URLs are relative and no server-side routing is needed: navigation uses URL fragments.

## How it works

```mermaid
flowchart LR
    A[Static views and native dialogs] --> B[Validation and state operations]
    B --> C[Browser localStorage]
    C --> A
    D[Reset synthetic seed] --> B
```

- `index.html` — accessible layout, navigation, dialog and demo notices.
- `styles.css` — responsive interface and status colors.
- `app.js` — view rendering and interactions.
- `model.js` — immutable state transitions, input validation, conflict detection, metrics and demo seed.
- `tests/model.test.js` — Node.js tests for operations, validation and local persistence.

This app stores demo changes in browser localStorage only. Different browsers or devices do not share changes. It has no network requests for patient records, no backend authentication or medical authorization, and no trusted audit trail. The bed history is a local, mutable demo event log with bed IDs, event statuses and timestamps only. Existing v1 records migrate without inventing historical events. The application does **not** encrypt this local data. If storage is disabled, it works in-memory until reload. Reset replaces the demo records.

Appointments are simplified 30-minute slots. Cancelled appointments do not reserve time; completed visits remain part of the schedule's administrative history. The readiness flag is simulated and does not attest to hygiene, staffing or real-world safety. Reports are appointment counts and current ward readiness snapshots, not medical capacity judgments. No clinical records, real staff, medications, billing, diagnosis or clinical advice are included.

## Contribute

Fork the repository, run the tests, and suggest or implement a self-contained feature. Join the [feature invitation in GitHub Discussions](https://github.com/Vikram-Pagadala/hospital-management-system/discussions/6) for feedback and ideas; report reproducible bugs via GitHub Issues. See the [contribution guide](CONTRIBUTING.md). Possible roadmap topics, not newly seeded issues, include:

- Accessible printable summaries excluding unnecessary identifiers.
- Configurable sample appointment durations with stronger overlap tests.
- Weekly visual summaries of demo appointment statuses.
- Reversible backup validation restricted to synthetic records.
- Automated browser keyboard-navigation and mobile-layout tests.

MIT licensed. See [LICENSE](LICENSE).

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (INR, integer paise; 100 paise = ₹1).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.

### Reports & exports
Open the Reports navigation item, use the date inputs to narrow dated records, and clear/reset the range to return to the default. Download the report CSV or choose **Print / Save as PDF** to use your browser’s native print dialog. Select Save as PDF if available. Reports use browser-local sample records only; no data is uploaded.
