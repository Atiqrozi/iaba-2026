export type UserRole = "ADMIN" | "PANITIA";

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta: PageMeta | null;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PageResult<T> {
  items: T[];
  meta: PageMeta;
}

export interface ApiFailure {
  success?: false;
  message?: string | string[];
  code?: string;
  error?: {
    code?: string;
    details?: unknown[];
  };
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer" | string;
  expiresIn: string;
}

export interface User {
  _id?: string;
  id?: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
}

export type EventStatus = "UPCOMING" | "ONGOING" | "COMPLETED";

export interface EventRecord {
  _id: string;
  eventName: string;
  eventDescription?: string;
  eventDate: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  venue?: string;
  status: EventStatus;
  invitationMessage?: string;
  organizerContact?: string;
  emailSubject?: string;
  emailTemplate?: string;
  emailTemplateFields?: EmailTemplateField[];
  createdAt?: string;
  updatedAt?: string;
}

export type EmailTemplateField =
  | "guest.fullName"
  | "guest.guestCode"
  | "guest.email"
  | "guest.phoneNumber"
  | "guest.institution"
  | "guest.position"
  | "guest.guestCategory"
  | "event.eventName"
  | "event.eventDate"
  | "event.startTime"
  | "event.endTime"
  | "event.location"
  | "event.venue"
  | "event.eventDescription"
  | "event.invitationMessage"
  | "event.organizerContact"
  | "qrCode";

export type InvitationStatus =
  | "NOT_SENT"
  | "QUEUED"
  | "SENDING"
  | "SMTP_ACCEPTED"
  | "FAILED";

export type AttendanceStatus = "CHECKED_IN" | "NOT_CHECKED_IN";
export type RegistrationSource = "MANUAL" | "GOOGLE_FORM";

export interface Guest {
  _id: string;
  eventId: string;
  guestCode: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  institution?: string;
  position?: string;
  guestCategory?: string;
  registrationSource: RegistrationSource;
  invitationStatus: InvitationStatus;
  registrationDate?: string;
  createdAt?: string;
  updatedAt?: string;
  attendanceStatus?: AttendanceStatus;
  checkInTime?: string | null;
  deletedAt?: string | null;
}

export interface CreateGuestInput {
  eventId: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  institution?: string;
  position?: string;
  guestCategory?: string;
}

export interface GuestFilters {
  eventId?: string;
  search?: string;
  guestCategory?: string;
  registrationSource?: RegistrationSource;
  invitationStatus?: InvitationStatus;
  attendanceStatus?: AttendanceStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface Invitation {
  _id: string;
  eventId: string;
  guestId: Guest | string;
  recipientEmail: string;
  subject: string;
  status: InvitationStatus;
  providerMessageId?: string;
  attemptCount: number;
  lastError?: string;
  queuedAt?: string;
  sentAt?: string;
  createdAt?: string;
}

export interface AttendanceRecord {
  _id: string;
  eventId: EventRecord | string;
  guestId: Guest | string;
  checkInTime: string;
  checkInBy?: User | string;
  checkInMethod: "QR_CODE" | "MANUAL";
  notes?: string;
}

export interface DashboardOverview {
  eventId: string;
  totalGuests: number;
  totalAttended: number;
  totalNotCheckedIn: number;
  attendancePercentage: number;
  invitationMetrics: {
    queued: number;
    smtpAccepted: number;
    failed: number;
  };
  notCheckedInLabel: string;
}

export type InvitationCounts = Partial<Record<InvitationStatus, number>>;

export interface QrIssue {
  guest: Guest;
  token: string | null;
  imageDataUrl: string | null;
  qrTokenId: string;
  reused: boolean;
}

export interface IntegrationConfig {
  spreadsheetId: string;
  worksheetName: string;
  eventId: string;
  range: string;
  columnMapping: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    institution?: string;
    position?: string;
  };
}

export interface IntegrationLog {
  _id: string;
  action: string;
  status: string;
  message: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export interface AuditLog {
  _id: string;
  userId?: User | string;
  action: string;
  module: string;
  description?: string;
  targetId?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}
