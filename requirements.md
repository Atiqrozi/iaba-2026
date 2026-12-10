# Frontend Requirements

## 1. Purpose

Build the Road To IABA East Java Chapter web application in Next.js, TypeScript, Tailwind CSS, and shadcn/ui. The frontend must implement the backend API contract described here and follow the visual specification in [`design.md`](./design.md), which is based on the supplied application mockup.

The application serves administrators and committee members (Panitia) managing participants, invitations, QR check-in, attendance, and reports for one or more events.

## 2. Technology and Configuration

- Next.js App Router.
- TypeScript with strict mode and typed API request/response models.
- Tailwind CSS and shadcn/ui, with shared tokens/components matching [`design.md`](./design.md).
- Use environment configuration rather than hardcoding hosts:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000/api/v1
```

- Production API communication must use HTTPS.
- Keep backend DTOs and response types in a central typed API layer; do not call `fetch` independently from every screen.
- Do not add credentials, service-account keys, or webhook secrets to frontend environment variables prefixed with `NEXT_PUBLIC_`.

## 3. Roles and Access

### ADMIN

- Full access to events, users, participants, QR codes, invitations, integrations, dashboard, reports, and audit logs.
- Can create/update users, configure events and Google Sheets, manually manage participants, issue/revoke QR codes, and retry invitations/integration submissions.

### PANITIA

- Can view and search participant information permitted by the backend.
- Can scan QR codes and record check-in, including authorized manual check-in.
- Can view permitted attendance and dashboard data.
- Must not see admin-only user management, integration configuration/actions, audit logs, or admin-only participant/QR/invitation mutation controls.

The frontend must use the authenticated user's role to hide or disable unavailable actions, but the backend remains the authorization authority. Handle HTTP 401 and 403 responses even when an action is hidden.

## 4. Routes and Screens

Implement the following page flows using the visual patterns and labels in `design.md`:

| Route | Screen | Access |
|---|---|---|
| `/login` | Sign-in | Public |
| `/dashboard` | Event dashboard and quick actions | Authenticated |
| `/guests` | Participant list, search, filters, pagination, export | Authenticated |
| `/guests/[id]` | Participant details, attendance/email status, QR actions | Authenticated; mutations Admin-only |
| `/check-in` | QR camera scanner and check-in result | Authenticated |
| `/invitations` | Invitation history, send, retry | Admin |
| `/reports` | Attendance report, date/event filter, export | Authenticated |
| `/settings/events` | Event list and event configuration | Admin |
| `/settings/users` | Committee account list and management | Admin |
| `/settings/integrations` | Google Sheets setup, preview, sync, logs, retry, status | Admin |
| `/audit-logs` | Administrative activity history | Admin |

Select an event wherever data is event-scoped. The selected event must be included in relevant list, dashboard, attendance, invitation, and integration operations; never mix metrics from different events.

## 5. API Client and Response Handling

### Base URL and headers

- Prefix every endpoint below with `NEXT_PUBLIC_API_BASE_URL`.
- Send JSON requests with `Content-Type: application/json`, except CSV downloads.
- Send authenticated requests with `Authorization: Bearer <accessToken>`.
- Do not send the webhook secret from the browser. The Google Apps Script integration calls the backend webhook directly.

### Success envelope

Most JSON responses use:

```ts
type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  meta: Record<string, unknown> | null;
};
```

Paginated routes return the records in `data` and paging information in `meta`, for example:

```ts
type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
```

CSV export endpoints return raw `text/csv`, not the JSON envelope.

### Errors

Handle the standard backend error shape:

```ts
type ApiError = {
  success: false;
  message: string;
  error?: {
    code: string;
    details: unknown[];
  };
  code?: string;
};
```

Show field-level validation errors when available, preserve meaningful server messages, and provide clear recovery actions for network, authentication, authorization, duplicate, rate-limit, and service-unavailable errors. Duplicate attendance uses code `ALREADY_CHECKED_IN`; display it as an already-checked-in result, not a generic server failure.

### Authentication lifecycle

- `POST /auth/login` returns `accessToken`, `refreshToken`, `tokenType`, and `expiresIn`.
- Keep access tokens in memory where practical. The current backend returns refresh tokens in JSON and accepts them in the refresh request body; do not claim an HttpOnly refresh cookie is available unless the backend contract is changed.
- For the current direct-API integration, keep the refresh token in `sessionStorage` only for the active browser tab/session; do not store either token in `localStorage`. Prefer an HttpOnly, Secure, SameSite cookie if the backend later adds cookie-based refresh support.
- On an expired access token, call `POST /auth/refresh` once with `{ "refreshToken": "..." }`, then retry the original request once.
- Prevent simultaneous expired requests from triggering multiple refreshes.
- If refresh fails, clear session state and return the user to `/login`.
- Logout calls `POST /auth/logout` with the access token, then clears client session state regardless of the response.
- Never log passwords, access tokens, refresh tokens, raw QR tokens, or webhook secrets.

## 6. Backend API Contract

All paths below are relative to `/api/v1`.

### Authentication

| Method and path | Request | Use |
|---|---|---|
| `POST /auth/login` | `{ username, password }` | Authenticate and start a session |
| `POST /auth/refresh` | `{ refreshToken }` | Rotate/refresh tokens |
| `POST /auth/logout` | Bearer token | End the authenticated session |
| `GET /auth/profile` | Bearer token | Load the current user |
| `PATCH /auth/change-password` | `{ currentPassword, newPassword }` | Change password; require re-login |

Use the current profile fields `_id`/`id`, `username`, `email`, `fullName`, `role`, and `isActive` as returned by the backend.

### Committee users (Admin)

| Method and path | Request/query | Use |
|---|---|---|
| `GET /users` | None currently defined | List committee accounts |
| `POST /users` | `{ username, email, fullName, password, role }` | Create account |
| `PATCH /users/:id` | Optional `{ username, fullName, role, password }` | Update account |
| `PATCH /users/:id/status` | `{ isActive }` | Activate/deactivate |

Supported roles are `ADMIN` and `PANITIA`. Do not display or request password hashes.

### Events

| Method and path | Request/query | Use |
|---|---|---|
| `GET /events` | None currently defined | List events |
| `GET /events/:id` | — | Load event |
| `POST /events` | `CreateEventDto` | Create event (Admin) |
| `PATCH /events/:id` | `UpdateEventDto` | Update event (Admin) |

Event fields: `eventName`, `eventDate`, optional `eventDescription`, `startTime`, `endTime`, `location`, `venue`, `status`, `invitationMessage`, `organizerContact`, `emailSubject`, `emailTemplate`, and `emailTemplateFields`. Status values: `UPCOMING`, `ONGOING`, `COMPLETED`. The Admin event editor configures an event-specific email subject/body, supports bold, italic, and underline formatting, and lets Admin choose which participant/event placeholders and QR code are included.

### Participants

| Method and path | Request/query | Use |
|---|---|---|
| `GET /guests` | `eventId`, `search`, `guestCategory`, `registrationSource`, `invitationStatus`, `attendanceStatus`, `page`, `limit`, `sortBy`, `sortOrder` | Search/filter/paginate participants |
| `GET /guests/:id` | — | Participant detail |
| `POST /guests` | `{ eventId, fullName, email, phoneNumber?, institution?, position?, guestCategory? }` | Create participant (Admin); backend also issues QR and queues invitation |
| `POST /guests/bulk` | Array of create-guest objects | Bulk create/import (Admin) |
| `PATCH /guests/:id` | Optional guest fields: `fullName`, `email`, `phoneNumber`, `institution`, `position`, `guestCategory` | Update participant (Admin) |
| `DELETE /guests/:id` | — | Soft-delete participant (Admin) |
| `GET /guests/export` | Same filters as list | Download CSV |

`registrationSource` values are `MANUAL` and `GOOGLE_FORM`; attendance filter values are `CHECKED_IN` and `NOT_CHECKED_IN`. Invitation states include `NOT_SENT`, `QUEUED`, `SENDING`, `SMTP_ACCEPTED`, and `FAILED`. `SMTP_ACCEPTED` means accepted by the SMTP server, not confirmed inbox delivery.

Search should cover name, email, phone, institution, and guest code. Use backend `meta` for paging. Treat guest codes, normalized email, and attendance state as server-owned values.

### QR codes

| Method and path | Request | Use |
|---|---|---|
| `POST /qr/:guestId/generate` | — | Generate QR and receive raw token/image once (Admin) |
| `GET /qr/:guestId` | — | Read authorized QR metadata |
| `POST /qr/:guestId/regenerate` | — | Revoke old token and issue a new QR (Admin) |
| `POST /qr/:guestId/revoke` | — | Revoke active QR (Admin) |

Display or download the returned QR image in the participant detail/QR dialog. Do not persist or display the raw token outside the issuance/delivery flow.

### Invitations

| Method and path | Request/query | Use |
|---|---|---|
| `POST /invitations/send/:guestId` | — | Queue invitation (Admin) |
| `POST /invitations/bulk-send` | `{ guestIds: string[] }` | Queue bulk invitations (Admin) |
| `POST /invitations/:id/retry` | — | Retry a failed invitation (Admin) |
| `GET /invitations` | `eventId`, `guestId`, `status`, `page`, `limit` | Paginated history |
| `GET /invitations/:id` | — | Invitation detail |

Render invitation statuses from backend records. Do not infer successful email delivery from a queued job.

### Google Sheets integration (Admin)

The webhook is server-to-server. Do not invoke it from the browser or expose its shared secret.

| Method and path | Request/query | Use |
|---|---|---|
| `POST /integrations/google-sheets/webhook` | `x-webhook-secret` header and `GoogleWebhookDto` payload | Apps Script/server-to-server only; never call from browser |
| `POST /integrations/google-sheets/config` | `{ spreadsheetId, worksheetName, eventId, range, columnMapping }` | Save spreadsheet mapping |
| `GET /integrations/google-sheets/config` | — | Load saved mapping |
| `GET /integrations/google-sheets/preview` | Optional `range` | Preview rows |
| `POST /integrations/google-sheets/sync` | Optional `range` query | Start synchronization |
| `GET /integrations/google-sheets/logs` | — | Review integration activity |
| `POST /integrations/google-sheets/retry/:id` | — | Retry failed submission |
| `GET /integrations/google-sheets/status` | — | Show configuration and processing status |

Configuration mapping fields: `fullName`, `email`, and optional `phoneNumber`, `institution`, `position`. Never return or store Google service-account private keys in browser state.

### Attendance and check-in

| Method and path | Request/query | Use |
|---|---|---|
| `POST /attendance/check-in` | `{ eventId, token }` | Validate scanned QR and check in |
| `POST /attendance/manual` | `{ eventId, guestId, notes? }` | Manual check-in (Admin/PANITIA) |
| `GET /attendance` | `eventId`, `search`, `page`, `limit` | Paginated attendance |
| `GET /attendance/:guestId` | — | Guest attendance history |
| `GET /attendance/export` | `eventId`, `search` | Download CSV |

Only send the raw QR token to `POST /attendance/check-in` over HTTPS. The backend decides token validity, event membership, and duplicate status. A successful response contains guest code/name/institution, `attendanceStatus`, and `checkInTime`. A duplicate returns `ALREADY_CHECKED_IN`.

### Dashboard and reports

All dashboard data must include the selected `eventId`.

| Method and path | Query | Use |
|---|---|---|
| `GET /dashboard/overview` | `eventId` | Guest, attendance, and invitation totals |
| `GET /dashboard/attendance` | `eventId` | Attendance metrics |
| `GET /dashboard/invitations` | `eventId` | Invitation status counts |
| `GET /dashboard/recent-checkins` | `eventId`, optional `limit` | Recent check-ins |
| `GET /dashboard/guests` | `eventId`, optional `page`, `limit` | Guest summary with attendance state |

Calculate or display attendance values from backend results. Before an event is completed use **Belum Check-in** / **Not Yet Checked In**, not **Tidak Hadir**. After completion the backend may return **Not Attended** semantics.

### Audit and health

| Method and path | Request/query | Use |
|---|---|---|
| `GET /audit-logs` | Optional `page`, `limit` | Admin-only audit history |
| `GET /health` | — | Public service health/status |

### CSV handling

`GET /guests/export` and `GET /attendance/export` return `text/csv`. Download them as files, preserve the server-provided content, and handle authorization/error responses before starting a download.

## 7. Feature Workflows

### Login and session

1. Validate username/password fields in the UI.
2. Submit to `/auth/login`.
3. Store the returned session state according to the authentication lifecycle above.
4. Load `/auth/profile`, resolve role, and route to `/dashboard`.
5. On logout, invalidate the backend session and clear all client state.

### Participant management

1. Load events, then fetch the selected event's participants.
2. Debounce search and reset pagination when search/filter changes.
3. Preserve filter and paging state in the URL when practical.
4. Create/edit/delete through the matching endpoints and refresh affected data.
5. Show per-row invitation and attendance states from backend data.
6. Bulk creation accepts an array and renders each result independently, including row-level errors.

### Invitation management

1. Load history with event/status filters and pagination.
2. Manual and bulk send actions call the documented Admin endpoints.
3. Retry is enabled only for failed invitations.
4. Reflect queued/sending/accepted/failed status without optimistic success claims.

### QR check-in

1. Request camera permission only after the user opens Check-in.
2. Decode a QR payload and extract the opaque `token`; never decide check-in success locally.
3. Send `{ eventId, token }` to `/attendance/check-in`.
4. Show the guest and result returned by the API, including a distinct duplicate state.
5. Stop or pause the camera after success/error until the user chooses **Scan Lagi**.
6. Provide an accessible/manual fallback if camera access is unavailable.

### Dashboard and reports

1. Resolve an event selection before loading event-scoped metrics.
2. Load summary, attendance, invitation, recent check-in, and guest-summary endpoints as needed.
3. Show loading, empty, stale, and error states separately.
4. Keep chart/table labels and totals consistent with the backend values.
5. Offer the mockup's report export action without inventing a backend PDF route; use an explicitly implemented frontend export if required.

### Google Sheets

1. Admin saves spreadsheet ID, worksheet, and column mapping through the config endpoint.
2. Preview before synchronization.
3. Display sync results per row and preserve failed-row messages.
4. Show logs/status and expose retry only for failed submissions.
5. Never expose webhook credentials or service-account private keys to a browser.

## 8. Data and State Requirements

- Define TypeScript types for all DTOs, domain entities, success envelopes, pagination metadata, and API errors.
- Keep API transport, token lifecycle, and response normalization in shared utilities/hooks.
- Cache event and user profile data only as needed; invalidate participant, dashboard, and report data after relevant mutations.
- Do not fabricate participant, invitation, check-in, or integration status when the server has not returned it.
- Keep event IDs and guest IDs opaque; do not parse MongoDB IDs on the client.
- Treat dates as ISO strings from the API and format them for the UI locale consistently.
- Use explicit loading, empty, permission-denied, offline, and retry states on every data-driven screen.

## 9. Security and Privacy

- Enforce route protection in the frontend for usability and on every backend request through backend authorization.
- Do not put secrets in `NEXT_PUBLIC_*` variables, client bundles, logs, analytics, or URLs.
- Do not log request bodies containing credentials, QR tokens, or personal guest data.
- Request camera permissions only when needed and stop media tracks when leaving the scanner.
- Restrict guest data to authenticated users and avoid unnecessary personal fields in list/table views.
- Use HTTPS for production API calls.
- Protect administrative actions with confirmation where destructive or consequential.

## 10. Acceptance Criteria

- Every endpoint in Section 6 is connected to its corresponding UI workflow; the webhook remains server-to-server.
- Login, token refresh, logout, role gating, loading/errors, and authorization failures work.
- Participant search/filter/pagination, CRUD, bulk create, and CSV export use backend responses.
- QR issuance/revocation/download and camera/manual check-in use server validation.
- Invitations, retries, dashboard, reports, Google Sheets settings/sync/logs/retry, and audit history display actual backend states.
- Event-scoped pages never mix data from different events.
- The desktop and mobile screens match the supplied mockup and [`design.md`](./design.md), including navigation, card/table hierarchy, status treatments, scanner, QR dialog, and report chart.
- No UI reports an operation as successful until the backend confirms it.
