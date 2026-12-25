# Wardline — Hospital Management System

A responsive, open-source **fictional hospital administration demo** that runs on GitHub Pages. Wardline demonstrates operational workflows using a static HTML/CSS/JavaScript application, without a backend, account system or external dependencies.

> **Demo only.** Do not enter real patient information, clinical details, medical decisions or personal data. This is not a medical device, electronic health record, scheduling service for a real hospital, or production system.

## Explore the workflows

| View | Features |
|---|---|
| Overview | Current-day appointment totals, status counts, bed occupancy, provider summary |
| Patients | Create, edit, search and remove fictional patient labels; prevent removal while appointments or bed assignments refer to a patient |
| Appointments | Create, edit, delete, filter and change visit status; validate dates, 30-minute slots, and patient/provider conflicts |
| Bed management | Assign and release synthetic patients in three fictional wards; prevent duplicate assignments |
| Reset | Restore the original synthetic sample dataset |

### Start locally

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

This app stores demo changes in browser localStorage only. Different browsers or devices do not share changes. It has no network requests for patient records, no backend authentication or medical authorization, and no audit trail. The application does **not** encrypt this local data. If storage is disabled, it works in-memory until reload. Reset replaces the demo records.

Appointments are simplified 30-minute slots. Cancelled appointments do not reserve time; completed visits remain part of the schedule's administrative history. No clinical records, real staff, medications, billing, diagnosis or clinical advice are included.

## Contribute

Fork the repository, run the tests, and suggest or implement a self-contained feature. See the [contribution guide](CONTRIBUTING.md). Good starter issues:

- Add an accessible printable appointment schedule, excluding unnecessary identifiers.
- Add a configurable demo appointment duration and overlap validation tests.
- Add an accessible weekly summary chart of fictional visit statuses.
- Add synthetic data export and reversible backup validation (without introducing any upload of real information).
- Add an automated browser keyboard-navigation and mobile-layout test.

MIT licensed. See [LICENSE](LICENSE).
