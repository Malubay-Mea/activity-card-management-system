const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const prisma = new PrismaClient();

/**
 * Hashes a password using PBKDF2 with a random salt (mirrors src/lib/auth.ts).
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Generates a unique QR token for an event.
 */
function generateEventQRToken(title) {
  const clean = title.replace(/[^a-zA-Z0-9]/g, '').substring(0, 10).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ACT-EVT-${clean}-${random}`;
}

async function main() {
  console.log('Clearing existing data...');
  await prisma.attendance.deleteMany({});
  await prisma.event.deleteMany({});
  await prisma.studentProfile.deleteMany({});
  await prisma.officerProfile.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Seeding Officer...');
  const officerUser = await prisma.user.create({
    data: {
      name: 'Alex Santos',
      email: 'officer.santos@studentcouncil.edu',
      passwordHash: hashPassword('password123'),
      role: 'OFFICER',
      officerProfile: {
        create: {
          position: 'SSC Chief Attendance Officer',
          department: 'Supreme Student Council',
        },
      },
    },
  });

  console.log('Seeding Events...');

  // Event 1 — DONE (past, clearance printable)
  const now = new Date();
  const event1 = await prisma.event.create({
    data: {
      title: 'University General Assembly 2026',
      description: 'Mandatory semester opening assembly for all enrolled students.',
      venue: 'University Grand Gymnasium',
      academicTerm: '1st Sem 2026-2027',
      eventDate: new Date('2026-09-15T08:00:00Z'),
      startTime: '08:00 AM',
      endTime: '12:00 PM',
      isMandatory: true,
      points: 2,
      fineAmount: 100.0,
      status: 'DONE',
      qrToken: generateEventQRToken('UniversityGeneralAssembly2026'),
      // Scan windows are past (event already done)
      scanOpenAt: new Date('2026-09-15T07:30:00Z'),
      scanCloseAt: new Date('2026-09-15T09:00:00Z'),
      timeOutOpenAt: new Date('2026-09-15T11:30:00Z'),
      timeOutCloseAt: new Date('2026-09-15T12:30:00Z'),
    },
  });

  // Event 2 — DONE (past)
  const event2 = await prisma.event.create({
    data: {
      title: 'Mental Health & Leadership Summit',
      description: 'Interactive talk with guest youth speakers and student leadership games.',
      venue: 'University Performing Arts Theater',
      academicTerm: '1st Sem 2026-2027',
      eventDate: new Date('2026-10-10T13:00:00Z'),
      startTime: '01:00 PM',
      endTime: '05:00 PM',
      isMandatory: true,
      points: 1,
      fineAmount: 50.0,
      status: 'DONE',
      qrToken: generateEventQRToken('MentalHealthSummit'),
      scanOpenAt: new Date('2026-10-10T12:30:00Z'),
      scanCloseAt: new Date('2026-10-10T14:00:00Z'),
      timeOutOpenAt: new Date('2026-10-10T16:30:00Z'),
      timeOutCloseAt: new Date('2026-10-10T17:30:00Z'),
    },
  });

  // Event 3 — ACTIVE (scan window currently open — students can scan now)
  const event3ScanOpen = new Date(now.getTime() - 30 * 60 * 1000);   // 30 min ago
  const event3ScanClose = new Date(now.getTime() + 2 * 60 * 60 * 1000); // +2 hrs
  const event3TimeOutOpen = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const event3TimeOutClose = new Date(now.getTime() + 9 * 60 * 60 * 1000);

  const event3 = await prisma.event.create({
    data: {
      title: 'University Intramurals Opening Ceremony',
      description: 'Parade of athletes, lighting of the torch, and banner raising.',
      venue: 'Olympic Sports Arena',
      academicTerm: '1st Sem 2026-2027',
      eventDate: new Date(),
      startTime: '07:30 AM',
      endTime: '04:00 PM',
      isMandatory: true,
      points: 3,
      fineAmount: 150.0,
      status: 'ACTIVE',
      qrToken: generateEventQRToken('Intramurals2026'),
      scanOpenAt: event3ScanOpen,
      scanCloseAt: event3ScanClose,
      timeOutOpenAt: event3TimeOutOpen,
      timeOutCloseAt: event3TimeOutClose,
    },
  });

  // Event 4 — UPCOMING (scan window not yet open)
  const event4 = await prisma.event.create({
    data: {
      title: 'Tech Fest & Hackathon Demo Day',
      description: 'Optional student project exhibition and innovation talks.',
      venue: 'Engineering & Computing Hall',
      academicTerm: '1st Sem 2026-2027',
      eventDate: new Date('2026-12-05T09:00:00Z'),
      startTime: '09:00 AM',
      endTime: '03:00 PM',
      isMandatory: false,
      points: 1,
      fineAmount: 0.0,
      status: 'UPCOMING',
      qrToken: generateEventQRToken('TechFestHackathon'),
      scanOpenAt: new Date('2026-12-05T08:30:00Z'),
      scanCloseAt: new Date('2026-12-05T10:00:00Z'),
      timeOutOpenAt: new Date('2026-12-05T14:30:00Z'),
      timeOutCloseAt: new Date('2026-12-05T15:30:00Z'),
    },
  });

  console.log('Seeding Students...');
  const studentsData = [
    {
      name: 'Jane Doe',
      email: 'jane.doe@university.edu',
      studentNumber: '2024-10023',
      course: 'Bachelor of Science in Information Technology (BSIT)',
      yearLevel: 3,
      section: 'A',
      qrToken: 'ACT-STU-202410023',
    },
    {
      name: 'Marcus Vance',
      email: 'marcus.vance@university.edu',
      studentNumber: '2024-10045',
      course: 'Bachelor of Science in Criminology',
      yearLevel: 2,
      section: 'B',
      qrToken: 'ACT-STU-202410045',
    },
    {
      name: 'Chloe Alcantara',
      email: 'chloe.alcantara@university.edu',
      studentNumber: '2025-20088',
      course: 'Bachelor of Science in Business Administration (BSBA)',
      yearLevel: 1,
      section: 'C',
      qrToken: 'ACT-STU-202520088',
    },
    {
      name: 'David Kim',
      email: 'david.kim@university.edu',
      studentNumber: '2023-09012',
      course: 'Bachelor of Secondary Education (BSED)',
      yearLevel: 4,
      section: 'A',
      qrToken: 'ACT-STU-202309012',
    },
  ];

  const createdStudents = [];
  for (const s of studentsData) {
    const user = await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        passwordHash: hashPassword('password123'),
        role: 'STUDENT',
        studentProfile: {
          create: {
            studentNumber: s.studentNumber,
            course: s.course,
            yearLevel: s.yearLevel,
            section: s.section,
            qrToken: s.qrToken,
          },
        },
      },
      include: { studentProfile: true },
    });
    createdStudents.push(user.studentProfile);
  }

  console.log('Seeding Attendances (for DONE events only)...');

  // Jane Doe attended event 1 (time-in + time-out)
  await prisma.attendance.create({
    data: {
      eventId: event1.id,
      studentId: createdStudents[0].id,
      scannedById: null,
      remarks: 'Scanned event QR at entrance',
      timeIn: new Date('2026-09-15T08:14:22Z'),
      timeOut: new Date('2026-09-15T11:52:10Z'),
      checkedInAt: new Date('2026-09-15T08:14:22Z'),
    },
  });

  // Marcus Vance attended event 1 (time-in only) and event 2 (time-in + time-out)
  await prisma.attendance.create({
    data: {
      eventId: event1.id,
      studentId: createdStudents[1].id,
      scannedById: null,
      remarks: 'Scanned event QR at entrance',
      timeIn: new Date('2026-09-15T08:22:10Z'),
      timeOut: null,
      checkedInAt: new Date('2026-09-15T08:22:10Z'),
    },
  });
  await prisma.attendance.create({
    data: {
      eventId: event2.id,
      studentId: createdStudents[1].id,
      scannedById: null,
      remarks: 'Scanned event QR at theater entrance',
      timeIn: new Date('2026-10-10T13:05:40Z'),
      timeOut: new Date('2026-10-10T16:48:00Z'),
      checkedInAt: new Date('2026-10-10T13:05:40Z'),
    },
  });

  // Seed the default officer registration passcode
  await prisma.systemSetting.upsert({
    where: { key: 'OFFICER_REGISTRATION_PASSCODE' },
    update: { value: 'SSC2026ADMIN' },
    create: { key: 'OFFICER_REGISTRATION_PASSCODE', value: 'SSC2026ADMIN' },
  });

  console.log('\n✅ Database seeded successfully!');
  console.log('\n📋 Demo Credentials (all use password: password123)');
  console.log('  OFFICER : officer.santos@studentcouncil.edu');
  console.log('  STUDENT : jane.doe@university.edu');
  console.log('  STUDENT : marcus.vance@university.edu');
  console.log('  STUDENT : chloe.alcantara@university.edu');
  console.log('  STUDENT : david.kim@university.edu');
  console.log('\n🔑 Officer Registration Passcode: SSC2026ADMIN\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
