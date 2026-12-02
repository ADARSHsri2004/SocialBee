import { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { PostCategory } from '@socialbee/shared';
import { useFeed } from '@/api/hooks';
import { categoryLabel } from '@/api/labels';
import { NoticeBlock, PostItem } from '@/features/PostItem';
import { Button, Chip, Header, IconButton, Text } from '@/ui';
import { useTheme } from '@/theme';

type Filter = PostCategory | 'following' | undefined;
const filters: { key: Filter; label: string }[] = [
  { key: undefined, label: 'All' },
  { key: 'following', label: 'Following' },
  ...(['academic', 'clubs', 'placements', 'lost_found'] as const).map((k) => ({ key: k as Filter, label: categoryLabel[k] })),
];

export default function Home() {
  const r = useRouter();
  const { c } = useTheme();
  const [f, setF] = useState<Filter>(undefined);
  const q = useFeed(f);
  const notice = q.data?.find((p) => p.official);
  const rest = q.data?.filter((p) => p !== notice) ?? [];
  return (
    <View style={{ flex: 1 }}>
      <Header title="SocialBee" right={<IconButton name="search" label="Search" onPress={() => r.push('/search')} />} />
      <FlatList
        data={rest}
        keyExtractor={(p) => p.id}
        refreshControl={
          <RefreshControl
            refreshing={q.isRefetching && !q.isLoading}
            onRefresh={() => {
              q.refetch();
            }}
            tintColor={c.accent}
            colors={[c.accent]}
          />
        }
        ListHeaderComponent={
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 12 }}>
              {filters.map((x) => (
                <Chip key={x.label} label={x.label} on={f === x.key} onPress={() => setF(x.key)} />
              ))}
            </ScrollView>
            {notice && <NoticeBlock post={notice} />}
          </View>
        }
        renderItem={({ item }) => <PostItem post={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.line, marginLeft: 72, marginTop: 12 }} />}
        contentContainerStyle={{ paddingBottom: 140 }}
        ListEmptyComponent={
          q.isLoading ? (
            <Skeleton />
          ) : q.isError ? (
            <View style={{ padding: 32, gap: 12 }}>
              <Text v="heading">Couldn’t load your feed</Text>
              <Text tone="ink2">Check your connection and try again.</Text>
              <Button kind="tonal" label="Try again" onPress={() => q.refetch()} />
            </View>
          ) : (
            <View style={{ padding: 32, gap: 8 }}>
              <Text v="heading">Nothing here yet</Text>
              <Text tone="ink2">Follow a club or switch to All to see more.</Text>
            </View>
          )
        }
      />
    </View>
  );
}

function Skeleton() {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, gap: 28, paddingTop: 12 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.field }} />
          <View style={{ flex: 1, gap: 8 }}>
            <View style={{ height: 12, width: '40%', borderRadius: 6, backgroundColor: c.field }} />
            <View style={{ height: 12, borderRadius: 6, backgroundColor: c.field }} />
            <View style={{ height: 12, width: '75%', borderRadius: 6, backgroundColor: c.field }} />
          </View>
        </View>
      ))}
    </View>
  );
}
