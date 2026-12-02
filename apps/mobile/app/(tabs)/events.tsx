import { useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';
import { useEvents } from '@/api/hooks';
import { dayKey, dayLabel } from '@/api/fmt';
import { EventRow, type EventItem } from '@/features/EventRow';
import { Chip, Header, Text } from '@/ui';
import { useTheme } from '@/theme';

// Signature: a date spine. Each day is a fixed-width numeral gutter with a hairline running down to its events.
export default function Events() {
  const { c } = useTheme();
  const [mine, setMine] = useState(false);
  const q = useEvents();
  const sections = useMemo(() => {
    const m = new Map<string, EventItem[]>();
    for (const e of q.data ?? []) if (!mine || e.isGoing) m.set(dayKey(e.startsAt), [...(m.get(dayKey(e.startsAt)) ?? []), e]);
    return [...m.values()].map((data) => ({ data }));
  }, [q.data, mine]);
  return (
    <View style={{ flex: 1 }}>
      <Header title="Events" />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingBottom: 8 }}>
        <Chip label="Upcoming" on={!mine} onPress={() => setMine(false)} />
        <Chip label="I’m going" on={mine} onPress={() => setMine(true)} />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}
        renderSectionHeader={() => null}
        renderItem={({ item, index, section }) => {
          const d = new Date(item.startsAt);
          const first = index === 0;
          return (
            <View style={{ flexDirection: 'row' }}>
              <View style={{ width: 72, paddingTop: first ? 14 : 0 }}>
                {first && (
                  <>
                    <Text v="caption" tone="ink3">
                      {dayLabel(item.startsAt)}
                    </Text>
                    <Text style={{ fontFamily: 'BricolageGrotesque_600SemiBold', fontSize: 32, lineHeight: 36, letterSpacing: -1 }}>{d.getDate()}</Text>
                    <Text v="caption" tone="ink3">
                      {d.toLocaleDateString('en-IN', { month: 'short' })}
                    </Text>
                  </>
                )}
              </View>
              <View
                style={{ flex: 1, paddingLeft: 16, borderLeftWidth: 1, borderLeftColor: c.line, paddingBottom: index === section.data.length - 1 ? 10 : 0 }}
              >
                <EventRow e={item} />
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          q.isLoading ? undefined : (
            <View style={{ paddingVertical: 48, gap: 8 }}>
              <Text v="heading">{mine ? 'No RSVPs yet' : 'No events coming up'}</Text>
              <Text tone="ink2">{mine ? 'Events you join will show up here, in order.' : 'Clubs post new events through the week. Check back soon.'}</Text>
            </View>
          )
        }
      />
    </View>
  );
}
