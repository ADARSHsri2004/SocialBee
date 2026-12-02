import { FlatList, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/api/auth';
import { useFollowUser, useProfile, useUserPosts } from '@/api/hooks';
import { PostItem } from '@/features/PostItem';
import { Avatar, Button, Header, Text } from '@/ui';

const roleLabel = { student: 'Student', club_lead: 'Club lead', admin: 'College admin' } as const;

export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const profile = useProfile(id);
  const posts = useUserPosts(id);
  const follow = useFollowUser(id);
  const u = profile.data;
  if (!u)
    return (
      <View style={{ flex: 1 }}>
        <Header back />
        {profile.isError ? (
          <Text tone="ink2" style={{ padding: 20 }}>
            This profile isn’t available.
          </Text>
        ) : null}
      </View>
    );
  return (
    <View style={{ flex: 1 }}>
      <Header back />
      <FlatList
        data={posts.data}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostItem post={item} />}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 20, paddingBottom: 12, gap: 4 }}>
            <Avatar id={u.id} name={u.name} size={72} />
            <Text v="title" style={{ marginTop: 12 }}>
              {u.name}
            </Text>
            <Text tone="ink2">
              {u.department} · Year {u.year}
            </Text>
            <Text v="caption" tone="ink3">
              {roleLabel[u.role]}
            </Text>
            {user?.id !== u.id && (
              <View style={{ marginTop: 12 }}>
                <Button
                  small
                  kind={u.following ? 'outline' : 'primary'}
                  label={u.following ? 'Following' : 'Follow'}
                  onPress={() => follow.mutate(!u.following)}
                />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <Text tone="ink2" style={{ padding: 20 }}>
            No posts yet.
          </Text>
        }
      />
    </View>
  );
}
