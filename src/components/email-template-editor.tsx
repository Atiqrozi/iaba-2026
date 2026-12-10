"use client";

import { useEffect, useRef } from "react";
import { Bold, Italic, Underline } from "lucide-react";
import type { EmailTemplateField } from "@/lib/types";

export const DEFAULT_EMAIL_SUBJECT = "Invitation: {{event.eventName}}";
export const DEFAULT_EMAIL_TEMPLATE = `<p>Dear {{guest.fullName}},</p>
<p>{{event.invitationMessage}}</p>
<p>Please save and present the QR code below to our staff at the registration desk.</p>
<p>{{qrCode}}</p>
<p>Registration No.: {{guest.guestCode}}</p>
<p><strong>Event details:</strong></p>
<p>{{event.eventName}}<br>{{event.eventDate}}<br>{{event.startTime}} - {{event.endTime}}<br>{{event.location}} {{event.venue}}</p>
<p>For further information, please contact {{event.organizerContact}}</p>`;

export const DEFAULT_EMAIL_TEMPLATE_FIELDS: EmailTemplateField[] = [
  "guest.fullName",
  "guest.guestCode",
  "event.eventName",
  "event.eventDate",
  "event.startTime",
  "event.endTime",
  "event.location",
  "event.venue",
  "event.invitationMessage",
  "event.organizerContact",
  "qrCode",
];

const fieldOptions: Array<{ key: EmailTemplateField; label: string }> = [
  { key: "guest.fullName", label: "Nama peserta" },
  { key: "guest.guestCode", label: "Nomor registrasi" },
  { key: "guest.email", label: "Email peserta" },
  { key: "guest.phoneNumber", label: "Nomor telepon" },
  { key: "guest.institution", label: "Institusi" },
  { key: "guest.position", label: "Jabatan" },
  { key: "guest.guestCategory", label: "Kategori peserta" },
  { key: "event.eventName", label: "Nama acara" },
  { key: "event.eventDate", label: "Tanggal acara" },
  { key: "event.startTime", label: "Waktu mulai" },
  { key: "event.endTime", label: "Waktu selesai" },
  { key: "event.location", label: "Lokasi" },
  { key: "event.venue", label: "Venue" },
  { key: "event.eventDescription", label: "Deskripsi acara" },
  { key: "event.invitationMessage", label: "Pesan undangan acara" },
  { key: "event.organizerContact", label: "Kontak penyelenggara" },
  { key: "qrCode", label: "QR code peserta" },
];

interface EmailTemplateEditorProps {
  value: string;
  fields: EmailTemplateField[];
  onChange: (value: string) => void;
  onFieldsChange: (fields: EmailTemplateField[]) => void;
}

export function EmailTemplateEditor({
  value,
  fields,
  onChange,
  onFieldsChange,
}: EmailTemplateEditorProps) {
  const editor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editor.current && editor.current.innerHTML !== value) {
      editor.current.innerHTML = value;
    }
  }, [value]);

  const format = (command: "bold" | "italic" | "underline") => {
    editor.current?.focus();
    document.execCommand(command);
    if (editor.current) onChange(editor.current.innerHTML);
  };

  const insertField = (field: EmailTemplateField) => {
    editor.current?.focus();
    document.execCommand("insertText", false, `{{${field}}}`);
    if (editor.current) onChange(editor.current.innerHTML);
  };

  const toggleField = (field: EmailTemplateField, checked: boolean) => {
    onFieldsChange(
      checked ? [...fields, field] : fields.filter((current) => current !== field),
    );
  };

  return (
    <section className="space-y-4 rounded-lg border border-[#e2e8f0] bg-[#f8fafd] p-4 sm:col-span-2">
      <div>
        <h3 className="text-[13px] font-semibold text-[#25344d]">Isi email undangan</h3>
        <p className="mt-1 text-[11px] leading-5 text-[#68758b]">
          Atur data yang boleh dimasukkan, lalu gunakan tombol data untuk menyisipkan token ke dalam isi email.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {fieldOptions.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2 text-[11px] text-[#44536b]">
            <input
              type="checkbox"
              checked={fields.includes(key)}
              onChange={(event) => toggleField(key, event.target.checked)}
              className="size-3.5 accent-[#2563d9]"
            />
            {label}
          </label>
        ))}
      </div>

      <div className="rounded-md border border-[#d6deea] bg-white">
        <div className="flex flex-wrap items-center gap-1 border-b border-[#e7ecf3] p-2">
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format("bold")} aria-label="Tebal" title="Tebal" className="rounded p-1.5 text-[#44536b] hover:bg-[#edf3ff]"><Bold className="size-4" /></button>
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format("italic")} aria-label="Miring" title="Miring" className="rounded p-1.5 text-[#44536b] hover:bg-[#edf3ff]"><Italic className="size-4" /></button>
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format("underline")} aria-label="Garis bawah" title="Garis bawah" className="rounded p-1.5 text-[#44536b] hover:bg-[#edf3ff]"><Underline className="size-4" /></button>
          <span className="mx-1 h-5 w-px bg-[#e2e8f0]" />
          {fieldOptions.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              disabled={!fields.includes(key)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => insertField(key)}
              className="rounded border border-[#dce4ef] bg-white px-2 py-1 text-[10px] text-[#536179] hover:border-[#9bb6e8] hover:text-[#2563d9] disabled:cursor-not-allowed disabled:opacity-40"
              title={`Sisipkan ${label}`}
            >
              {`{{${key}}}`}
            </button>
          ))}
        </div>
        <div
          ref={editor}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label="Isi template email"
          aria-multiline="true"
          onInput={(event) => onChange(event.currentTarget.innerHTML)}
          className="min-h-56 max-h-[360px] overflow-y-auto px-3 py-3 text-[13px] leading-6 text-[#25344d] outline-none empty:before:text-[#9aa5b5] empty:before:content-['Tulis_isi_email_di_sini...']"
        />
      </div>
      <p className="text-[10px] leading-4 text-[#7b879a]">
        Data yang tidak dicentang akan dihilangkan dari email. QR code dimasukkan sebagai gambar unik untuk setiap peserta.
      </p>
    </section>
  );
}
