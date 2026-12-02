import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { api } from '@/api/api';
import { useAdminAction, useOverview } from '@/api/hooks';
import { timeAgo } from '@/api/fmt';
import { Avatar, Button, Chip, Header, Sheet, Text } from '@/ui';
import { useTheme } from '@/theme';

const tabs = ['Requests', 'Events', 'Reports', 'People', 'Log'] as const;
type Tab = (typeof tabs)[number];

export default function Admin() {
  const { c } = useTheme();
  const q = useOverview();
  const [tab, setTab] = useState<Tab>('Requests');
  const [confirm, setConfirm] = useState<{ id: string; name: string; on: boolean } | null>(null);
  const role = useAdminAction(({ id, ok }: { id: string; ok: boolean }) => api.admin.decideRole(id, ok));
  const ev = useAdminAction(({ id, ok }: { id: string; ok: boolean }) => api.admin.decideEvent(id, ok));
  const rep = useAdminAction(({ id, hide }: { id: string; hide: boolean }) => api.admin.decideReport(id, hide));
  const sus = useAdminAction(({ id, on }: { id: string; on: boolean }) => api.admin.setSuspended(id, on));
  const d = q.data;
  const count: Record<Tab, number> = {
    Requests: d?.roleRequests.length ?? 0,
    Events: d?.events.length ?? 0,
    Reports: d?.reports.length ?? 0,
    People: 0,
    Log: 0,
  };

  const Empty = ({ t }: { t: string }) => (
    <Text tone="ink2" style={{ paddingVertical: 32 }}>
      {t}
    </Text>
  );
  const Row = ({ children }: { children: React.ReactNode }) => (
    <View style={{ paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: c.line, gap: 10 }}>{children}</View>
  );
  const Actions = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>;

  return (
    <View style={{ flex: 1 }}>
      <Header back title="Admin" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 8 }}
      >
        {tabs.map((t) => (
          <Chip key={t} label={count[t] ? `${t} · ${count[t]}` : t} on={tab === t} onPress={() => setTab(t)} />
        ))}
      </ScrollView>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        {tab === 'Requests' &&
          (d?.roleRequests.length ? (
            d.roleRequests.map((r) => {
              const u = r.user;
              return (
                <Row key={r.id}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Avatar id={u.id} name={u.name} />
                    <View style={{ flex: 1 }}>
                      <Text v="subhead">{u.name}</Text>
                      <Text v="small" tone="ink2">
                        wants to lead {r.club.name} · {u.department}
                      </Text>
                      <Text v="small" style={{ marginTop: 6 }}>
                        “{r.note}”
                      </Text>
                    </View>
                  </View>
                  <Actions>
                    <Button small label="Approve" onPress={() => role.mutate({ id: r.id, ok: true })} />
                    <Button small kind="outline" label="Decline" onPress={() => role.mutate({ id: r.id, ok: false })} />
                  </Actions>
                </Row>
              );
            })
          ) : (
            <Empty t="No role requests waiting." />
          ))}

        {tab === 'Events' &&
          (d?.events.length ? (
            d.events.map((e) => (
              <Row key={e.id}>
                <Text v="subhead">{e.title}</Text>
                <Text v="small" tone="ink2">
                  {e.club.name} · {e.venue} ·{' '}
                  {new Date(e.startsAt).toLocaleString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                  })}{' '}
                  · {e.capacity} seats
                </Text>
                <Text v="small">{e.description}</Text>
                <Actions>
                  <Button small label="Approve" onPress={() => ev.mutate({ id: e.id, ok: true })} />
                  <Button small kind="outline" label="Reject" onPress={() => ev.mutate({ id: e.id, ok: false })} />
                </Actions>
              </Row>
            ))
          ) : (
            <Empty t="No events waiting for approval." />
          ))}

        {tab === 'Reports' &&
          (d?.reports.length ? (
            d.reports.map((r) => {
              const p = r.post;
              return (
                <Row key={r.id}>
                  <Text v="label" tone="danger">
                    Reported as {r.reason} · {timeAgo(r.createdAt)} ago
                  </Text>
                  <View style={{ padding: 14, borderRadius: 12, backgroundColor: c.field, gap: 4 }}>
                    <Text v="caption" tone="ink3">
                      {p.author.name}
                    </Text>
                    <Text v="small">{p.body}</Text>
                  </View>
                  <Actions>
                    <Button small label="Hide post" onPress={() => rep.mutate({ id: r.id, hide: true })} />
                    <Button small kind="outline" label="Dismiss" onPress={() => rep.mutate({ id: r.id, hide: false })} />
                  </Actions>
                </Row>
              );
            })
          ) : (
            <Empty t="No open reports." />
          ))}

        {tab === 'People' &&
          d?.users.map((u) => (
            <Row key={u.id}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Avatar id={u.id} name={u.name} />
                <View style={{ flex: 1 }}>
                  <Text v="subhead">{u.name}</Text>
                  <Text v="caption" tone={u.suspended ? 'danger' : 'ink3'}>
                    {u.suspended ? 'Suspended' : u.role === 'club_lead' ? 'Club lead' : 'Student'} · {u.department}
                  </Text>
                </View>
                <Button
                  small
                  kind="outline"
                  label={u.suspended ? 'Reinstate' : 'Suspend'}
                  onPress={() => setConfirm({ id: u.id, name: u.name, on: !u.suspended })}
                />
              </View>
            </Row>
          ))}

        {tab === 'Log' &&
          d?.audit.map((a) => (
            <Row key={a.id}>
              <Text>{a.text}</Text>
              <Text v="caption" tone="ink3">
                {a.actor.name} · {timeAgo(a.createdAt)} ago
              </Text>
            </Row>
          ))}
      </ScrollView>

      <Sheet open={!!confirm} onClose={() => setConfirm(null)}>
        <Text v="heading">{confirm?.on ? `Suspend ${confirm?.name}?` : `Reinstate ${confirm?.name}?`}</Text>
        <Text tone="ink2" style={{ marginBottom: 16 }}>
          {confirm?.on ? 'They’ll be signed out and unable to log in until you reinstate them.' : 'They’ll be able to log in and post again.'}
        </Text>
        <Button
          full
          label={confirm?.on ? `Suspend ${confirm?.name}` : `Reinstate ${confirm?.name}`}
          onPress={() => {
            sus.mutate({ id: confirm!.id, on: confirm!.on });
            setConfirm(null);
          }}
        />
        <Button full kind="ghost" label="Keep as is" onPress={() => setConfirm(null)} />
      </Sheet>
    </View>
  );
}
