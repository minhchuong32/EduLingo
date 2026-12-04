const Post = require("../models/Post");
const Comment = require("../models/Comment");
const User = require("../models/User");
const Event = require("../models/Event");
const emailService = require("../services/emailService");
const httpStatus = require("http-status").status || require("http-status");

const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("author", "username profile.fullName profile.avatarUrl")
      .sort({ createdAt: -1 });

    const postIds = posts.map((p) => p._id);
    const commentCounts = await Comment.aggregate([
      { $match: { post: { $in: postIds } } },
      { $group: { _id: "$post", count: { $sum: 1 } } },
    ]);

    const commentCountsMap = {};
    commentCounts.forEach((c) => {
      commentCountsMap[c._id.toString()] = c.count;
    });

    const currentUserId = req.user ? req.user.id : null;

    const formattedPosts = posts.map((post) => {
      const likesCount = post.likes ? post.likes.length : 0;
      const liked = currentUserId && post.likes ? post.likes.includes(currentUserId) : false;
      const commentsCount = commentCountsMap[post._id.toString()] || 0;

      return {
        id: post._id,
        author: {
          name: post.author?.profile?.fullName || post.author?.username || "Thành viên",
          avatar: post.author?.profile?.avatarUrl || "default-avatar.png",
        },
        authorId: post.author?._id,
        time: post.createdAt,
        category: post.category || "Discussion",
        title: post.title,
        content: post.content,
        likes: likesCount,
        comments: commentsCount,
        liked: liked,
      };
    });

    return res.status(httpStatus.OK).json(formattedPosts);
  } catch (error) {
    console.error("Error in getAllPosts:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi lấy danh sách bài viết." });
  }
};

const createPost = async (req, res) => {
  try {
    const { title, content, category } = req.body;
    const authorId = req.user.id;

    const post = new Post({
      author: authorId,
      title,
      content,
      category: category || "Discussion",
      likes: [],
    });

    await post.save();

    await post.populate("author", "username profile.fullName profile.avatarUrl");

    const formattedPost = {
      id: post._id,
      author: {
        name: post.author?.profile?.fullName || post.author?.username || "Thành viên",
        avatar: post.author?.profile?.avatarUrl || "default-avatar.png",
      },
      authorId: post.author?._id,
      time: post.createdAt,
      category: post.category,
      title: post.title,
      content: post.content,
      likes: 0,
      comments: 0,
      liked: false,
    };

    return res.status(httpStatus.CREATED).json(formattedPost);
  } catch (error) {
    console.error("Error in createPost:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi đăng bài viết." });
  }
};

const toggleLikePost = async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bài viết." });
    }

    const userIndex = post.likes.indexOf(userId);
    let liked = false;

    if (userIndex === -1) {
      post.likes.push(userId);
      liked = true;
    } else {
      post.likes.splice(userIndex, 1);
      liked = false;
    }

    await post.save();

    return res.status(httpStatus.OK).json({
      likes: post.likes.length,
      liked: liked,
    });
  } catch (error) {
    console.error("Error in toggleLikePost:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi xử lý thích bài viết." });
  }
};

const getPostComments = async (req, res) => {
  try {
    const postId = req.params.id;
    const comments = await Comment.find({ post: postId })
      .populate("author", "username profile.fullName profile.avatarUrl")
      .sort({ createdAt: 1 });

    const formattedComments = comments.map((comment) => ({
      id: comment._id,
      content: comment.content,
      time: comment.createdAt,
      author: {
        name: comment.author?.profile?.fullName || comment.author?.username || "Thành viên",
        avatar: comment.author?.profile?.avatarUrl || "default-avatar.png",
      },
    }));

    return res.status(httpStatus.OK).json(formattedComments);
  } catch (error) {
    console.error("Error in getPostComments:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi lấy danh sách bình luận." });
  }
};

const createComment = async (req, res) => {
  try {
    const postId = req.params.id;
    const { content } = req.body;
    const authorId = req.user.id;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bài viết." });
    }

    const comment = new Comment({
      post: postId,
      author: authorId,
      content,
    });

    await comment.save();

    await comment.populate("author", "username profile.fullName profile.avatarUrl");

    const formattedComment = {
      id: comment._id,
      content: comment.content,
      time: comment.createdAt,
      author: {
        name: comment.author?.profile?.fullName || comment.author?.username || "Thành viên",
        avatar: comment.author?.profile?.avatarUrl || "default-avatar.png",
      },
    };

    // Publish POST_COMMENTED event to Redis Stream if someone else comments on their post
    if (post.author && post.author.toString() !== authorId.toString()) {
      try {
        const { publishEvent } = require("../services/redisStreamService");
        const { NOTIFICATION_EVENT_TYPES } = require("../utils/notificationConstants");

        const commenterName = comment.author?.profile?.fullName || comment.author?.username || "Thành viên";
        await publishEvent("mystream:notifications", {
          eventType: NOTIFICATION_EVENT_TYPES.POST_COMMENTED,
          recipientId: post.author.toString(),
          payload: {
            postId: post._id.toString(),
            postTitle: post.title,
            commentId: comment._id.toString(),
            authorId: authorId.toString(),
            authorName: commenterName,
          },
          createdAt: new Date().toISOString()
        });
      } catch (streamError) {
        console.error("Lỗi khi publish event bình luận bài viết vào Redis Stream:", streamError);
      }
    }

    return res.status(httpStatus.CREATED).json(formattedComment);
  } catch (error) {
    console.error("Error in createComment:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi gửi bình luận." });
  }
};

