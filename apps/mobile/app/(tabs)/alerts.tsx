import { FlatList, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/api';
import { useNotifications } from '@/api/hooks';
import { timeAgo } from '@/api/fmt';
import { Header, Icon, Press, Text, type IconName } from '@/ui';
import { radius, useTheme } from '@/theme';

const icons: Record<string, IconName> = {
  like: 'heart',
  comment: 'message-circle',
  event_reminder: 'clock',
  role_approved: 'check-circle',
  notice: 'paperclip',
};

export default function Alerts() {
  const { c } = useTheme();
  const r = useRouter();
  const q = useNotifications();
  const qc = useQueryClient();
  // Opening the tab counts as reading: clear the badge after the list has loaded once.
  useFocusEffect(
    useCallback(
      () => () => {
        api
          .markRead()
          .then(() => qc.invalidateQueries({ queryKey: ['notifications'] }))
          .catch(() => {});
      },
      [qc],
    ),
  );
  return (
    <View style={{ flex: 1 }}>
      <Header title="Alerts" />
      <FlatList
        data={q.data}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item: n }) => (
          <Press
            onPress={() => r.push(n.targetPath as never)}
            style={{ flexDirection: 'row', gap: 14, paddingHorizontal: 20, paddingVertical: 14, alignItems: 'flex-start' }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: radius.pill,
                backgroundColor: n.read ? c.field : c.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={icons[n.kind]} size={18} color={n.read ? c.ink2 : c.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: n.read ? 'Figtree_400Regular' : 'Figtree_600SemiBold' }}>{n.text}</Text>
              <Text v="caption" tone="ink3" style={{ marginTop: 2 }}>
                {timeAgo(n.createdAt)} ago
              </Text>
            </View>
          </Press>
        )}
        ListEmptyComponent={
          q.isLoading ? undefined : (
            <View style={{ padding: 32, gap: 8 }}>
              <Text v="heading">You’re all caught up</Text>
              <Text tone="ink2">Likes, replies and event reminders will land here.</Text>
            </View>
          )
        }
      />
    </View>
  );
}
