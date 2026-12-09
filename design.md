# Frontend Design Specification

## 1. Design Goal

Recreate the supplied Road To IABA East Java Chapter application mockup as closely as possible. Treat the screenshot as the visual source of truth: preserve its layout, hierarchy, colors, density, navigation, and component placement. Do not introduce a new visual theme or add decorative elements that are not present in the mockup.

The interface is an Indonesian event-management dashboard with a desktop-first administrative layout and a compact mobile layout.

## 2. Frontend Technology

- Next.js with the App Router.
- TypeScript with strict type checking.
- Tailwind CSS for layout, spacing, responsive behavior, and design tokens.
- shadcn/ui components, customized to match the mockup rather than used with their default styling.
- Use the supplied official event logo and image assets. Do not recreate the logo with text or substitute unrelated stock imagery.

## 3. Visual Language

### Color and surfaces

Use the following starting tokens, then visually calibrate them against the supplied screenshot:

| Token | Starting value | Use |
|---|---|---|
| `navy` | `#102344` | Sidebar and dark image overlay |
| `navy-deep` | `#0B1933` | Sidebar depth and scanner surface |
| `blue` | `#2563D9` | Primary buttons, selected navigation, links |
| `gold` | `#C9A24A` | Brand mark and restrained brand accents |
| `page` | `#F3F6FC` | Application background |
| `surface` | `#FFFFFF` | Cards, tables, dialogs, forms |
| `text` | `#17243B` | Headings and primary text |
| `muted` | `#7C879A` | Supporting text, captions, table metadata |
| `success` | `#1FAE8A` | Present, sent, and successful states |
| `danger` | `#E25361` | Failed, absent, and destructive states |
| `border` | `#E4EAF3` | Dividers, input and card borders |

Use a light blue-gray page background, clean white surfaces, dark navy navigation, and clear blue primary actions. Keep gold limited to the brand. Status colors must remain consistent across cards, tables, and detail pages.

### Typography and shape

- Use a modern sans-serif such as Inter, with strong, compact page headings and readable small table text.
- Use restrained card rounding (approximately 8–12px), subtle borders, and soft shadows only where visible in the screenshot.
- Prefer thin, light dividers over heavy outlines.
- Use consistent icon sizing and stroke weight. Use Lucide icons through shadcn/ui conventions.
- Avoid glass effects, gradients, oversized typography, excessive shadows, or large empty areas; these do not match the reference.

### Spacing

- Keep a compact dashboard rhythm: small top-bar height, tightly grouped KPI cards, and aligned card edges.
- Use consistent 16–24px content gutters on desktop.
- Tables should remain information-dense, with short rows and clear column alignment.
- Keep actions adjacent to the information they affect.

## 4. Shared Application Shell

### Desktop

- A fixed-width dark navy sidebar anchors the left edge.
- Place the event logo and compact product name at the top.
- Navigation order: **Dashboard**, **Peserta**, **Check-in**, **Email Undangan**, **Laporan**, **Pengaturan**.
- Highlight the current section with a bright blue rounded rectangle and white icon/text.
- Put the signed-in user avatar, **Panitia Event** label, and **Logout** action at the bottom of the sidebar.
- The main area has a slim top bar containing the formatted date, notification icon, and initials avatar.
- Place page title and supporting description below the top bar, followed by content cards on the light page surface.

### Mobile

- Replace the persistent sidebar with a compact top bar and menu button.
- The menu opens a dark navy navigation drawer that contains the same logo, destinations, active state, user identity, and logout action as desktop.
- Use the supplied mobile mockup as the layout reference: keep dashboard cards legible in a narrow single-column flow and retain the attendance ring below the summary cards.
- Avoid horizontal scrolling for primary screens. Tables may use a deliberate compact/mobile row treatment, but must preserve access to every action and data field.

## 5. Screen Specifications

### 5.1 Login

- Use a full-height split layout on desktop.
- The left panel is a dark event photograph with a navy overlay, gold event mark, white event name, and short tagline. Keep the image crop and logo placement aligned with the supplied mockup.
- The right panel is a clean white sign-in surface with **Welcome Back**, the Indonesian instruction **Silakan masuk untuk melanjutkan**, username and password fields, password visibility toggle, a full-width blue **Login** button, a small **atau** divider, and the pale city/landmark line illustration at the bottom.
- On mobile, stack the panels without losing the brand message or making the form require horizontal scrolling.
- Show field validation and authentication errors inline without changing the visual hierarchy.

### 5.2 Dashboard

- Show **Dashboard** and the subtitle **Ringkasan kehadiran dan undangan peserta**.
- The top KPI row contains three compact cards: total invitations/participants, participants who have arrived, and participants who have not yet arrived. Each card uses a colored icon, large number, short label, and small contextual status.
- The next row contains the **Status Kehadiran** donut and **Aksi Cepat** card.
- The donut centers the attendance percentage and uses green for **Hadir** and pale gray for **Tidak Hadir** / not checked in, matching the event state wording returned by the backend.
- Quick actions are **Scan QR Code** and **Kirim Ulang Email**.
- Show the **Daftar Undangan** preview below, with a compact table and **Lihat Semua** link.
- Scope every metric and list to the selected event.

