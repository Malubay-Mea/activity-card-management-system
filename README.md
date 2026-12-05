# 🎟️ ActiPass - Web-Based Activity Card & Attendance Management System

A full-stack, responsive web application for universities and schools to replace paper activity cards with secure digital QR badges, real-time camera attendance tracking, and automated semester clearance audits.

---

## 🛡️ Strict Authentication & Designate-Only Routing

The system now enforces strict role-based separation:
- **First-Time / Unauthenticated Visitors:** The site strictly presents the **Sign In / Register** portal. All dashboard links (`/student`, `/officer`, `/`) automatically redirect unauthenticated users to `/login`. The navigation bar hides all internal dashboards until the user is verified.
- **Students:** Logging in as a student takes the user strictly to their personal **Digital Activity Card (`/student`)**. Students are prevented from accessing officer administrative routes (attempting to visit `/officer/*` immediately redirects back to `/student`).
- **Student Government Officers:** Logging in as an authorized council officer reveals the **Council Officer Suite (`/officer`)**, including the Live Camera Scanner, Event Management, and Clearance Sign-Off.

---

## 🌟 Key Features

### 0. User Registration & Security (`/register`)
- **Student Registration:** Students sign up with their Student Number, Name, Course, Year Level, Section, and Password. Their unique digital QR pass is created immediately.
- **Student Government Registration (Passcode-Protected):** Council officers must provide the official **Council Authorization Passcode** before an officer account can be created:
  - Default Passcode: `SSC2026ADMIN`
  - Rejects unauthorized student attempts with HTTP 403.
- **Unified Login (`/login`):** Role-based redirection to `/student` or `/officer`.

### 1. Student Dashboard (`/student`)
- **Login-Protected Access:** Students must sign in with their university credentials to access their digital activity pass. Unauthenticated visitors are blocked by a secure sign-in gate.
- **Personalized Pass:** Displays only the logged-in student's verified QR code badge, clearance progress, and attendance ledger.

### 2. Student Government / Officer Portal (`/officer`)
- **Executive Summary:** Live turnout analytics, campus event count, and university-wide clearance compliance rate.
- **Dual Attendance Gate (`/officer/scan`):**
  - **Camera QR Scanner:** High-speed optical scanning using the device camera.
  - **Search & Mark Student ID:** Instant search bar to lookup students by their Student ID Number or name with a 1-click **"Mark as Present"** button.
- **Event Management & Deletion (`/officer/events`):**
  - Create and schedule mandatory/optional events.
  - **Delete Finished Events:** 1-click trash button with confirmation prompt to safely remove concluded assemblies.
- **Event "Receipt" & Certification Summary:**
  - Printable official certificate modal with unique Reference ID (`REC-XXXXXX`).
  - Total verified attendees, enrolled students, and turnout percentage.
  - Breakdown by department / college course.
  - Certified Attendee Roster with check-in timestamps and verifier stamps.
  - **Print / Save PDF** (`window.print()`) and **Export CSV** buttons.
- **Clearance Masterlist & CSV Export (`/officer/clearance`):**
  - Filter students by Department / Course, Year Level, and Clearance Status (Cleared vs. Deficient).
  - Search by student name or student ID number.
  - **1-Click Export to CSV:** Generates formatted spreadsheets ready for university deans and the registrar's office.
- **Council Security & Passcode Settings (`/officer/settings`):**
  - View the active registration passcode with reveal/hide toggle.
  - Change the private authorization passcode anytime (requires verifying the existing passcode).
  - Changes take effect dynamically across all future registrations without server restarts.

---

## 🛠️ Tech Stack

- **Frontend & Backend:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS + Lucide React Icons
- **Database:** Prisma ORM with SQLite (pre-configured) or PostgreSQL
- **QR Code Tools:** `qrcode.react` (generation) & `html5-qrcode` (webcam scanning)
- **Audio:** Web Audio API (synthesized tone oscillators)

---

## 🚀 Running the Project

The server is currently running at **`http://localhost:3000`**.

To start it manually in the future:
```bash
cd C:\Users\Remark\.gemini\antigravity\scratch\activity-card-system
npm run dev
```

### Useful Commands:
- `npm run build`: Compiles production build and runs TypeScript checks.
- `npm run prisma:push`: Applies database schema changes to SQLite.
- `npm run prisma:seed`: Resets and seeds demo students, officers, and events.

---

## 🗄️ Database Schema & Architecture

```prisma
model User {
  id                 String          @id @default(cuid())
  name               String
  email              String          @unique
  role               String          @default("STUDENT") // STUDENT, OFFICER, ADMIN
  studentProfile     StudentProfile?
  officerProfile     OfficerProfile?
  attendancesScanned Attendance[]    @relation("ScannedBy")
}

model StudentProfile {
  id            String       @id @default(cuid())
  userId        String       @unique
  user          User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  studentNumber String       @unique
  course        String
  yearLevel     Int
  section       String
  qrToken       String       @unique @default(cuid())
  attendances   Attendance[]
}

model Event {
  id           String       @id @default(cuid())
  title        String
  venue        String
  academicTerm String
  eventDate    DateTime
  startTime    String
  endTime      String
  isMandatory  Boolean      @default(true)
  points       Int          @default(1)
  fineAmount   Float        @default(50.0)
  status       String       @default("ACTIVE")
  attendances  Attendance[]
}

model Attendance {
  id          String         @id @default(cuid())
  eventId     String
  event       Event          @relation(fields: [eventId], references: [id], onDelete: Cascade)
  studentId   String
  student     StudentProfile @relation(fields: [studentId], references: [id], onDelete: Cascade)
  checkedInAt DateTime       @default(now())

  @@unique([eventId, studentId]) // Prevents scanning twice
}
```

### Switching to PostgreSQL:
To connect to an external PostgreSQL database (e.g. Supabase, Neon, or Docker):
1. In `prisma/schema.prisma`, update the datasource:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Set `DATABASE_URL="postgresql://user:pass@host:5432/dbname"` in `.env`.
3. Run `npx prisma db push` and `node prisma/seed.js`.
