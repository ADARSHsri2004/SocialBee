import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Calendar from 'expo-calendar';
import * as Haptics from 'expo-haptics';
import { useEvent, useRsvp } from '@/api/hooks';
import { clock } from '@/api/fmt';
import { seatsLeft } from '@/features/EventRow';
import { Avatar, Button, Cover, Header, Icon, Press, Sheet, Text } from '@/ui';
import { useAttendees } from '@/api/hooks';
import { useTheme } from '@/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const r = useRouter();
  const { bottom } = useSafeAreaInsets();
  const q = useEvent(id);
  const e = q.data;
  const rsvp = useRsvp();
  const [msg, setMsg] = useState('');
  const [who, setWho] = useState(false);
  const attendees = useAttendees(id).data;
  const people = attendees?.people ?? [];
  if (!e)
    return (
      <View style={{ flex: 1 }}>
        <Header back />
        {q.isError ? (
          <Text tone="ink2" style={{ padding: 20 }}>
            This event isn’t available.
          </Text>
        ) : null}
      </View>
    );
  const club = e.club;
  const left = seatsLeft(e);
  const full = left <= 0 && !e.isGoing;

  const toggle = () => {
    setMsg('');
    rsvp.mutate(
      { id, on: !e.isGoing },
      {
        onSuccess: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
        onError: (er) => setMsg(er.message),
      },
    );
  };
  const addToCalendar = async () => {
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== 'granted') return setMsg('Allow calendar access in Settings to add this event.');
      const cal = await Calendar.getDefaultCalendarAsync();
      await Calendar.createEventAsync(cal.id, {
        title: e.title,
        location: e.venue,
        notes: e.description,
        startDate: new Date(e.startsAt),
        endDate: new Date(e.endsAt),
      });
      setMsg('Added to your calendar.');
    } catch {
      setMsg('Couldn’t add this to your calendar. Try again.');
    }
  };
  return (
    <View style={{ flex: 1 }}>
      <Header back />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}>
        <Cover tone={e.tone} date={new Date(e.startsAt)} height={190} />
        <Text v="title" style={{ marginTop: 20 }}>
          {e.title}
        </Text>
        <Press
          onPress={() => r.push(`/club/${club.id}`)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginTop: 14,
          }}
        >
          <Avatar id={club.id} name={club.name} club size={32} />
          <Text v="subhead">{club.name}</Text>
        </Press>

        <View style={{ gap: 14, marginTop: 24 }}>
          <Row icon="clock" text={`${clock(e.startsAt)} – ${clock(e.endsAt)}`} />
          <Row icon="map-pin" text={e.venue} />
          <Row
            icon="users"
            text={full ? `Full · ${e.capacity} of ${e.capacity}` : `${e.going} of ${e.capacity} going · ${left} left`}
            danger={left > 0 && left <= 5}
          />
        </View>

        <Text style={{ marginTop: 24 }}>{e.description}</Text>

        <Press onPress={() => setWho(true)} accessibilityLabel="See who is going" style={{ flexDirection: 'row', marginTop: 24, alignItems: 'center' }}>
          {people.slice(0, 5).map((u, i) => (
            <View
              key={u.id}
              style={{
                marginLeft: i ? -8 : 0,
                borderWidth: 2,
                borderColor: c.bg,
                borderRadius: 20,
              }}
            >
              <Avatar id={u.id} name={u.name} size={32} />
            </View>
          ))}
          <Text v="small" tone="ink2" style={{ marginLeft: 12 }}>
            {e.going} students going
          </Text>
        </Press>
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: 16,
          paddingBottom: 16 + bottom,
          backgroundColor: c.bg,
          borderTopWidth: 1,
          borderTopColor: c.line,
          gap: 8,
        }}
      >
        {!!msg && (
          <Text v="small" tone={msg.startsWith('Added') ? 'accent' : 'danger'} style={{ textAlign: 'center' }}>
            {msg}
          </Text>
        )}
        {e.status === 'pending' ? (
          <Text tone="ink2" style={{ textAlign: 'center' }}>
            Waiting for admin approval. Only you can see this event until then.
          </Text>
        ) : e.isGoing ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button full kind="tonal" icon="calendar" label="Add to calendar" onPress={addToCalendar} />
            </View>
            <Button kind="outline" label="Cancel RSVP" loading={rsvp.isPending} onPress={toggle} />
          </View>
        ) : (
          <Button full label={full ? 'Event is full' : 'RSVP'} disabled={full} loading={rsvp.isPending} onPress={toggle} />
        )}
      </View>
      <Sheet open={who} onClose={() => setWho(false)}>
        <Text v="heading" style={{ marginBottom: 8 }}>
          {e.going} going
        </Text>
        {people.map((u) => (
          <Press
            key={u.id}
            onPress={() => {
              setWho(false);
              r.push(`/user/${u.id}`);
            }}
            style={{
              flexDirection: 'row',
              gap: 12,
              alignItems: 'center',
              minHeight: 56,
            }}
          >
            <Avatar id={u.id} name={u.name} />
            <View>
              <Text v="subhead">{u.name}</Text>
              <Text v="caption" tone="ink3">
                {u.department}
              </Text>
            </View>
          </Press>
        ))}
        {(attendees?.total ?? 0) > people.length && (
          <Text v="small" tone="ink2" style={{ marginTop: 8 }}>
            and {(attendees?.total ?? 0) - people.length} more
          </Text>
        )}
      </Sheet>
    </View>
  );
}

const Row = ({ icon, text, danger }: { icon: 'clock' | 'map-pin' | 'users'; text: string; danger?: boolean }) => {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
      <Icon name={icon} size={20} color={c.ink2} />
      <Text style={{ flex: 1, color: danger ? c.danger : c.ink }}>{text}</Text>
    </View>
  );
};
