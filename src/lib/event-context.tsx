"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, saveSelectedEvent, selectedEventFromStorage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { EventRecord } from "@/lib/types";

interface EventContextValue {
  events: EventRecord[];
  selectedEvent: EventRecord | null;
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  refreshEvents: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

const EventContext = createContext<EventContextValue | null>(null);

export function EventProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [selectedEventId, setSelectedEventIdState] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshEvents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<EventRecord[]>("/events");
      setEvents(data);
      setSelectedEventIdState((current) => {
        const selected = data.some((event) => event._id === current)
          ? current
          : selectedEventFromStorage(data);
        if (selected) saveSelectedEvent(selected);
        return selected;
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat acara.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => void refreshEvents(), 0);
    return () => window.clearTimeout(timer);
  }, [user, refreshEvents]);

  const setSelectedEventId = useCallback((id: string) => {
    setSelectedEventIdState(id);
    saveSelectedEvent(id);
  }, []);

  const selectedEvent = events.find((event) => event._id === selectedEventId) ?? null;
  const value = useMemo(
    () => ({
      events,
      selectedEvent,
      selectedEventId,
      setSelectedEventId,
      refreshEvents,
      loading,
      error,
    }),
    [events, selectedEvent, selectedEventId, setSelectedEventId, refreshEvents, loading, error],
  );

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}

export function useEvent() {
  const context = useContext(EventContext);
  if (!context) throw new Error("useEvent must be used within EventProvider");
  return context;
}
