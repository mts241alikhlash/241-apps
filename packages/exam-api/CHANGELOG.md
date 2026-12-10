# @mts241alikhlash/exam-api

## 0.9.4

### Patch Changes

- 5d48e98: Use the school's own names for the semester assessments: ASTS (Asesmen Sumatif Tengah Semester) for `MIDTERM` and ASAS (Asesmen Sumatif Akhir Semester) for `FINAL`, replacing UTS/UAS and Penilaian Tengah/Akhir Semester in labels, error messages, calendar seeds and docs. Printed exam documents now take their title from the exam period's type and their semester line from the period's semester instead of a fixed "ASAS, Semester Ganjil 2026/2027" header; offline schedule rows carry `examType` and `semesterId`, and the room monitor carries the room's `eventId`, so the score sheet and the room report can build that header.

## 0.9.3

### Patch Changes

- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.

## 0.9.2

### Patch Changes

- 8c976b1: The grading student list of an exam now lists every student enrolled in the class. A student who has not sat the exam or its makeup has a row with no session, a score of 0 and the status "Belum mengerjakan" or "Belum ikut susulan". The exam scores page in assessment-web also lists every student of the class, with 0 and "Belum ada nilai" for those without a sent score.

## 0.9.1

### Patch Changes

- 65755c7: Group the grading subjects of a period by subject and start time so classes with an extended end time share one row. Makeup exams are graded in the same place as the regular exam: their sessions join its class list and a Susulan column replaces Keluar. Monitoring pages list the newest day first and hide days that have not started; the exam lists, schedule days and offline schedules now run from newest to oldest.
- 65755c7: Show the subject of offline exams in the schedule list, list monitoring days newest first and hide days that have not started yet.

## 0.9.0

### Minor Changes

- cbffe8e: Offline exams: timetable before package, automatic activity status, offline scores

### Patch Changes

- 18cfb1a: The room monitor and overview batch their lookups: one participant-number call per semester instead of one per seat, one package query, one staff-name lookup per page. New GET /exam-rooms/field-notes returns the field notes of every visible room in one call.

## 0.8.6

### Patch Changes

- 617217c: The session heartbeat returns the session deadline, and the student exam follows it, so a staff time extension moves the time-up lock. The time-up dialog keeps sending after a failed manual submit, finishes when the paper load answers `SESSION_LOST`, stops retrying on a lock or token gate, and closes before it leaves for the quit URL.

## 0.8.5

### Patch Changes

- 9d66ce9: Assessment UI refresh: the assessment item, grading, weight, attendance, rapor and dashboard views are reworked, with a weight list page, score notes and an academic period filter; assessment items filter by several teaching assignments and carry graded and student counts; enrollment summaries carry NISN and gender; exam grading shows the participant number.

## 0.8.4

### Patch Changes

- be1132e: Add DataTable row-click support, exam score recap documents, exam-api updates, and skip throttling on internal controllers.

## 0.8.3

### Patch Changes

- e21b2ef: Use one room token for the first entry and the re-entry of a seated student, lock a wrong token for two minutes, stop short connection gaps from counting as violations, lock a session at the violation limit of its own policy, show the exam window and the running exam in the room monitor, split the monitor activity column into start, last seen and submitted, translate the session events, close Safe Exam Browser after submitting, order the room reports by day then room, center the attendance number and put the rows per page, filter and search of a phone table on one line.

## 0.8.2

### Patch Changes

- 77a3a27: Standardize the exam pages (activities by period, status dialog, policy dialog, schedules, print documents, monitoring and grading), grade every question type in the grading session with short answers scored automatically, show the participant number in the sessions, tolerate hr-service throttling with a cache, and align the shared table, card header and dialog footer.

## 0.8.1

### Patch Changes

- 491c7d8: The Jadwal Ujian page lists the subject timetable (grouped by day and slot, printable) even before packages are attached, and activities carry their subject and grade names.

## 0.8.0

### Minor Changes

- f3309b4: Generated client for activities without a package, empty supervisor slots and nullable report schedule rows.

