import { FlatList, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useClubs, useEvents, useFeed, useFollow } from '@/api/hooks';
import { EventRow } from '@/features/EventRow';
import { PostItem } from '@/features/PostItem';
import { Avatar, Button, Header, Text } from '@/ui';
import { useTheme } from '@/theme';

export default function Club() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const club = useClubs().data?.find((x) => x.id === id);
  const posts = (useFeed().data ?? []).filter((p) => p.club?.id === id);
  const events = (useEvents().data ?? []).filter((e) => e.club.id === id);
  const follow = useFollow();
  if (!club) return <Header back />;
  return (
    <View style={{ flex: 1 }}>
      <Header back />
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostItem post={item} />}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
            <Avatar id={club.id} name={club.name} club size={72} />
            <Text v="title" style={{ marginTop: 16 }}>
              {club.name}
            </Text>
            <Text tone="ink2" style={{ marginTop: 4 }}>
              {club.tagline}
            </Text>
            <Text v="small" style={{ marginTop: 12 }}>
              {club.about}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                marginTop: 16,
              }}
            >
              <Button
                small
                kind={club.following ? 'outline' : 'primary'}
                label={club.following ? 'Following' : 'Follow'}
                onPress={() => follow.mutate({ id: club.id, on: !club.following })}
              />
              <Text v="label" tone="ink3">
                {club.followers} followers
              </Text>
            </View>
            {events.length > 0 && (
              <Text v="subhead" style={{ marginTop: 28 }}>
                Upcoming
              </Text>
            )}
            {events.map((e) => (
              <EventRow key={e.id} e={e} />
            ))}
            <View style={{ height: 1, backgroundColor: c.line, marginTop: 8 }} />
          </View>
        }
        ListEmptyComponent={
          <Text tone="ink2" style={{ padding: 20 }}>
            No posts from this club yet.
          </Text>
        }
      />
    </View>
  );
}
