import { View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import type { PostView } from '@socialbee/shared';
import { categoryLabel } from '@/api/labels';
import { useLike } from '@/api/hooks';
import { timeAgo } from '@/api/fmt';
import { Avatar, Icon, Press, Text } from '@/ui';
import { radius, useTheme } from '@/theme';

type Item = PostView;

export function LikeButton({ post }: { post: Item }) {
  const { c } = useTheme();
  const like = useLike();
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const on = () => {
    s.value = withSequence(withTiming(1.25, { duration: 110 }), withTiming(1, { duration: 160 }));
    like.mutate({ id: post.id, on: !post.liked });
  };
  const col = post.liked ? c.accent : c.ink2;
  return (
    <Press
      onPress={on}
      ripple={false}
      accessibilityLabel={post.liked ? 'Unlike' : 'Like'}
      style={{ minHeight: 44, minWidth: 48, flexDirection: 'row', alignItems: 'center', gap: 6 }}
    >
      <Animated.View style={a}>
        <Icon name="heart" size={20} color={col} />
      </Animated.View>
      <Text v="label" style={{ color: col }}>
        {post.likes}
      </Text>
    </Press>
  );
}

export function PostItem({ post, detail }: { post: Item; detail?: boolean }) {
  const { c } = useTheme();
  const r = useRouter();
  const { author, club } = post;
  const name = club?.name ?? author.name;
  return (
    <Press
      ripple={!detail}
      scale={1}
      onPress={detail ? undefined : () => r.push(`/post/${post.id}`)}
      accessibilityRole={detail ? 'none' : 'button'}
      style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4, flexDirection: 'row', gap: 12 }}
    >
      <Press ripple={false} scale={0.92} onPress={() => r.push(club ? `/club/${club.id}` : `/user/${author.id}`)} accessibilityLabel={`Open ${name}`}>
        <Avatar id={club?.id ?? author.id} name={name} club={!!club} />
      </Press>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text v="subhead" numberOfLines={1} style={{ flexShrink: 1 }}>
            {name}
          </Text>
          <Text v="caption" tone="ink3">
            {timeAgo(post.createdAt)}
          </Text>
        </View>
        <Text v="caption" tone="ink3" style={{ marginTop: 1 }}>
          {club ? `${author.name} · ` : `${author.department} · `}
          {categoryLabel[post.category]}
        </Text>
        <Text style={{ marginTop: 8 }}>{post.body}</Text>
        {post.image ? (
          <Image
            source={post.image}
            accessibilityLabel="Attached photo"
            style={{ marginTop: 12, height: 200, borderRadius: radius.md, backgroundColor: c.field }}
            contentFit="cover"
          />
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, marginLeft: -4 }}>
          <LikeButton post={post} />
          <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="message-circle" size={20} color={c.ink2} />
            <Text v="label" tone="ink2">
              {post.comments}
            </Text>
          </View>
        </View>
      </View>
    </Press>
  );
}

// Official notices invert the palette instead of adding a second colour, so they cannot be mistaken for peer posts.
export function NoticeBlock({ post }: { post: Item }) {
  const { c } = useTheme();
  const r = useRouter();
  return (
    <Press
      onPress={() => r.push(`/post/${post.id}`)}
      style={{ marginHorizontal: 20, marginTop: 4, marginBottom: 8, padding: 18, borderRadius: radius.lg, backgroundColor: c.notice }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="paperclip" size={16} color={c.onNotice} />
        <Text v="label" tone="onNotice">
          Official notice · {timeAgo(post.createdAt)}
        </Text>
      </View>
      <Text v="heading" tone="onNotice" style={{ marginTop: 10 }} numberOfLines={4}>
        {post.body}
      </Text>
    </Press>
  );
}
