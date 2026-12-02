import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSearch } from '@/api/hooks';
import { Avatar, Header, Icon, Press, Text } from '@/ui';
import { fonts, radius, useTheme } from '@/theme';

export default function Search() {
  const { c } = useTheme();
  const r = useRouter();
  const [q, setQ] = useState('');
  const res = useSearch(q);
  const d = res.data;
  const none = q.trim().length > 1 && d && !d.posts.length && !d.events.length && !d.clubs.length;
  return (
    <View style={{ flex: 1 }}>
      <Header back />
      <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
        <TextInput
          autoFocus
          value={q}
          onChangeText={setQ}
          placeholder="Search posts, events, clubs"
          placeholderTextColor={c.ink3}
          accessibilityLabel="Search"
          cursorColor={c.accent}
          returnKeyType="search"
          style={{
            minHeight: 52,
            borderRadius: radius.pill,
            paddingHorizontal: 20,
            backgroundColor: c.field,
            color: c.ink,
            fontFamily: fonts.body,
            fontSize: 16,
          }}
        />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        {d?.clubs.map((cl) => (
          <Press
            key={cl.id}
            onPress={() => r.push(`/club/${cl.id}`)}
            style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 }}
          >
            <Avatar id={cl.id} name={cl.name} club />
            <View>
              <Text v="subhead">{cl.name}</Text>
              <Text v="caption" tone="ink3">
                Club
              </Text>
            </View>
          </Press>
        ))}
        {d?.events.map((e) => (
          <Press
            key={e.id}
            onPress={() => r.push(`/event/${e.id}`)}
            style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}
          >
            <Icon name="calendar" size={20} color={c.ink2} />
            <View style={{ flex: 1 }}>
              <Text v="subhead">{e.title}</Text>
              <Text v="caption" tone="ink3">
                Event · {e.venue}
              </Text>
            </View>
          </Press>
        ))}
        {d?.posts.map((p) => (
          <Press key={p.id} onPress={() => r.push(`/post/${p.id}`)} style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
            <Text v="caption" tone="ink3">
              {p.author.name}
            </Text>
            <Text numberOfLines={2}>{p.body}</Text>
          </Press>
        ))}
        {none && (
          <View style={{ padding: 20, gap: 6 }}>
            <Text v="heading">No matches for “{q}”</Text>
            <Text tone="ink2">Try a club name or a shorter keyword.</Text>
          </View>
        )}
        {!q && (
          <Text tone="ink3" style={{ padding: 20 }}>
            Search by keyword across posts, events and clubs.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}
