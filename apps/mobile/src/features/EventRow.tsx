import { useRouter } from 'expo-router';
import type { EventView } from '@socialbee/shared';
import { clock } from '@/api/fmt';
import { Press, Text } from '@/ui';
import { useTheme } from '@/theme';

export type EventItem = EventView;
export const seatsLeft = (e: EventView) => e.capacity - e.going;

export function EventRow({ e }: { e: EventItem }) {
  const { c } = useTheme();
  const r = useRouter();
  const left = seatsLeft(e);
  const status =
    e.status === 'pending'
      ? 'Waiting for admin approval'
      : e.isGoing
        ? 'You are going'
        : left <= 0
          ? 'Full'
          : left <= 5
            ? `${left} seats left`
            : `${e.going} going`;
  return (
    <Press onPress={() => r.push(`/event/${e.id}`)} scale={0.985} style={{ paddingVertical: 14, paddingRight: 20 }}>
      <Text v="label" tone="ink2">
        {clock(e.startsAt)}
      </Text>
      <Text v="heading" style={{ marginTop: 3 }}>
        {e.title}
      </Text>
      <Text v="small" tone="ink2" style={{ marginTop: 3 }}>
        {e.club.name} · {e.venue}
      </Text>
      <Text v="label" style={{ marginTop: 8, color: e.status === 'pending' ? c.ink2 : e.isGoing ? c.accent : left <= 5 ? c.danger : c.ink3 }}>
        {status}
      </Text>
    </Press>
  );
}