### 5.3 Peserta List

- Heading: **Daftar Peserta** with a short explanation that participant data can be managed here.
- Place a prominent blue **+ Tambah Peserta** action at the top right.
- Put the search field and **Filter** control directly above the table.
- Table columns follow the mockup: row number, name, email, institution, category, source, email status, attendance status, and row actions.
- Use small, readable status pills: green for sent/present, neutral for ordinary category/source, and red for failed/not present.
- Keep pagination and total-row text visible beneath the table.
- Include create/edit forms and deletion confirmation without changing the table's overall visual language.

### 5.4 Peserta Detail

- Include a breadcrumb back to the participant list and the **Detail Peserta** heading.
- Use a three-part card arrangement: avatar and edit/delete actions; **Informasi Utama** details; and **Status Email**, **Status Kehadiran**, and **QR Code** cards.
- Display the QR image only in an authorized detail/generation flow. Provide **Download QR**.
- Destructive actions use the red treatment shown in the mockup and require confirmation.

### 5.5 Check-in

- Heading: **Check-in Peserta** and the subtitle **Scan QR Code peserta untuk melakukan check-in**.
- The main left card is a dark camera preview with centered scan brackets and the instruction **Arahkan QR Code ke kamera**.
- The right column contains **Informasi Peserta** and a distinct check-in result card.
- On success, use a pale green panel with a green check icon, **Check-in Berhasil!**, guest name, and check-in time, followed by the outlined **Scan Lagi** action.
- On invalid, revoked, wrong-event, or already-used codes, show an explicit error state in the same result area; never show success styling for a rejected scan.
- Provide manual check-in only to roles allowed by the backend.

### 5.6 Email Undangan

- Heading: **Email Undangan**, subtitle **Kirim undangan digital melalui email ke peserta**.
- Place **+ Kirim Undangan Manual** at the top right.
- Provide the **Semua**, **Terkirim**, and **Gagal** tabs, search field, and date/status filter shown in the mockup.
- The table shows participant, email, send date, status, and row action. Use green and red status pills.
- Resending is an explicit action and must call the backend retry/send endpoint; display pending, sending, accepted, and failed states accurately.

### 5.7 Laporan Kehadiran

- Heading: **Laporan Kehadiran**, subtitle **Lihat laporan dan ekspor data peserta**.
- Put the date-range selector and **Export PDF** action at the top right. If PDF export is not provided by the backend, generate the presentation/export in the frontend from the permitted attendance data; do not pretend a backend PDF endpoint exists.
- Show total participants, present participants, and not-yet-checked-in participants in the same compact KPI style as the dashboard.
- Use a two-series line chart: blue for **Hadir**, red for **Tidak Hadir**, with light horizontal grid lines, a clear legend, and time/date labels similar to the mockup.
- Respect the backend's event status when choosing between **Belum Check-in** and **Tidak Hadir**.

### 5.8 QR Code Dialog

- Center a white dialog above a dark translucent overlay.
- Title: **QR Code Peserta**, with a close icon in the top-right corner.
- Place a large high-contrast QR on the left and guest name, institution, category, and short check-in instruction on the right.
- Include **Download QR Code** as the primary blue action and **Tutup** as the secondary action.
- Never expose the raw QR token in unrelated pages, URLs, logs, or list responses.

### 5.9 Pengaturan

- Use the same application shell and card/table styling.
- Provide admin-only settings for event configuration, committee users, and Google Sheets integration, matching the compact controls and blue primary action style of the other screens.
- Keep destructive or secret-sensitive operations clearly separated. Never display service-account private keys or webhook secrets after saving.

## 6. Reusable Components

- Application sidebar, mobile navigation drawer, top bar, page heading, event selector.
- KPI/stat card, attendance donut, attendance line chart, quick-action card.
- Search/filter toolbar, status pill, paginated data table, empty state.
- Form field, password field, confirmation dialog, toast/inline error.
- QR dialog and camera scanner panel.

Customize shadcn/ui defaults with Tailwind tokens so these components consistently match the reference image.

## 7. Interaction and Accessibility

- Use clear hover, focus-visible, selected, disabled, loading, success, and error states.
- Ensure keyboard operation for navigation, dialogs, filters, and tables.
- Give icon-only buttons accessible names and provide labels for every form control.
- Preserve visible focus indicators against both navy and white surfaces.
- Do not communicate status using color alone; include text and/or an icon.
- Respect reduced-motion preferences. Keep transitions short and subtle.
- Use loading skeletons or compact progress indicators that preserve the final layout dimensions.

## 8. Visual Acceptance Checklist

- Compare each implemented screen side-by-side with the supplied mockup at the same viewport size.
- Match the two-panel login composition, navy sidebar, white/light-gray work area, blue primary actions, compact cards, table density, and status colors.
- Match the desktop/mobile navigation behavior and the mobile dashboard's stacked cards.
- Keep headings, labels, table columns, card order, chart placement, and QR dialog composition consistent with this document.
- Do not mark the visual work complete until real assets replace placeholders and a screenshot comparison has been reviewed at desktop and mobile widths.
