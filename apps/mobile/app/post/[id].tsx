import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReportReason } from '@socialbee/shared';
import { api } from '@/api/api';
import { useComments, usePost } from '@/api/hooks';
import { timeAgo } from '@/api/fmt';
import { PostItem } from '@/features/PostItem';
import { Avatar, Button, Header, IconButton, Press, Sheet, Text } from '@/ui';
import { fonts, radius, useTheme } from '@/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const reasons: [ReportReason, string][] = [
  ['spam', 'Spam or advertising'],
  ['harassment', 'Harassment or bullying'],
  ['misinformation', 'False information'],
  ['other', 'Something else'],
];

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const qc = useQueryClient();
  const post = usePost(id);
  const comments = useComments(id);
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const [reported, setReported] = useState(false);
  const add = useMutation({
    mutationFn: (b: string) => api.addComment(id, b),
    onSuccess: () => {
      setText('');
      qc.invalidateQueries({ queryKey: ['comments', id] });
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });
  const report = useMutation({
    mutationFn: (r: ReportReason) => api.report(id, r),
    onSuccess: () => {
      setMenu(false);
      setReported(true);
    },
  });
  if (!post.isLoading && !post.data)
    return (
      <View style={{ flex: 1 }}>
        <Header back />
        <View style={{ padding: 24, gap: 8 }}>
          <Text v="heading">This post isn’t available</Text>
          <Text tone="ink2">It may have been removed by an admin.</Text>
        </View>
      </View>
    );
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Header back title="Post" right={<IconButton name="more-horizontal" label="More" onPress={() => setMenu(true)} />} />
      <FlatList
        data={comments.data}
        keyExtractor={(m) => m.id}
        ListHeaderComponent={
          post.data ? (
            <View>
              <PostItem post={post.data} detail />
              <View style={{ height: 1, backgroundColor: c.line, marginTop: 8 }} />
              {reported && (
                <Text v="small" tone="ink2" style={{ padding: 20 }}>
                  Thanks, we’ve sent this to the admins to review.
                </Text>
              )}
            </View>
          ) : undefined
        }
        renderItem={({ item: m }) => {
          const u = m.author;
          return (
            <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 14 }}>
              <Avatar id={u.id} name={u.name} size={32} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'baseline' }}>
                  <Text v="label">{u.name}</Text>
                  <Text v="caption" tone="ink3">
                    {timeAgo(m.createdAt)}
                  </Text>
                </View>
                <Text v="small" style={{ marginTop: 2 }}>
                  {m.body}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          comments.isLoading ? undefined : (
            <Text tone="ink2" style={{ padding: 20 }}>
              No comments yet. Start the conversation.
            </Text>
          )
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 8 + bottom,
          borderTopWidth: 1,
          borderTopColor: c.line,
          backgroundColor: c.bg,
        }}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Add a comment"
          placeholderTextColor={c.ink3}
          accessibilityLabel="Add a comment"
          cursorColor={c.accent}
          maxLength={500}
          style={{
            flex: 1,
            minHeight: 48,
            borderRadius: radius.pill,
            paddingHorizontal: 18,
            backgroundColor: c.field,
            color: c.ink,
            fontFamily: fonts.body,
            fontSize: 15,
          }}
        />
        <Button small label="Post" disabled={!text.trim()} loading={add.isPending} onPress={() => add.mutate(text.trim())} />
      </View>
      <Sheet open={menu} onClose={() => setMenu(false)}>
        <Text v="heading" style={{ marginBottom: 4 }}>
          Why are you reporting this?
        </Text>
        <Text tone="ink2" style={{ marginBottom: 12 }}>
          Admins will review it. The author won’t see who reported it.
        </Text>
        {reasons.map(([k, label]) => (
          <Press
            key={k}
            onPress={() => report.mutate(k)}
            disabled={report.isPending}
            style={{ minHeight: 52, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: c.line }}
          >
            <Text v="subhead">{label}</Text>
          </Press>
        ))}
        <Button full kind="ghost" label="Cancel" onPress={() => setMenu(false)} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}