## 0.7.0

### Minor Changes

- 6d04832: The signed student, supervisor and technician attendance sheets can be uploaded as scans (PDF, JPG or PNG, up to 10 MB): student sheets per room and supervisor slot, supervisor sheets per day, technician sheets per room and day. A new upload replaces the previous file of the same scope, and the files can be listed and downloaded.
- 6d04832: Exam events can reset the login passwords of their seated students in one action (`POST /exam-events/:id/credentials/reset`, optional `roomId`, requires `confirm: true`): identity-service gives each account a random readable password, stores only its hash, revokes its sessions and answers the new passwords once. The nest-core helper `randomReadablePassword()` provides the password.
- 6d04832: Participant numbers are issued and listed per semester from a standalone page under Ujian, Persiapan, Nomor Peserta (`POST /exam-participant-numbers/issue` and `POST /exam-participant-numbers/lookup`), no longer only from an activity. Desk numbers of the seat generator now snake within each block: odd rows run left to right and even rows right to left.
- 6d04832: School-wide exam rules live in the exam policy, set per exam type in Pengaturan, Preset: late-entry tolerance and minimum time before submit (both in minutes), shuffle questions, shuffle choices and allow web access through Safe Exam Browser. The late cutoff is now the start of the paper plus the tolerance instead of the start of the exam period, the minimum submit time shown to students matches the one enforced, and a policy without the new keys falls back to the defaults. The exam period form takes dates only.
- 6d04832: The exam service serves the print pack of an exam event (`GET /exam-events/:id/print-pack`, optional `roomId`) with each room's seated students, supervisors and technician, and the student service answers bulk participant-number lookups (`POST /students/participant-numbers/lookup`).
- 6d04832: Every Berita Acara is reachable from one page: `GET /exam-rooms/reports` lists one row per supervisor slot the caller staffs, and exam-web adds `Berita Acara` to the sidebar next to the seat list. The document drops a schedule for a class with no seat in the room, shows the room code without its letter prefix and pads a seat number to two digits, and the print button returns to wherever it was opened from.
- 6d04832: An exam period can generate its rooms and desk numbers in one action (`POST /exam-events/:id/seats/generate`, preview or apply, apply replaces the seats of the rooms in the plan only after confirmation). Girls take the left block and boys the right block of each room, desk numbers run block by block and row by row, and classrooms and grades are spread so that no neighbours share a grade or classroom where the numbers allow it. The Pembagian Kursi page replaces the automatic distribution with a Generate Kursi dialog with the rule choices, a grid preview and an apply step.
- 6d04832: Handing in a Berita Acara now means uploading the signed, scanned file (PDF, JPG or PNG, up to 10 MB, checked by its first bytes): one file per room report, required to submit, replaceable by a coordinator while the report is submitted and downloadable by whoever may view the report. The Berita Acara list submits per room, per subject or per day with a file for every room, three uploads at a time, and retries only the rooms that failed.
- 6d04832: Question import reads a vertical Word layout: sections per question type, A to E choices typed or automatic, Kunci, Abaikan harakat and Poin; the template download takes a layout and the question counts, and a count that differs from the school standard shows a warning in the preview without blocking the save.

## 0.6.0

### Minor Changes

- 79e0cbe: Question import uses one table template (version 2) for Word and Excel with the teacher's NIK, subject and grade in an identity table; a preview checks the file before saving and a save is all or nothing; exam-web shows the preview and the exam service can be previewed through POST /exam-imports/preview.

## 0.5.0

### Minor Changes

- a13680d: Safe Exam Browser configurations can be built in exam-web without SEB Config Tool: the server writes a plain .seb (gzip of plnd plus the gzipped plist) that opens the student exam list of the calling app, computes its Config Key with the SEB-JSON rules, stores it, and each configuration can be downloaded from the settings page.

## 0.4.0

### Minor Changes

