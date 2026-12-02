import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Text } from '@/ui';
import { useTheme } from '@/theme';

// The preview is the real spine layout the Events tab uses, at rest.
const preview = [
  { day: 'Today', date: '2', time: '5:00 pm', title: 'Line-follower workshop', meta: 'Robotics Club · Block C, Lab 2' },
  { day: 'Tomorrow', date: '3', time: '6:00 pm', title: 'Poster critique night', meta: 'Design Collective · Design Studio' },
];

export default function Welcome() {
  const r = useRouter();
  const { c } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1, paddingTop: top + 28, paddingBottom: bottom + 24, paddingHorizontal: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accent }} />
        <Text v="subhead">SocialBee</Text>
      </View>
      <Text v="title" style={{ fontSize: 40, lineHeight: 42, letterSpacing: -1.2, marginTop: 36 }}>
        What’s on at college, without the group chats.
      </Text>
      <Text tone="ink2" style={{ marginTop: 14 }}>
        Events, notices and posts from your clubs, for verified students only.
      </Text>

      <View style={{ marginTop: 36, flex: 1 }}>
        {preview.map((p, i) => (
          <View key={p.day} style={{ flexDirection: 'row' }}>
            <View style={{ width: 64, alignItems: 'flex-start' }}>
              <Text v="caption" tone="ink3">
                {p.day}
              </Text>
              <Text style={{ fontFamily: 'BricolageGrotesque_600SemiBold', fontSize: 30, lineHeight: 34, letterSpacing: -0.8 }}>{p.date}</Text>
            </View>
            <View style={{ flex: 1, paddingBottom: 18, paddingLeft: 16, borderLeftWidth: 1, borderLeftColor: c.line, opacity: i ? 0.55 : 1 }}>
              <Text v="label" tone="ink2">
                {p.time}
              </Text>
              <Text v="heading" style={{ marginTop: 2 }}>
                {p.title}
              </Text>
              <Text v="small" tone="ink2" style={{ marginTop: 2 }}>
                {p.meta}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={{ gap: 12, marginTop: 24 }}>
        <Button full label="Sign up with college email" onPress={() => r.push('/signup')} />
        <Button full kind="ghost" label="I already have an account" onPress={() => r.push('/login')} />
      </View>
    </ScrollView>
  );
}
