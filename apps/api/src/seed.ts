import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { loadEnv } from './config/env';

// Demo data for local dev and the demo build. Safe to run repeatedly. Every account's password is "password123".
const env = loadEnv();
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
const at = (days: number, hour: number, min = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, min, 0, 0);
  return d;
};
const ago = (h: number) => new Date(Date.now() - h * 3600e3);

async function main() {
  const passwordHash = await argon2.hash('password123', { type: argon2.argon2id });
  const people = [
    ['aarav.mehta', 'Aarav Mehta', 'Computer Science', 3, 'STUDENT'],
    ['ishita', 'Ishita Rao', 'Design', 2, 'CLUB_LEAD'],
    ['kabir', 'Kabir Nair', 'Electronics', 4, 'CLUB_LEAD'],
    ['meera', 'Meera Joshi', 'Mechanical', 1, 'STUDENT'],
    ['dev', 'Dev Patel', 'Civil', 3, 'STUDENT'],
    ['registrar', 'Registrar Office', 'Administration', 1, 'ADMIN'],
  ] as const;
  const u: Record<string, string> = {};
  for (const [handle, name, department, year, role] of people) {
    const email = `${handle}@${env.COLLEGE_EMAIL_DOMAIN}`;
    u[handle] = (
      await db.user.upsert({ where: { email }, update: {}, create: { email, name, department, year, role, passwordHash, emailVerifiedAt: new Date() } })
    ).id;
  }

  const clubDefs = [
    [
      'Design Collective',
      'Make things look like they mean it',
      'Weekly critiques, a yearly poster show and the occasional font argument. All departments welcome.',
      'ishita',
    ],
    ['Robotics Club', 'Build, break, rebuild', 'We run the workshop in Block C and send two teams to national contests every year.', 'kabir'],
    ['Film Society', 'Screenings every week', 'Short-film nights, a 48-hour challenge, and a very opinionated group chat.', 'ishita'],
    ['Debate Union', 'Argue well', 'Parliamentary-style debates, inter-college circuits and Tuesday practice rounds.', 'kabir'],
  ] as const;
  const c: Record<string, string> = {};
  for (const [name, tagline, about, lead] of clubDefs) {
    const club = await db.club.upsert({ where: { name }, update: {}, create: { name, tagline, about } });
    c[name] = club.id;
    await db.clubLead.createMany({ data: [{ clubId: club.id, userId: u[lead] }], skipDuplicates: true });
  }
  for (const handle of ['aarav.mehta', 'meera', 'dev'])
    for (const club of ['Design Collective', 'Robotics Club'])
      await db.clubFollow.createMany({ data: [{ clubId: c[club], userId: u[handle] }], skipDuplicates: true });

  if (await db.post.count()) return console.log('Posts already seeded; leaving content as is.');

  const posts = await Promise.all([
    db.post.create({
      data: {
        authorId: u.registrar,
        official: true,
        category: 'ACADEMIC',
        body: 'Mid-semester exam timetable is now on the notice board and the portal. Hall tickets are available from Monday, 10 am at the Registrar Office.',
        createdAt: ago(3),
      },
    }),
    db.post.create({
      data: {
        authorId: u.ishita,
        clubId: c['Design Collective'],
        category: 'CLUBS',
        body: 'Poster critique night is tomorrow at 6. If you have never shown work in progress before, this is the gentlest room to start in. Chai provided.',
        createdAt: ago(5),
      },
    }),
    db.post.create({
      data: {
        authorId: u.meera,
        category: 'LOST_FOUND',
        body: 'Found a black umbrella with a wooden handle outside the library reading room. Message me with the colour of the strap and it is yours.',
        createdAt: ago(8),
      },
    }),
    db.post.create({
      data: {
        authorId: u.kabir,
        clubId: c['Robotics Club'],
        category: 'CLUBS',
        body: 'Line follower workshop today, 5 pm, Lab 2. Three seats left. Bring a laptop with the Arduino IDE installed or sit next to someone who did.',
        createdAt: ago(11),
      },
    }),
    db.post.create({
      data: {
        authorId: u.dev,
        category: 'PLACEMENTS',
        body: 'Sharing the resume template from the placement cell workshop. One page, no photo, projects above coursework. It really does get more callbacks.',
        createdAt: ago(26),
      },
    }),
  ]);
  await db.comment.createMany({
    data: [
      { postId: posts[1].id, authorId: u.meera, body: 'Can first years come? I only have a rough sketch.', createdAt: ago(4) },
      { postId: posts[1].id, authorId: u.ishita, body: 'A rough sketch is exactly right. See you there.', createdAt: ago(3.5) },
      { postId: posts[0].id, authorId: u.dev, body: 'Is the timetable for the backlog papers included?', createdAt: ago(2) },
    ],
  });

  const evs = [
    [
      'Robotics Club',
      'kabir',
      'Line-follower workshop',
      'Hands-on session: wire a sensor array, tune a PID loop and race your bot on the Block C track. Kits provided; bring a laptop.',
      'Block C, Lab 2',
      at(0, 17),
      at(0, 19),
      40,
    ],
    [
      'Design Collective',
      'ishita',
      'Poster critique night',
      'Bring one poster in progress. Get three honest critiques and leave with a list of things to fix.',
      'Design Studio, 2nd floor',
      at(1, 18),
      at(1, 20),
      30,
    ],
    [
      'Film Society',
      'ishita',
      'Short-film screening night',
      'Seven shorts by students, followed by a Q&A with the directors. Free entry; first come, first seated.',
      'Main Auditorium',
      at(3, 19),
      at(3, 21, 30),
      120,
    ],
    [
      'Debate Union',
      'kabir',
      'Inter-department debate: finals',
      'Mechanical vs Computer Science on whether campus exams should be open-book. Audience votes decide the winner.',
      'Seminar Hall B',
      at(3, 15),
      at(3, 17),
      2,
    ],
    [
      'Robotics Club',
      'kabir',
      'Hardware hack weekend',
      'Twenty-four hours, one theme announced at the start. Teams of up to four.',
      'Innovation Lab',
      at(8, 10),
      at(9, 10),
      60,
    ],
  ] as const;
  for (const [club, lead, title, description, venue, startsAt, endsAt, capacity] of evs) {
    const e = await db.event.create({
      data: { clubId: c[club], createdById: u[lead], title, description, venue, startsAt, endsAt, capacity, status: 'APPROVED' },
    });
    // Fill the debate finals so the "full" state is visible in the demo.
    if (title.startsWith('Inter-department')) await db.rsvp.createMany({ data: [u.meera, u.dev].map((userId) => ({ eventId: e.id, userId })) });
  }
  console.log('Seeded demo data.');
}
main().finally(() => db.$disconnect());
