const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const httpStatus = require("http-status").status;

/**
 * GET /api/v1/admin/users
 * Lấy danh sách người dùng với phân trang và lọc
 */
const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const { role, status, search, sort } = req.query;

    const query = {};

    // Lọc theo role: 'user' (học viên), 'teacher' (giáo viên)
    if (role && role !== "all") {
      query.role = role;
    } else {
      // Mặc định chỉ lấy user và teacher, không lấy admin
      query.role = { $in: ["user", "teacher"] };
    }

    // Lọc theo trạng thái
    if (status === "active") {
      query.isBanned = false;
    } else if (status === "banned") {
      query.isBanned = true;
    } else if (status === "unverified") {
      query.isVerified = false;
    }

    // Tìm kiếm theo tên, email, username
    if (search && search.trim()) {
      query.$or = [
        { username: { $regex: search.trim(), $options: "i" } },
        { email: { $regex: search.trim(), $options: "i" } },
        { "profile.fullName": { $regex: search.trim(), $options: "i" } },
      ];
    }

    // Sắp xếp
    let sortOption = { createdAt: -1 }; // Mặc định mới nhất trước
    if (sort === "oldest") sortOption = { createdAt: 1 };
    else if (sort === "lastLogin") sortOption = { lastLogin: -1 };

    const [users, total, unverifiedCount] = await Promise.all([
      User.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .select("-password -otp -googleId")
        .lean(),
      User.countDocuments(query),
      User.countDocuments({ isVerified: false, role: { $in: ["user", "teacher"] } }),
    ]);

    return res.status(httpStatus.OK).json({
      users,
      total,
      unverifiedCount,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("adminUserController.getAllUsers error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy danh sách người dùng.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/admin/users/stats
 * Lấy thống kê nhanh về người dùng
 */
const getUserStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [total, activeToday, unverified, banned] = await Promise.all([
      User.countDocuments({ role: { $in: ["user", "teacher"] } }),
      User.countDocuments({
        role: { $in: ["user", "teacher"] },
        lastLogin: { $gte: today },
      }),
      User.countDocuments({
        role: { $in: ["user", "teacher"] },
        isVerified: false,
      }),
      User.countDocuments({
        role: { $in: ["user", "teacher"] },
        isBanned: true,
      }),
    ]);

    // Đếm số người dùng tháng này (để tính tăng trưởng)
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const newThisMonth = await User.countDocuments({
      role: { $in: ["user", "teacher"] },
      createdAt: { $gte: startOfMonth },
    });

    // Đếm tháng trước
    const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const newLastMonth = await User.countDocuments({
      role: { $in: ["user", "teacher"] },
      createdAt: { $gte: startOfLastMonth, $lt: startOfMonth },
    });

    const growthPercent =
      newLastMonth > 0
        ? Math.round(((newThisMonth - newLastMonth) / newLastMonth) * 100)
        : newThisMonth > 0 ? 100 : 0;

    return res.status(httpStatus.OK).json({
      total,
      activeToday,
      unverified,
      banned,
      newThisMonth,
      growthPercent,
    });
  } catch (error) {
    console.error("adminUserController.getUserStats error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy thống kê người dùng.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/admin/users/:id
 * Lấy chi tiết một người dùng
 */
const getUserDetail = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password -otp -googleId")
      .lean();

    if (!user) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy người dùng." });
    }

    // Nếu là học viên, lấy số khóa học đã đăng ký
    let enrollmentCount = 0;
    if (user.role === "user") {
      enrollmentCount = await Enrollment.countDocuments({ userId: user._id });
    }

    return res.status(httpStatus.OK).json({ user: { ...user, enrollmentCount } });
  } catch (error) {
    console.error("adminUserController.getUserDetail error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy thông tin người dùng.",
      error: error.message,
    });
  }
};

/**
 * PATCH /api/v1/admin/users/:id/ban
 * Khóa hoặc mở khóa tài khoản người dùng
 */
const toggleBanUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy người dùng." });
    }

    // Không cho phép khóa tài khoản admin
    if (user.role === "admin") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Không thể khóa tài khoản admin." });
    }

    user.isBanned = !user.isBanned;
    await user.save();

    return res.status(httpStatus.OK).json({
      message: user.isBanned
        ? `Đã khóa tài khoản ${user.username}.`
        : `Đã mở khóa tài khoản ${user.username}.`,
      isBanned: user.isBanned,
    });
  } catch (error) {
    console.error("adminUserController.toggleBanUser error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi cập nhật trạng thái người dùng.",
      error: error.message,
    });
  }
};

module.exports = {
  getAllUsers,
  getUserStats,
  getUserDetail,
  toggleBanUser,
};
