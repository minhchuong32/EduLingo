const User = require("../models/User");
const httpStatus = require("http-status").status || require("http-status");

const getLeaderboard = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const type = req.query.type || 'friends';

    const allUsers = await User.find({ role: "user" })
      .select("username profile.fullName profile.avatarUrl xp")
      .sort({ xp: -1 });

    const currentUserIndex = allUsers.findIndex(u => u._id.toString() === currentUserId.toString());
    const currentUserRank = currentUserIndex !== -1 ? currentUserIndex + 1 : allUsers.length + 1;

    let selectedUsers = [];

    if (type === 'global') {
      selectedUsers = allUsers;
    } else {
      if (currentUserIndex !== -1) {
        const start = Math.max(0, currentUserIndex - 3);
        const end = Math.min(allUsers.length, currentUserIndex + 4);
        selectedUsers = allUsers.slice(start, end);
      } else {
        selectedUsers = allUsers.slice(0, 10);
      }
    }

    const formattedLeaderboard = selectedUsers.map(user => {
      const idx = allUsers.findIndex(u => u._id.toString() === user._id.toString());
      const rank = idx !== -1 ? idx + 1 : 999;
      
      let xpText = `${user.xp || 0} XP`;
      if (user.xp >= 1000) {
        xpText = `${(user.xp / 1000).toFixed(1)}k XP`;
      }

      return {
        rank,
        name: user.profile?.fullName || user.username || "Thành viên",
        xp: xpText,
        avatar: user.profile?.avatarUrl || "default-avatar.png",
        isUser: user._id.toString() === currentUserId.toString(),
        trophyColor: rank === 1 ? 'text-yellow-500' : rank === 2 ? 'text-gray-400' : rank === 3 ? 'text-amber-600' : ''
      };
    });

    return res.status(httpStatus.OK).json({
      leaderboard: formattedLeaderboard,
      userRank: currentUserRank,
      userXp: allUsers[currentUserIndex]?.xp || 0
    });
  } catch (error) {
    console.error("Error in getLeaderboard:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi lấy bảng xếp hạng." });
  }
};

module.exports = {
  getLeaderboard
};
