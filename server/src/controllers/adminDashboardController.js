const analyticsService = require("../services/analyticsService");
const { buildDashboardCsv } = require("../utils/exportCsv");
const httpStatus = require("http-status").status || require("http-status");

/**
 * GET /api/v1/admin/dashboard?startDate=&endDate=&export=true
 *
 * Returns the unified dashboard payload (JSON) or triggers a CSV download
 * when ?export=true is present.
 */
exports.getDashboard = async (req, res) => {
  try {
    // Default to last 30 days if no range provided
    const endDate = req.query.endDate || new Date().toISOString();
    const defaultStart = new Date();
    defaultStart.setDate(defaultStart.getDate() - 30);
    const startDate = req.query.startDate || defaultStart.toISOString();

    const data = await analyticsService.getAdminAnalytics(startDate, endDate);

    if (req.query.export === "true") {
      const csv = buildDashboardCsv(data);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="admin-dashboard-${new Date().toISOString().slice(0, 10)}.csv"`
      );
      return res.send(csv);
    }

    return res.status(httpStatus.OK).json(data);
  } catch (error) {
    console.error("[adminDashboardController] getDashboard error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};

/**
 * PATCH /api/v1/admin/instructors/:id/approve
 * PATCH /api/v1/admin/instructors/:id/reject
 *
 * Approves or rejects a pending instructor application.
 * The `action` parameter is injected by the route definition.
 */
exports.patchInstructorApproval = (action) => async (req, res) => {
  try {
    const { id } = req.params;

    let updated;
    if (action === "approve") {
      updated = await analyticsService.approveInstructor(id);
    } else {
      updated = await analyticsService.rejectInstructor(id);
    }

    if (!updated) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Instructor not found." });
    }

    return res.status(httpStatus.OK).json({
      message: action === "approve" ? "Instructor approved." : "Instructor rejected.",
      user: updated,
    });
  } catch (error) {
    console.error("[adminDashboardController] patchInstructorApproval error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};