- ed0a2aa: Rename exam types to DAILY, ASSIGNMENT, MIDTERM, FINAL and expose server-derived category on exam contracts.
- 774a670: Adds Safe Exam Browser configuration management and a public config file endpoint to the exam service, client, and web app.
- 8bccfde: Camera proctoring is removed: no snapshot or camera-blocked endpoints, no camera fields on sessions and the room monitor, and no `snapshotIntervalMs` in exam policies. Deploy it together with Istiqra 0.2.0: older APKs require snapshotIntervalMs and stop loading exams.

### Patch Changes

- d587566: Type the replacement answer key of an item key adjustment as a free-form object.
- d587566: Type the content of a question version as the union of the five question content shapes.
- 0b76217: Expose the parent schedule end on room monitor sessions as scheduleEndsAt.
- d587566: Type the room seat response with a required seat number.
- d587566: Type the event of an exam schedule request as nullable so it can be detached.
- d587566: Mark the minimum submit time optional in the exam schedule requests.
- d587566: Type the answer of a student exam session as the union of its four shapes.
- d587566: The room monitor response types the last session event as an object.
- d587566: The activity response types its status and token mode as enums.

## 0.3.0

### Minor Changes

- 474bda9: Menambah `GET /exam-activities` (kegiatan semester aktif) dan `PATCH /exam-activities/{id}` (`{ status }`) di exam-service; status yang berhenti dari `ACTIVE` menutup semua sesi yang masih berjalan lewat `CloseActivitySessionsUseCase` dengan id pengguna sebagai aktor.
  
  Pembuatan kegiatan kini memicu penerbitan nomor peserta semester tersebut secara best-effort melalui `POST /students/participant-numbers/issue` di student-service (provisioning token); kegagalan hanya dicatat dan tidak menggagalkan pembuatan kegiatan.
- 474bda9: Memproyeksikan kegiatan, event, ruang, nomor kursi, nomor peserta, dan siklus hidup ujian ke `GET /exams/me`: `activityId`, `activityStatus`, `eventId`, `eventName`, `lifecycle`, `roomName`, `seatNumber`, `participantNumber`, dan `makeup`. Ruang dan kursi hanya terisi saat ujian `OPEN`, dan jadwal susulan mewarisi kegiatan serta event dari jadwal induk.
  
  Menambah `GET /students/by-id/{studentId}/participant-number` di student-service agar exam-service bisa membaca nomor peserta dengan provisioning token, karena rute nomor peserta yang ada memakai token akun siswa.
- 474bda9: Menambah `POST /exam-activities/{id}/participant-numbers/issue` untuk menerbitkan ulang nomor peserta semester kegiatan secara best-effort, dan mengekspos `activityId` pada setiap jadwal agar baris jadwal bisa membuka layar status kegiatan.

## 0.2.0

### Minor Changes

- 06861f5: Satu kegiatan kini menjadi induk jadwal per kelas: `exam_activities` membawa tingkat, mapel, paket, jendela, durasi, jenis token, dan kebijakan penegakan (JSON) yang disalin dari preset; jadwal per kelas dibuat otomatis lewat `POST /exam-activities`. Preset kebijakan (`UJIAN_KETAT`, `ULANGAN_KELAS`, `TUGAS`) diseed lewat migrasi, admin dapat mengubah kebijakan lewat `PATCH /exam-activities/:id/policy` (ditolak saat kegiatan ACTIVE) dan mengganti token lewat `POST /exam-activities/:id/token/rotate`. Setiap perubahan tercatat di `exam_activity_audit_logs`.

## 0.1.2

### Patch Changes

- 95c9a83: Give the exam time back when a phone call interrupts a sitting: the app reports the pause, the session deadline and finalize time shift by the paused minutes inside the existing 180 minute allowance, and the pause shows up in the session event history as CALL_SUSPENDED.
- 7d8fbab: Report the device readiness of a sitting — whether Do Not Disturb is granted, whether screen pinning is active, and whether battery optimization is off for the app — and warn on the room monitor when one of them is missing.

## 0.1.1

### Patch Changes

- be376d1: Accept a 1 MB proctoring snapshot instead of 50 KB, and key throttling by signed-in user so a room behind one address is not blocked.
