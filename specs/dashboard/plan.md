# Admin Financial Analytics Dashboard – Implementation Plan

## Goal
Build the **Admin Dashboard** at `/admin/dashboard` delivering real-time KPI cards, revenue & sign-up trend charts, top-5 courses, pending instructor approvals, date-range filtering, and CSV export — all wrapped in the existing dark-green (`#045e3f`) glass-morphism admin theme.

---

## Key Findings from Codebase

| Discovery | Impact |
|-----------|--------|
| `analyticsService.getAdminAnalytics()` already returns `financials`, `growth`, `topCourses` | Extend (not replace) with date-range support & pending approvals |
| Existing route `GET /api/v1/admin/analytics` uses `authorizeRole("admin","manager")` | New dashboard route will mirror this pattern |
| `json2csv` is **already installed** (package.json line 31) | CSV export utility is ready to write |
| Recharts is **NOT** in `package.json` | Must install Recharts for charts |
| TailwindCSS v4 is in devDependencies | All styling uses Tailwind utility classes (confirmed OK) |
| Redux store only has `authSlice` | Add new `adminDashboardSlice` to the store |
| Router has a placeholder `div` at `/admin/dashboard` | Replace with real `<AdminDashboard />` component |
| `User.teacherProfile.isApproved` field exists | Pending approvals query is straightforward |
| No `adminDashboardController.js` yet | Create new dedicated controller |

---

## Open Questions

> [!IMPORTANT]
> No blocking questions — all assumptions below are consistent with existing code patterns. Implementation can proceed immediately.

- **Date-range filter**: Backend will accept `?startDate=&endDate=` ISO strings; defaults to last 30 days when omitted. ✅
- **Monthly goal**: Displayed as a static gauge (e.g., "Revenue goal: 50M VND") using a hardcoded target for now. Can be made configurable later. ✅
- **Approve/Reject**: Uses `PATCH /api/v1/admin/instructors/:id/approve` and `.../reject` (new routes). ✅
- **Recharts install**: Will install `recharts` via npm as part of implementation. ✅

---

## Proposed Changes

### Backend

---

#### [MODIFY] [analyticsService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/analyticsService.js)
- Add `startDate` / `endDate` parameters to `getAdminAnalytics(startDate, endDate)`
- Add `getSignUpTrend(startDate, endDate)` — aggregates new user registrations by day
- Add `getRevenueTrend(startDate, endDate)` — aggregates paid orders revenue by day
- Add `getPendingInstructorApprovals()` — fetches users with `role === 'teacher' && teacherProfile.isApproved === false`
- Expose `approveInstructor(userId)` / `rejectInstructor(userId)` helpers (toggle `isApproved`)

#### [NEW] [adminDashboardController.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/controllers/adminDashboardController.js)
Single controller with two handler functions:
- `getDashboard(req, res)` — reads `?startDate&endDate&export` query params, calls service methods, returns unified JSON or triggers CSV download
- `patchInstructorApproval(req, res)` — calls `approveInstructor` or `rejectInstructor` based on `req.params.action`

#### [NEW] [exportCsv.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/utils/exportCsv.js)
Thin wrapper around `json2csv` that builds a multi-section CSV string:
- Section 1: KPI summary (single row)
- Section 2: Sign-up trend (one row per day)
- Section 3: Revenue trend (one row per day)
- Section 4: Top courses (one row per course)
- Section 5: Pending instructor approvals

#### [MODIFY] [api.js (routes)](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/routes/api.js)
Add three new routes in the Admin section:
```
GET  /admin/dashboard         → verifyToken, authorizeRole("admin"), getDashboard
PATCH /admin/instructors/:id/approve → verifyToken, authorizeRole("admin"), patchInstructorApproval (action: approve)
PATCH /admin/instructors/:id/reject  → verifyToken, authorizeRole("admin"), patchInstructorApproval (action: reject)
```

---

### Frontend

---

#### Install Recharts
```bash
npm install recharts
```

#### [NEW] [adminDashboardSlice.js](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/store/adminDashboardSlice.js)
Redux Toolkit slice with:
- State: `{ data, loading, error, dateRange: { startDate, endDate } }`
- `fetchDashboard(dateRange)` async thunk → calls `GET /api/v1/admin/dashboard`
- `exportDashboard(dateRange)` async thunk → calls same endpoint with `?export=true`, triggers `URL.createObjectURL` download, revokes URL after

