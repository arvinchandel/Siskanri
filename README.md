# Siskanri — Hostel Issue Management DBMS (Java 21 + JDBC + MySQL + React)

**Siskanri** is a multi-hostel issue reporting, triage, maintenance tracking, and student-verified resolution system built with:
- **Frontend:** HTML, CSS, JavaScript, React (Vite)
- **Backend:** Core Java 21 (`com.sun.net.httpserver.HttpServer` + JDBC + MySQL Connector/J — zero heavy frameworks)
- **Database:** MySQL 8+ 3NF relational schema ([`schema.sql`](schema.sql), [`docs/DATABASE.md`](docs/DATABASE.md))

## Core Features

1. **RBAC & Privacy (`STUDENT`, `WARDEN`, `STAFF`):** PBKDF2-HMAC-SHA256 password hashing + HMAC-SHA256 JWT tokens + role-scoped reporter privacy.
2. **8-Step Lifecycle State Machine:** `OPEN` -> `IN_REVIEW` -> `ASSIGNED` -> `IN_PROGRESS` -> `AWAITING_VERIFICATION` -> `RESOLVED` (or `REOPENED` when flagged incomplete).
3. **Smart Duplicate Detection:** SQL location/category filter (`hostel_id`, `block_id`, `floor`, `category_id`) + pure-Java TF-IDF Cosine Similarity & Jaccard token overlap on issue descriptions.
4. **Community Impact Scoring `(I * S) + A`:** Explainable priority score combining unique affected students (`I`), configurable category severity weight (`S`), and hours open × multiplier (`A`).
5. **Evidence-Gated Student Verification:** Staff must attach repair notes/files before requesting verification; students confirm closure or reopen with mandatory feedback.

## Quickstart

### 1. Initialize MySQL Schema
```powershell
mysql -u root -p < schema.sql
```
Copy `.env.example` to `.env` and set your `DB_USER` and `DB_PASSWORD`.

### 2. Compile & Run Core Java Backend (Port 8080)
```powershell
.\scripts\run-backend.ps1
```
*(First startup automatically seeds sample hostels, blocks, categories, users, and demo issues if empty.)*

### 3. Run React Frontend (Port 5173)
```powershell
cd frontend
npm install
npm run dev
```

### Demo Accounts
- **Student:** `kaustubh@siskanri.edu` / `Student@123`
- **Warden:** `warden@siskanri.edu` / `Warden@123`
- **Maintenance Staff:** `ramesh.staff@siskanri.edu` / `Staff@123`
