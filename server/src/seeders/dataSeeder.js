const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });

const User = require("../models/User");
const Course = require("../models/Course");
const FlashcardSet = require("../models/FlashcardSet");
const Card = require("../models/Card");
const Lesson = require("../models/Lesson");
const Enrollment = require("../models/Enrollment");
const Order = require("../models/Order");
const Revenue = require("../models/Revenue");
const { StudySession, SessionAnswer } = require("../models/StudySession");
const CardProgress = require("../models/CardProgress");
const UserStreak = require("../models/UserStreak");
const UserStudyProgress = require("../models/UserStudyProgress");
const connectDB = require("../config/configdb");

// IMPORT DỮ LIỆU TỪ FILE FLASHCARD_SEED_DATA.JS
const { allSets } = require("./flashcard_seed_data");

const seedAll = async () => {
  try {
    console.log("⏳ Bắt đầu kết nối Database...");
    await connectDB();

    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log("✈️ Database already has data. Skipping seed.");
      return;
    }

    // Xóa index cũ bị lỗi (nếu có)
    try { await Course.collection.dropIndex("slug_1"); } catch (e) { }

    console.log("🗑️ Đang xóa toàn bộ dữ liệu cũ...");
    await Promise.all([
      User.deleteMany(), Course.deleteMany(), FlashcardSet.deleteMany(),
      Card.deleteMany(), Lesson.deleteMany(), Enrollment.deleteMany(),
      Order.deleteMany(), Revenue.deleteMany(), StudySession.deleteMany(),
      SessionAnswer.deleteMany(), CardProgress.deleteMany(),
      UserStreak.deleteMany(), UserStudyProgress.deleteMany(),
    ]);

    // ═══════════════ 1. USERS ═══════════════
    const hashedPassword = await bcrypt.hash("123456", 10);
    const users = await User.insertMany([
      {
        username: "admin_system", email: "admin@flashlearn.vn", password: hashedPassword,
        role: "admin", isVerified: true,
        profile: { fullName: "Quản Trị Viên", bio: "Admin hệ thống FlashLearn" },
      },
      {
        username: "nguyenvanan", email: "an.nguyen@flashlearn.vn", password: hashedPassword,
        role: "teacher", isVerified: true,
        profile: { fullName: "Nguyễn Văn An", bio: "Giảng viên IELTS 8.0" },
        teacherProfile: { bio: "10 năm kinh nghiệm giảng dạy IELTS", expertise: ["IELTS", "Giao tiếp"], bankAccount: "1234567890", bankName: "Vietcombank", revenueShare: 0.7, isApproved: true },
      },
      {
        username: "tranthibich", email: "bich.tran@flashlearn.vn", password: hashedPassword,
        role: "teacher", isVerified: true,
        profile: { fullName: "Trần Thị Bích", bio: "Chuyên gia TOEIC 990" },
        teacherProfile: { bio: "Chuyên gia luyện thi TOEIC", expertise: ["TOEIC", "Ngữ pháp"], bankAccount: "0987654321", bankName: "Techcombank", revenueShare: 0.7, isApproved: true },
      },
      {
        username: "levanminh", email: "minh.le@gmail.com", password: hashedPassword,
        role: "user", isVerified: true,
        profile: { fullName: "Lê Văn Minh", bio: "Sinh viên năm 3 CNTT", phoneNumber: "0901234567", learningGoal: "TOEIC", level: "A2" },
      },
      {
        username: "phamthilan", email: "lan.pham@gmail.com", password: hashedPassword,
        role: "user", isVerified: true,
        profile: { fullName: "Phạm Thị Lan", bio: "Nhân viên văn phòng", phoneNumber: "0912345678", learningGoal: "Giao tiếp", level: "B1" },
      },
      {
        username: "hoangducnam", email: "nam.hoang@gmail.com", password: hashedPassword,
        role: "user", isVerified: true,
        profile: { fullName: "Hoàng Đức Nam", bio: "Kỹ sư phần mềm", phoneNumber: "0923456789", learningGoal: "Công việc", level: "B2" },
      },
    ]);
    const teachers = users.filter(u => u.role === "teacher");
    console.log(`✅ Seeded ${users.length} Users (1 admin, 2 teachers, 3 students)`);

    // ═══════════════ 2. COURSES (15 khóa) ═══════════════
    const now = new Date();
    const courses = await Course.insertMany([
      // --- Nhóm KHUYẾN MÃI (5 khóa) ---
      {
        teacherId: teachers[0]._id, title: "IELTS Speaking – Chinh phục Band 7.0",
        description: "Khóa học luyện Speaking IELTS từ cơ bản đến nâng cao, cam kết đầu ra Band 7.0.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924539/IELTS_Speaking_Chinh_ph%E1%BB%A5c_Band_7.0_xgyqyl.webp",
        category: "IELTS", level: "intermediate", tags: ["ielts", "speaking"],
        price: 1200000, discountPrice: 599000, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 30 * 86400000),
        createdAt: new Date(now.getTime() - 30 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[1]._id, title: "TOEIC Listening – Từ 400 lên 700+",
        description: "Phương pháp nghe hiểu TOEIC hiệu quả, tăng 300 điểm chỉ trong 2 tháng.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924539/TOEIC_Listening_T%E1%BB%AB_400_l%C3%AAn_700_sdh9i9.jpg",
        category: "TOEIC", level: "beginner", tags: ["toeic", "listening"],
        price: 800000, discountPrice: 399000, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 25 * 86400000),
        createdAt: new Date(now.getTime() - 25 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[0]._id, title: "Tiếng Anh Giao Tiếp Cho Người Đi Làm",
        description: "Học giao tiếp thực tế qua các tình huống công sở chuyên nghiệp.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924540/Ti%E1%BA%BFng_Anh_Giao_Ti%E1%BA%BFp_Cho_Ng%C6%B0%E1%BB%9Di_%C4%90i_L%C3%A0m_j8apxp.webp",
        category: "Giao tiếp", level: "intermediate", tags: ["giao-tiep", "work"],
        price: 1500000, discountPrice: 799000, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 22 * 86400000),
        createdAt: new Date(now.getTime() - 22 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[1]._id, title: "Luyện Viết IELTS Writing Task 1 & 2",
        description: "Phân tích đề bài, lập dàn ý và phát triển ý tưởng đạt band 6.5+.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924540/Luy%E1%BB%87n_Vi%E1%BA%BFt_IELTS_Writing_Task_1_2_oyyi2j.jpg",
        category: "IELTS", level: "intermediate", tags: ["ielts", "writing"],
        price: 1350000, discountPrice: 699000, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 20 * 86400000),
        createdAt: new Date(now.getTime() - 20 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[0]._id, title: "Từ Vựng Tiếng Anh Giao Tiếp Cơ Bản",
        description: "Học 500 từ vựng thông dụng nhất dùng trong đời sống hàng ngày.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924539/T%E1%BB%AB_V%E1%BB%B1ng_Ti%E1%BA%BFng_Anh_Giao_Ti%E1%BA%BFp_C%C6%A1_B%E1%BA%A3n_y9nldb.webp",
        category: "Từ vựng", level: "beginner", tags: ["vocabulary", "communication"],
        price: 600000, discountPrice: 299000, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 18 * 86400000),
        createdAt: new Date(now.getTime() - 18 * 86400000),
        images: [],
      },

      // --- Nhóm BÁN CHẠY (5 khóa) ---
      {
        teacherId: teachers[0]._id, title: "Hack Não 1500 Từ Vựng Tiếng Anh",
        description: "Phương pháp ghi nhớ từ vựng bằng hình ảnh và âm thanh, nhớ lâu gấp 5 lần.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924539/Hack_N%C3%A3o_1500_T%E1%BB%AB_V%E1%BB%B1ng_Ti%E1%BA%BFng_Anh_fhaoa3.webp",
        category: "Từ vựng", level: "beginner", tags: ["vocabulary", "hack-nao"],
        price: 650000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 15 * 86400000),
        createdAt: new Date(now.getTime() - 15 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[1]._id, title: "Ngữ Pháp Tiếng Anh Trọn Đời",
        description: "Hệ thống ngữ pháp từ A-Z, dễ hiểu cho mọi trình độ.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924539/Ng%E1%BB%AF_Ph%C3%A1p_Ti%E1%BA%BFng_Anh_Tr%E1%BB%8Dn_%C4%90%E1%BB%9Di_b8jtj2.webp",
        category: "Ngữ pháp", level: "intermediate", tags: ["grammar", "foundation"],
        price: 450000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 10 * 86400000),
        createdAt: new Date(now.getTime() - 10 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[0]._id, title: "Bí Quyết Đạt Điểm Tuyệt Đối TOEIC 990",
        description: "Mẹo làm bài, tránh bẫy đề thi và quản lý thời gian thi hiệu quả.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924539/B%C3%AD_Quy%E1%BA%BFt_%C4%90%E1%BA%A1t_%C4%90i%E1%BB%83m_Tuy%E1%BB%87t_%C4%90%E1%BB%91i_TOEIC_990_wyugmi.jpg",
        category: "TOEIC", level: "advanced", tags: ["toeic", "990"],
        price: 1100000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 12 * 86400000),
        createdAt: new Date(now.getTime() - 12 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[1]._id, title: "English For Daily Life – Đời Sống Mỹ",
        description: "Giao tiếp tự nhiên như người bản xứ trong mọi bối cảnh thường ngày.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924541/English_For_Daily_Life_%C4%90%E1%BB%9Di_S%E1%BB%91ng_M%E1%BB%B9_twjtp3.jpg",
        category: "Giao tiếp", level: "beginner", tags: ["giao-tiep", "daily"],
        price: 500000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 9 * 86400000),
        createdAt: new Date(now.getTime() - 9 * 86400000),
        images: [],
      },
      {
        teacherId: teachers[0]._id, title: "IELTS Reading & Listening Masterclass",
        description: "Phương pháp nâng band đọc và nghe hiệu quả nhất được đúc kết từ cựu giám khảo.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781924538/IELTS_Reading_Listening_Masterclass_aqq9sx.webp",
        category: "IELTS", level: "advanced", tags: ["ielts", "reading", "listening"],
        price: 1600000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 14 * 86400000),
        createdAt: new Date(now.getTime() - 14 * 86400000),
        images: [],
      },

      // --- Nhóm MỚI NHẤT (5 khóa) ---
      {
        teacherId: teachers[0]._id, title: "Phát Âm Chuẩn Bản Xứ Trong 30 Ngày",
        description: "Luyện phát âm IPA chuẩn Anh-Mỹ với giáo viên bản ngữ.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781925442/Ph%C3%A1t_%C3%82m_Chu%E1%BA%A9n_B%E1%BA%A3n_X%E1%BB%A9_Trong_30_Ng%C3%A0y_ytjyly.png",
        category: "Phát âm", level: "beginner", tags: ["pronunciation", "ipa"],
        price: 550000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 2 * 3600000),
        createdAt: new Date(now.getTime() - 2 * 3600000),
        images: [],
      },
      {
        teacherId: teachers[1]._id, title: "Tiếng Anh Chuyên Ngành CNTT",
        description: "Từ vựng và giao tiếp tiếng Anh dành riêng cho dân IT.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1782136675/Ti%E1%BA%BFng_Anh_Chuy%C3%AAn_Ng%C3%A0nh_CNTT_ahxiwz.webp",
        category: "Chuyên ngành", level: "advanced", tags: ["it-english", "technical"],
        price: 900000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: now, createdAt: now,
        images: [],
      },
      {
        teacherId: teachers[0]._id, title: "Tiếng Anh Cho Người Mất Gốc Từ Đầu",
        description: "Xây dựng lại nền tảng phát âm, ngữ pháp và từ vựng cốt lõi cực kỳ đơn giản.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781925442/Ti%E1%BA%BFng_Anh_Cho_Ng%C6%B0%E1%BB%9Di_M%E1%BA%A5t_G%E1%BB%91c_T%E1%BB%AB_%C4%90%E1%BA%A7u_kagdup.jpg",
        category: "Ngữ pháp", level: "beginner", tags: ["mat-goc", "foundation"],
        price: 490000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 12 * 3600000),
        createdAt: new Date(now.getTime() - 12 * 3600000),
        images: [],
      },
      {
        teacherId: teachers[1]._id, title: "Luyện Thi TOEIC Speaking & Writing",
        description: "Khóa học định hướng 2 kỹ năng thi nói viết theo cấu trúc đề thi mới nhất.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781925441/Luy%E1%BB%87n_Thi_TOEIC_Speaking_Writing_dsrsyn.webp",
        category: "TOEIC", level: "intermediate", tags: ["toeic", "speaking", "writing"],
        price: 1250000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 5 * 3600000),
        createdAt: new Date(now.getTime() - 5 * 3600000),
        images: [],
      },
      {
        teacherId: teachers[0]._id, title: "English for Travel – Tiếng Anh Du Lịch",
        description: "Bộ câu hỏi và từ vựng thông dụng giúp bạn tự tin du lịch khắp năm châu.",
        thumbnailUrl: "https://res.cloudinary.com/dxlrsbkd9/image/upload/v1781925442/English_for_Travel_Ti%E1%BA%BFng_Anh_Du_L%E1%BB%8Bch_xespwd.jpg",
        category: "Giao tiếp", level: "beginner", tags: ["travel", "communication"],
        price: 400000, discountPrice: null, status: "published",
        totalEnrollments: 0, averageRating: 0, totalRatings: 0, views: 0,
        publishedAt: new Date(now.getTime() - 1 * 3600000),
        createdAt: new Date(now.getTime() - 1 * 3600000),
        images: [],
      },
    ]);
    console.log(`✅ Seeded ${courses.length} Courses (5 promo, 5 bestseller, 5 newest)`);

    // ═══════════════ 3 & 4. FLASHCARD SETS & CARDS (DỮ LIỆU THAY THẾ TỪ FILE) ═══════════════
    let seededSets = [];
    let cardDocsToInsert = [];

    for (let i = 0; i < allSets.length; i++) {
      const setData = allSets[i];
      const { cards: rawCards, ...setMeta } = setData;

      // Phân chia giáo viên tạo bộ thẻ xen kẽ tương tự logic cũ
      const creatorId = i % 2 === 0 ? teachers[0]._id : teachers[1]._id;

      // Tạo FlashcardSet Document
      const newSet = await FlashcardSet.create({
        ...setMeta,
        createdBy: creatorId,
        totalCards: rawCards.length,
        enrollCount: Math.floor(Math.random() * 150) + 50 // Giả lập lượt tham gia ngẫu nhiên
      });

      seededSets.push(newSet);

      // Chuẩn bị danh sách Card cho bộ thẻ này
      rawCards.forEach((card, index) => {
        cardDocsToInsert.push({
          setId: newSet._id,
          ...card,
          orderIndex: index
        });
      });
    }

    const cards = await Card.insertMany(cardDocsToInsert);
    console.log(`✅ Seeded ${seededSets.length} FlashcardSets và ${cards.length} Cards từ file dữ liệu mẫu.`);

    // ═══════════════ 5. LESSONS (3 bài/khóa) ═══════════════
    let lessonsData = [];
    courses.forEach((course, ci) => {
      for (let i = 0; i < 3; i++) {
        lessonsData.push({
          courseId: course._id,
          title: `Bài ${i + 1}: ${["Giới thiệu tổng quan", "Luyện tập chuyên sâu", "Kiểm tra & Đánh giá"][i]}`,
          description: `Nội dung bài ${i + 1} của khóa "${course.title}"`,
          orderIndex: i,
          type: i === 0 ? "video" : i === 1 ? "flashcard" : "quiz",
          // Liên kết khóa học với vòng lặp tuần hoàn các bộ thẻ vừa tạo (tối đa index của seededSets là 4)
          flashcardSetId: i === 1 ? seededSets[ci % seededSets.length]._id : null,
          videoDuration: i === 0 ? 1800 : 0,
          isFree: i === 0,
        });
      }
    });
    const lessons = await Lesson.insertMany(lessonsData);
    console.log(`✅ Seeded ${lessons.length} Lessons`);

    console.log("\n🎉 MASTER SEED HOÀN TẤT! Tất cả dữ liệu hiển thị đã được tạo thành công.");
  } catch (error) {
    console.error("❌ Lỗi khi Master Seed:", error);
    throw error;
  }
};

if (require.main === module) {
  (async () => {
    try {
      await seedAll();
      mongoose.connection.close();
      process.exit(0);
    } catch (e) {
      process.exit(1);
    }
  })();
}

module.exports = seedAll;