# Explore Wardline

Open the site: a first-visit walkthrough introduces each core view. **Next** or **Back** navigates to and highlights the actual section, without modifying workspace records. The walkthrough is non-modal, so you can try controls while it remains open. **Close**, **Skip tour** or **Finish** dismisses it for this browser; **Explore guide** in the header reopens it. Only a local dismissal preference is saved; no personal information is collected.


The welcome dashboard includes visit counts by current status, assigned beds by ward and current readiness counts. Charts come directly from sample administrative records and do not represent patient care capacity or clinical judgments. Use GitHub Discussions for administrative workflow ideas and contributions.

## 1. Welcome to Wardline

Review operational metrics and ten administrative workflows. This educational workspace uses sample records only; never enter real patient information or clinical details. The tour does not modify records.

## 2. Patient directory

Add a Demo Patient label and choose a department. Search, edit, or delete an unused sample record. Existing appointments and bed assignments can prevent deletion.

## 3. Appointment scheduling

Select a sample patient, provider, date and slot. Review the schedule, filter visits and check for conflicts before saving.

## 4. Appointment status

Use the status and date filters. Open an appointment’s Edit action to reschedule, check in, complete or cancel the administrative visit.

## 5. Bed management and readiness

Review assigned and available beds. Assign a ready bed to a sample patient; releasing one sets it to Turnover. Use Readiness to update turnover or maintenance state. These are not clinical decisions.

## 6. Bed event history

Filter by bed or date to inspect assignment, release and readiness events. Export the matching administrative CSV if useful.

## 7. Reports and local reset

Choose From and To dates for provider appointment counts, view the current ward readiness snapshot and export either CSV. Use Reset demo data in the sidebar to restore samples. No medical capacity judgments are implied.

## Data and safety

The workspace runs locally in the browser using sample records. It is an educational portfolio project, not a production system. Reset restores the sample workspace and leaves the separate walkthrough preference intact. Read [README.md](README.md) for domain-specific limitations.

## Home, scheduling and facility map

On the home page choose **Fill account details** in the Shared sample account card, then **Open sample workspace** to enter. Select **Book an appointment** to navigate to the scheduling workflow after sign-in. Complete a local booking using sample labels only; no request is sent. The map links to related operations views using an illustrative facility plan. Select **Sign out** to return to the home page; records remain local to this browser.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (INR, integer paise; 100 paise = ₹1).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.

### Reports & exports
Open the Reports navigation item, use the date inputs to narrow dated records, and clear/reset the range to return to the default. Download the report CSV or choose **Print / Save as PDF** to use your browser’s native print dialog. Select Save as PDF if available. Reports use browser-local sample records only; no data is uploaded.