const deletePost = async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;
    const userRole = req.user.role;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bài viết." });
    }

    if (post.author.toString() !== userId && userRole !== "admin" && userRole !== "manager") {
      return res.status(httpStatus.FORBIDDEN).json({
        message: "Bạn không có quyền xóa bài viết này.",
      });
    }

    await Post.findByIdAndDelete(postId);
    await Comment.deleteMany({ post: postId });

    return res.status(httpStatus.OK).json({ message: "Xóa bài viết thành công." });
  } catch (error) {
    console.error("Error in deletePost:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi xóa bài viết." });
  }
};
const getTopContributors = async (req, res) => {
  try {
    const topContributors = await Post.aggregate([
      {
        $group: {
          _id: "$author",
          postCount: { $sum: 1 },
        },
      },
      {
        $sort: { postCount: -1 },
      },
      {
        $limit: 5,
      },
    ]);

    const populatedContributors = await User.populate(topContributors, {
      path: "_id",
      select: "username profile.fullName profile.avatarUrl",
    });

    const formattedContributors = populatedContributors
      .filter((c) => c._id)
      .map((c, index) => {
        const user = c._id;
        return {
          rank: index + 1,
          userId: user._id,
          name: user.profile?.fullName || user.username || "Thành viên",
          avatar: user.profile?.avatarUrl || "default-avatar.png",
          postCount: c.postCount,
          points: c.postCount * 100,
        };
      });

    return res.status(httpStatus.OK).json(formattedContributors);
  } catch (error) {
    console.error("Error in getTopContributors:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi lấy danh sách top đóng góp." });
  }
};
const registerEvent = async (req, res) => {
  try {
    const { title, month, day, time, location, duration, organizer, zoomLink } = req.body;
    const userId = req.user.id;

    // Fetch user details
    const user = await User.findById(userId);
    if (!user) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy người dùng." });
    }

    const email = user.email;
    const fullName = user.profile?.fullName || user.username || "Thành viên";

    // Send the email
    await emailService.sendEventRegistrationEmail(email, fullName, title, {
      month,
      day,
      time,
      location,
      duration,
      organizer,
      zoomLink,
    });

    return res.status(httpStatus.OK).json({ message: "Đăng ký sự kiện thành công! Vui lòng kiểm tra email của bạn." });
  } catch (error) {
    console.error("Error in registerEvent controller:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi đăng ký sự kiện và gửi email." });
  }
};

const getEvents = async (req, res) => {
  try {
    let events = await Event.find();
    if (events.length === 0) {
      const defaultEvents = [
        {
          title: "Workshop: Phá đảo Listening",
          month: "TH11",
          day: "24",
          time: "20:00",
          location: "Trực tuyến Zoom",
          duration: "90 phút",
          organizer: "Đội ngũ chuyên gia EduLingo",
          description: "Một buổi chia sẻ chuyên sâu về các phương pháp luyện nghe tiếng Anh hiệu quả, cách khắc phục lỗi phân tâm khi nghe và cách tối ưu điểm số phần Listening. Bạn sẽ được cung cấp tài liệu tự học và công thức luyện nghe độc quyền.",
          image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&auto=format&fit=crop&q=80",
          zoomLink: "https://zoom.us/j/84930194857?pwd=EduLingoListeningWorkshop",
        },
        {
          title: "Offline: Coffee & English Talk",
          month: "TH11",
          day: "28",
          time: "09:00",
          location: "Cà phê HighLands, Quận 1, TP.HCM",
          duration: "180 phút",
          organizer: "CLB Tiếng Anh EduLingo",
          description: "Cơ hội gặp gỡ, giao lưu và nói chuyện tiếng Anh trong không gian quán cà phê thoải mái. Buổi offline có sự tham gia của các giáo viên bản xứ, giúp bạn luyện nói phản xạ, sửa phát âm và mở rộng mối quan hệ.",
          image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=80",
          zoomLink: "https://zoom.us/j/91029384756?pwd=EduLingoCoffeeTalk",
        }
      ];
      events = await Event.insertMany(defaultEvents);
    }
    return res.status(httpStatus.OK).json(events);
  } catch (error) {
    console.error("Error in getEvents:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi lấy danh sách sự kiện." });
  }
};

const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, month, day, time, location, duration, organizer, description, image, zoomLink } = req.body;

    if (req.user.role !== "admin") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền sửa thông tin sự kiện." });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      id,
      { title, month, day, time, location, duration, organizer, description, image, zoomLink },
      { new: true }
    );

    if (!updatedEvent) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy sự kiện." });
    }

    return res.status(httpStatus.OK).json(updatedEvent);
  } catch (error) {
    console.error("Error in updateEvent:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi cập nhật thông tin sự kiện." });
  }
};

module.exports = {
  getAllPosts,
  createPost,
  toggleLikePost,
  getPostComments,
  createComment,
  deletePost,
  getTopContributors,
  registerEvent,
  getEvents,
  updateEvent,
};
