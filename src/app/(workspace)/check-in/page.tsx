"use client";

import { useEvent } from "@/lib/event-context";
import { useAuth } from "@/lib/auth";
import { EmptyState, LoadingState } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { CheckinScanner } from "@/components/checkin-scanner";
import { Card } from "@/components/ui/card";

export default function CheckInPage() {
  const { selectedEvent, selectedEventId, loading } = useEvent();
  const { user } = useAuth();

  return (
    <div>
      <PageHeading
        title="Check-in Peserta"
        description="Scan QR Code peserta untuk melakukan check-in."
      />
      {loading ? (
        <LoadingState />
      ) : !selectedEvent ? (
        <Card className="border-[#e5ebf4] shadow-none">
          <EmptyState icon="calendar" title="Pilih acara terlebih dahulu" description="Pemindaian QR membutuhkan acara yang aktif." />
        </Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#dce7f8] bg-[#edf4ff] px-3.5 py-2.5">
            <p className="text-[10px] text-[#597092]">Check-in untuk acara</p>
            <p className="text-[11px] font-semibold text-[#2d4d7b]">{selectedEvent.eventName}</p>
          </div>
          <CheckinScanner eventId={selectedEventId} canManualCheckIn={Boolean(user)} />
        </>
      )}
    </div>
  );
}
