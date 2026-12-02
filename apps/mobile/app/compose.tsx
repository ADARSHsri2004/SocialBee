import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Switch, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { EventInput, type PostCategory } from '@socialbee/shared';
import { api } from '@/api/api';
import { useAuth } from '@/api/auth';
import { categoryLabel } from '@/api/labels';
import { Button, Chip, Field, Header, IconButton, Text } from '@/ui';
import { fonts, radius, useTheme } from '@/theme';

const cats: PostCategory[] = ['general', 'academic', 'clubs', 'placements', 'lost_found'];
const fmt = (d: Date) => d.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

export default function Compose() {
  const r = useRouter();
  const qc = useQueryClient();
  const me = useAuth().user!;
  const [mode, setMode] = useState<'post' | 'event'>('post');
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Header title={mode === 'post' ? 'New post' : 'New event'} right={<IconButton name="x" label="Close" onPress={() => r.back()} />} />
      {me.role === 'club_lead' && (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingBottom: 8 }}>
          <Chip label="Post" on={mode === 'post'} onPress={() => setMode('post')} />
          <Chip label="Event" on={mode === 'event'} onPress={() => setMode('event')} />
        </View>
      )}
      {mode === 'post' ? (
        <PostForm
          admin={me.role === 'admin'}
          clubName={me.ledClubs[0]?.name}
          done={() => {
            qc.invalidateQueries({ queryKey: ['feed'] });
            r.back();
          }}
        />
      ) : (
        <EventForm
          clubName={me.ledClubs[0]?.name ?? 'your club'}
          done={() => {
            qc.invalidateQueries({ queryKey: ['events'] });
            r.back();
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
}

function PostForm({ admin, clubName, done }: { admin: boolean; clubName?: string; done: () => void }) {
  const { c } = useTheme();
  const [body, setBody] = useState('');
  const [cat, setCat] = useState<PostCategory>('general');
  const [img, setImg] = useState<string | null>(null);
  const [mime, setMime] = useState<string | null>(null);
  const [official, setOfficial] = useState(false);
  const [asClub, setAsClub] = useState(false);
  const [error, setError] = useState('');
  const post = useMutation({
    mutationFn: async () => {
      const imageKey = img ? await api.uploadImage(img, mime) : null;
      return api.createPost({ body: body.trim(), category: cat, imageKey, official, asClub });
    },
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!res.canceled) {
      setImg(res.assets[0].uri);
      setMime(res.assets[0].mimeType ?? null);
    }
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
      <TextInput
        autoFocus
        multiline
        value={body}
        onChangeText={setBody}
        maxLength={1000}
        placeholder={official ? 'Write the official notice' : 'What’s happening on campus?'}
        placeholderTextColor={c.ink3}
        accessibilityLabel="Post text"
        cursorColor={c.accent}
        style={{ minHeight: 140, fontFamily: fonts.body, fontSize: 18, lineHeight: 26, color: c.ink, textAlignVertical: 'top' }}
      />
      {img && (
        <View>
          <Image source={img} style={{ height: 200, borderRadius: radius.md }} contentFit="cover" />
          <View style={{ position: 'absolute', top: 4, right: 4 }}>
            <IconButton name="x" label="Remove photo" color="#fff" onPress={() => setImg(null)} />
          </View>
        </View>
      )}
      {admin && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text v="subhead">Post as official notice</Text>
            <Text v="caption" tone="ink3">
              Pinned on every student’s Home.
            </Text>
          </View>
          <Switch
            value={official}
            onValueChange={setOfficial}
            trackColor={{ true: c.accent, false: c.line }}
            thumbColor="#fff"
            accessibilityLabel="Post as official notice"
          />
        </View>
      )}
      {clubName && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text v="subhead">Post as {clubName}</Text>
            <Text v="caption" tone="ink3">
              Shows the club as the author.
            </Text>
          </View>
          <Switch
            value={asClub}
            onValueChange={setAsClub}
            trackColor={{ true: c.accent, false: c.line }}
            thumbColor="#fff"
            accessibilityLabel={`Post as ${clubName}`}
          />
        </View>
      )}
      {!official && (
        <View style={{ gap: 8 }}>
          <Text v="label" tone="ink2">
            Category
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {cats.map((k) => (
              <Chip key={k} label={categoryLabel[k]} on={cat === k} onPress={() => setCat(k)} />
            ))}
          </View>
        </View>
      )}
      <Button kind="outline" icon="image" label={img ? 'Change photo' : 'Add a photo'} onPress={pick} />
      {error ? (
        <Text v="small" tone="danger">
          {error}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text v="caption" tone="ink3">
          {body.length}/1000
        </Text>
        <Button label={official ? 'Publish notice' : 'Post'} disabled={!body.trim()} loading={post.isPending} onPress={() => post.mutate()} />
      </View>
    </ScrollView>
  );
}

function EventForm({ clubName: club, done }: { clubName: string; done: () => void }) {
  const [v, setV] = useState({ title: '', venue: '', description: '', capacity: '40' });
  const [start, setStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    d.setHours(17, 0, 0, 0);
    return d;
  });
  const [hours, setHours] = useState(2);
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: keyof typeof v) => (t: string) => {
    setV((s) => ({ ...s, [k]: t }));
    setErr((e) => ({ ...e, [k]: '' }));
  };
  const create = useMutation({ mutationFn: api.createEvent, onSuccess: done, onError: (e) => setErr({ form: e.message }) });
  const when = (mode: 'date' | 'time') =>
    DateTimePickerAndroid.open({
      value: start,
      mode,
      is24Hour: false,
      onValueChange: (_, d) =>
        d &&
        setStart((p) => {
          const n = new Date(p);
          if (mode === 'date') n.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
          else n.setHours(d.getHours(), d.getMinutes());
          return n;
        }),
    });
  const submit = () => {
    const res = EventInput.safeParse({
      ...v,
      capacity: Number(v.capacity),
      startsAt: start.toISOString(),
      endsAt: new Date(+start + hours * 3600e3).toISOString(),
    });
    if (!res.success) return setErr(Object.fromEntries(res.error.issues.map((i) => [String(i.path[0]), i.message])));
    create.mutate(res.data);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
      <Text tone="ink2">Hosted by {club}. An admin approves it before students see it.</Text>
      <Field label="Title" value={v.title} onChangeText={set('title')} error={err.title} />
      <Field label="Venue" value={v.venue} onChangeText={set('venue')} error={err.venue} />
      <View style={{ gap: 6 }}>
        <Text v="label" tone="ink2">
          Starts
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button
            kind="outline"
            icon="calendar"
            label={start.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            onPress={() => when('date')}
          />
          <Button
            kind="outline"
            icon="clock"
            label={start.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })}
            onPress={() => when('time')}
          />
        </View>
        <Text v="label" tone="ink2" style={{ marginTop: 10 }}>
          Length
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[1, 2, 3, 4].map((h) => (
            <Chip key={h} label={`${h} h`} on={hours === h} onPress={() => setHours(h)} />
          ))}
        </View>
        <Text v="caption" tone="ink3">
          {fmt(start)} → {fmt(new Date(+start + hours * 3600e3))}
        </Text>
      </View>
      <Field label="Capacity" value={v.capacity} onChangeText={set('capacity')} keyboardType="number-pad" error={err.capacity} />
      <Field
        label="Description"
        value={v.description}
        onChangeText={set('description')}
        multiline
        error={err.description}
        style={{ minHeight: 100, textAlignVertical: 'top', paddingTop: 14 }}
      />
      {err.form ? (
        <Text v="small" tone="danger">
          {err.form}
        </Text>
      ) : null}
      <Button full label="Submit for approval" loading={create.isPending} onPress={submit} />
    </ScrollView>
  );
}