#### [MODIFY] [store/index.js](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/store/index.js)
Register `adminDashboard` reducer.

#### [MODIFY] [services/api.js](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/services/api.js)
Add admin dashboard API helpers:
- `getAdminDashboard(params)` — GET with date query params
- `getAdminDashboardExport(params)` — GET with `export=true`, returns raw `Response` (blob)
- `approveInstructor(userId)` — PATCH `.../approve`
- `rejectInstructor(userId)` — PATCH `.../reject`

#### [NEW] Dashboard page and components under `src/pages/Admin/Dashboard/`
Structure:
```
Dashboard/
  index.jsx                  ← main page (fetches data, wires Redux)
  components/
    KPICard.jsx              ← glass-morphism metric tile
    DateRangeSelector.jsx    ← preset + custom date inputs
    ExportButton.jsx         ← triggers CSV download
    RevenueChart.jsx         ← Recharts LineChart, dark-green theme
    SignUpChart.jsx          ← Recharts BarChart, dark-green theme
    TopCoursesSidebar.jsx    ← ranked course list with thumbnails
    PendingApprovalsTable.jsx← instructor approval table with Approve/Reject
    GoalProgress.jsx         ← progress bar toward monthly revenue goal
```

**KPICard** — 4 cards: Total Revenue, Platform Commission, Instructor Payouts, Net Profit (= Commission). Glass background `rgba(255,255,255,0.08)`, backdrop-blur, accent text in `#0f7652`.

**DateRangeSelector** — preset buttons (Today, 7D, 30D, 90D, Custom). Custom shows two `<input type="date">` fields. On change, dispatches `fetchDashboard`.

**ExportButton** — in the `AdminLayout` header area via React Context or a portal when on `/admin/dashboard`.

**RevenueChart / SignUpChart** — Recharts `ResponsiveContainer` with `stroke: '#0f7652'`, dark tooltip, grid with `stroke: 'rgba(255,255,255,0.1)'`.

**PendingApprovalsTable** — columns: Avatar, Name, Email, Request Date, Actions. Approve button in `#0f7652`, Reject in `rgba(255,255,255,0.15)` with red text. On action: optimistic UI update + API call + toast feedback.

#### [MODIFY] [router/index.jsx](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/router/index.jsx)
Replace the placeholder `<div>` at `path: 'dashboard'` under Admin routes with `<AdminDashboard />`.

---

## API Response Schema

`GET /api/v1/admin/dashboard?startDate=2025-06-01&endDate=2025-06-27`

```json
{
  "summary": {
    "totalRevenue": 12500000,
    "platformFee": 3750000,
    "teacherPayout": 8750000,
    "totalOrders": 142,
    "totalUsers": 1024,
    "totalTeachers": 38,
    "totalCourses": 56,
    "publishedCourses": 44
  },
  "signUpTrend": [
    { "date": "2025-06-01", "count": 12 }
  ],
  "revenueTrend": [
    { "date": "2025-06-01", "revenue": 450000 }
  ],
  "topCourses": [
    { "_id": "...", "title": "IELTS Starter", "salesCount": 34, "totalRevenue": 3400000, "thumbnailUrl": "..." }
  ],
  "pendingInstructorApprovals": [
    { "_id": "...", "username": "...", "email": "...", "profile": { "fullName": "..." }, "createdAt": "..." }
  ],
  "monthlyGoal": {
    "target": 50000000,
    "achieved": 12500000,
    "percentage": 25
  }
}
```

---

## Verification Plan

### Automated
- No automated tests are in the project today; manual verification only.

### Manual Tests
1. Log in as admin, navigate to `/admin/dashboard`.
2. Verify 4 KPI cards show correct numbers with dark-green glass styling.
3. Change date range via presets (7D, 30D) — charts and KPIs update.
4. Use Custom date range — data filters correctly.
5. Click **Export** — `admin-dashboard-report.csv` downloads, contains all 5 sections.
6. Click **Approve** on a pending instructor — row disappears optimistically; API confirms change.
7. Click **Reject** on a pending instructor — same flow.
8. Resize viewport — cards stack to 1-2 columns, charts stay scrollable on mobile.
9. Check dark-green styling consistency: sidebar `#045e3f`, active nav `#0f7652`, hover `#066a48`, glass cards.

---

**Once approved, implementation starts with the backend layer (service → controller → routes), then the Redux slice, then the UI components.**
