"use client";

/**
 * useReminders
 *
 * Fix applied:
 * - activeHours is an object {start, end}. Passing it directly as a useEffect
 *   dependency causes re-runs on every render because each render creates a new
 *   object reference even if the values haven't changed.
 * - Fix: stringify activeHours in the dependency array so the effect only
 *   re-fires when the actual start/end strings change.
 * - Also: don't attempt to schedule anything until the component is mounted
 *   (browser-only API).
 */

import { useEffect, useRef } from "react";
import { ActiveHours } from "../types";
import { NotificationService } from "../services/NotificationService";

export function useReminders(
  intervalMin: number,
  enabled: boolean,
  activeHours: ActiveHours
) {
  const cleanupRef = useRef<(() => void) | null>(null);

  // Stringify so the effect dependency is a stable primitive
  const activeHoursKey = `${activeHours.start}|${activeHours.end}`;

  useEffect(() => {
    // Clear previous scheduler before setting up a new one
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }

    if (!enabled || intervalMin <= 0) return;

    // Reconstruct activeHours from the key so we always use the latest value
    const [start, end] = activeHoursKey.split("|");
    const hours: ActiveHours = { start, end };

    cleanupRef.current = NotificationService.scheduleReminders(
      intervalMin,
      hours,
      () => {} // notification is sent inside NotificationService
    );

    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  // activeHoursKey replaces the activeHours object in the dep array
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMin, enabled, activeHoursKey]);
}
