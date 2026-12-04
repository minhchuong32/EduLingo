/**
 * exportCsv.js
 *
 * Builds a multi-section CSV string from the admin dashboard payload.
 * Uses plain string building to avoid any json2csv version compatibility issues.
 */

/**
 * Escape a cell value for CSV (wraps in quotes if it contains comma/newline/quote).
 */
const escapeCell = (value) => {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes("\n") || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const rowToLine = (values) => values.map(escapeCell).join(",");

/**
 * Build the full multi-section CSV from a dashboard data object.
 *
 * @param {Object} data – the JSON returned by analyticsService.getAdminAnalytics()
 * @returns {string} CSV string
 */
const buildDashboardCsv = (data) => {
  const lines = [];

  // ── Section 1: KPI Summary ──────────────────────────────────────────────
  lines.push("## Section 1: KPI Summary");
  lines.push(rowToLine([
    "Total Revenue (VND)",
    "Platform Fee (VND)",
    "Teacher Payout (VND)",
    "Total Orders",
    "Total Users",
    "Total Teachers",
    "Total Courses",
    "Published Courses",
  ]));
  const s = data.summary || {};
  lines.push(rowToLine([
    s.totalRevenue,
    s.platformFee,
    s.teacherPayout,
    s.totalOrders,
    s.totalUsers,
    s.totalTeachers,
    s.totalCourses,
    s.publishedCourses,
  ]));
  lines.push("");

  // ── Section 2: Monthly Goal ─────────────────────────────────────────────
  lines.push("## Section 2: Monthly Revenue Goal");
  lines.push(rowToLine(["Target (VND)", "Achieved (VND)", "Progress (%)"]));
  const g = data.monthlyGoal || {};
  lines.push(rowToLine([g.target, g.achieved, g.percentage]));
  lines.push("");

  // ── Section 3: Sign-up Trend ────────────────────────────────────────────
  lines.push("## Section 3: Daily Sign-up Trend");
  lines.push(rowToLine(["Date", "New Users"]));
  (data.signUpTrend || []).forEach((row) => {
    lines.push(rowToLine([row.date, row.count]));
  });
  lines.push("");

  // ── Section 4: Revenue Trend ────────────────────────────────────────────
  lines.push("## Section 4: Daily Revenue Trend");
  lines.push(rowToLine(["Date", "Revenue (VND)"]));
  (data.revenueTrend || []).forEach((row) => {
    lines.push(rowToLine([row.date, row.revenue]));
  });
  lines.push("");

  // ── Section 5: Top Courses ──────────────────────────────────────────────
  lines.push("## Section 5: Top Courses");
  lines.push(rowToLine(["Course Title", "Sales Count", "Total Revenue (VND)"]));
  (data.topCourses || []).forEach((c) => {
    lines.push(rowToLine([c.title, c.salesCount, c.totalRevenue]));
  });
  lines.push("");

  // ── Section 6: Pending Instructor Approvals ─────────────────────────────
  lines.push("## Section 6: Pending Instructor Approvals");
  lines.push(rowToLine(["Full Name", "Username", "Email", "Registered At"]));
  (data.pendingInstructorApprovals || []).forEach((u) => {
    lines.push(rowToLine([
      u.profile?.fullName || "",
      u.username,
      u.email,
      u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 10) : "",
    ]));
  });

  return lines.join("\r\n");
};

module.exports = { buildDashboardCsv };
