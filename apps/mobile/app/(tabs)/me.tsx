import { useCallback, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/api';
import { useAuth } from '@/api/auth';
import { useClubs, useFollow, useOverview, useRoleRequest } from '@/api/hooks';
import { Avatar, Button, Chip, Header, Icon, Press, Sheet, Text } from '@/ui';
import { fonts, radius, useTheme } from '@/theme';

const roleLabel = { student: 'Student', club_lead: 'Club lead', admin: 'Admin' } as const;

export default function Me() {
  const { user, signOut, reload } = useAuth();
  const { c } = useTheme();
  const r = useRouter();
  const qc = useQueryClient();
  const clubs = useClubs();
  const follow = useFollow();
  const pending = useRoleRequest().data;
  const queue = useOverview(user?.role === 'admin');
  const [sheet, setSheet] = useState(false);
  const [clubId, setClubId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  // A role can change while the app is open (an admin approves a request), so re-read it whenever this tab is shown.
  useFocusEffect(
    useCallback(() => {
      reload().catch(() => {});
      qc.invalidateQueries({ queryKey: ['roleRequest'] });
    }, [reload, qc]),
  );
  const send = useMutation({
    mutationFn: () => api.requestRole(clubId ?? clubs.data![0].id, note.trim()),
    onSuccess: () => {
      setSheet(false);
      setNote('');
      setError('');
      qc.invalidateQueries({ queryKey: ['roleRequest'] });
    },
    onError: (e) => setError(e.message),
  });
  if (!user) return null;
  const open = queue.data ? queue.data.roleRequests.length + queue.data.events.length + queue.data.reports.length : 0;
  return (
    <View style={{ flex: 1 }}>
      <Header title="You" />
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8, flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <Avatar id={user.id} name={user.name} size={64} />
          <View style={{ flex: 1 }}>
            <Text v="heading">{user.name}</Text>
            <Text v="small" tone="ink2">
              {user.department} · Year {user.year}
            </Text>
            <Text v="caption" tone="ink3" style={{ marginTop: 2 }}>
              {roleLabel[user.role]}
              {user.ledClubs.length ? ` · ${user.ledClubs.map((x) => x.name).join(', ')}` : ''}
            </Text>
          </View>
        </View>

        {user.role === 'admin' && (
          <Press
            onPress={() => r.push('/admin')}
            style={{
              marginHorizontal: 20,
              marginTop: 24,
              padding: 16,
              borderRadius: radius.md,
              backgroundColor: c.accentSoft,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <Icon name="shield" color={c.accent} />
            <View style={{ flex: 1 }}>
              <Text v="subhead">Admin tools</Text>
              <Text v="caption" tone="ink2">
                {open ? `${open} waiting for review` : 'Nothing waiting'}
              </Text>
            </View>
            <Icon name="chevron-right" color={c.accent} />
          </Press>
        )}

        <Text v="subhead" style={{ paddingHorizontal: 20, marginTop: 28, marginBottom: 4 }}>
          Clubs
        </Text>
        {clubs.data?.map((cl) => (
          <Press
            key={cl.id}
            onPress={() => r.push(`/club/${cl.id}`)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 10 }}
          >
            <Avatar id={cl.id} name={cl.name} club />
            <View style={{ flex: 1 }}>
              <Text v="subhead">{cl.name}</Text>
              <Text v="caption" tone="ink3">
                {cl.followers} followers
              </Text>
            </View>
            <Button
              small
              kind={cl.following ? 'outline' : 'tonal'}
              label={cl.following ? 'Following' : 'Follow'}
              onPress={() => follow.mutate({ id: cl.id, on: !cl.following })}
            />
          </Press>
        ))}

        <View style={{ height: 1, backgroundColor: c.line, marginHorizontal: 20, marginVertical: 24 }} />
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          {user.role === 'student' &&
            (pending ? (
              <Text tone="ink2">Your request to lead {pending.club.name} is waiting for an admin.</Text>
            ) : (
              <Button full kind="outline" icon="award" label="Request club lead role" onPress={() => setSheet(true)} />
            ))}
          <Button full kind="ghost" icon="log-out" label="Log out" onPress={signOut} />
        </View>
      </ScrollView>

      <Sheet open={sheet} onClose={() => setSheet(false)}>
        <Text v="heading">Lead a club</Text>
        <Text tone="ink2" style={{ marginBottom: 12 }}>
          An admin reviews every request. Pick the club and say why you’re the right person.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {clubs.data?.map((cl) => (
            <Chip key={cl.id} label={cl.name} on={(clubId ?? clubs.data![0].id) === cl.id} onPress={() => setClubId(cl.id)} />
          ))}
        </View>
        <TextInput
          value={note}
          onChangeText={(t) => {
            setNote(t);
            setError('');
          }}
          placeholder="A line about your role in the club"
          placeholderTextColor={c.ink3}
          accessibilityLabel="Why you"
          maxLength={300}
          multiline
          cursorColor={c.accent}
          style={{
            minHeight: 84,
            borderRadius: radius.md,
            padding: 14,
            backgroundColor: c.field,
            color: c.ink,
            fontFamily: fonts.body,
            fontSize: 15,
            textAlignVertical: 'top',
            marginBottom: 12,
          }}
        />
        {error ? (
          <Text v="small" tone="danger" style={{ marginBottom: 8 }}>
            {error}
          </Text>
        ) : null}
        <Button full label="Send request" loading={send.isPending} disabled={note.trim().length < 5} onPress={() => send.mutate()} />
      </Sheet>
    </View>
  );
}
