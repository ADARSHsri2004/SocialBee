import { View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifications } from '@/api/hooks';
import { Icon, Press, Text, type IconName } from '@/ui';
import { radius, useTheme } from '@/theme';

type TB = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];
const tabs: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Home', icon: 'home' },
  events: { label: 'Events', icon: 'calendar' },
  alerts: { label: 'Alerts', icon: 'bell' },
  me: { label: 'You', icon: 'user' },
};

// Material 3 navigation bar: tonal indicator pill behind the active icon, labels always shown.
function TabBar({ state, navigateToTab }: TB) {
  const { c } = useTheme();
  const r = useRouter();
  const { bottom } = useSafeAreaInsets();
  const unread = (useNotifications().data ?? []).filter((n) => !n.read).length;
  const active = state.routes[state.index].name;
  return (
    <View>
      {(active === 'index' || active === 'events') && (
        <Press
          onPress={() => r.push('/compose')}
          accessibilityLabel="New post"
          style={{
            position: 'absolute',
            right: 20,
            bottom: 84 + bottom,
            width: 56,
            height: 56,
            borderRadius: 18,
            backgroundColor: c.accent,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <Icon name="plus" size={26} color={c.onAccent} />
        </Press>
      )}
      <View style={{ flexDirection: 'row', backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.line, paddingBottom: bottom, paddingTop: 8 }}>
        {state.routes.map((rt, i) => {
          const t = tabs[rt.name];
          const on = state.index === i;
          return (
            <Press
              key={rt.key}
              ripple={false}
              scale={0.94}
              accessibilityLabel={t.label}
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (!on) navigateToTab(rt.key);
              }}
              style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 56 }}
            >
              <View
                style={{
                  width: 62,
                  height: 30,
                  borderRadius: radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? c.accentSoft : 'transparent',
                }}
              >
                <Icon name={t.icon} size={22} color={on ? c.accent : c.ink2} />
                {rt.name === 'alerts' && unread > 0 && (
                  <View style={{ position: 'absolute', top: 3, right: 17, width: 8, height: 8, borderRadius: 4, backgroundColor: c.danger }} />
                )}
              </View>
              <Text v="label" style={{ color: on ? c.ink : c.ink2, fontSize: 12 }}>
                {t.label}
              </Text>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="events" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
