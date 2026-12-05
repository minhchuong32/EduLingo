const httpStatus = require("http-status").status || require("http-status");
const Joi = require("joi");

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const errorMessage = error.details
      .map((detail) => detail.message)
      .join(", ");
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: errorMessage,
      data: null,
    });
  }
  req.body = value;
  next();
};

const loginSchema = Joi.object({
  identifier: Joi.string().required().messages({
    "string.empty": "Dữ liệu bị trống hoặc sai định dạng.",
    "any.required": "Dữ liệu bị trống hoặc sai định dạng.",
  }),
  password: Joi.string().required().messages({
    "string.empty": "Dữ liệu bị trống hoặc sai định dạng.",
    "any.required": "Dữ liệu bị trống hoặc sai định dạng.",
  }),
});

const profileUpdateSchema = Joi.object({
  fullName: Joi.string().optional(),
  avatarUrl: Joi.string().uri().optional(),
  bio: Joi.string().optional(),
  phoneNumber: Joi.string().optional(),
  learningGoal: Joi.string()
    .valid("IELTS", "TOEIC", "Giao tiếp", "Công việc", "Học tập", "Khác", "")
    .optional(),
  level: Joi.string().valid("A1", "A2", "B1", "B2", "C1", "C2", "").optional(),
})
  .min(1)
  .messages({
    "object.min": "Vui lòng cung cấp ít nhất một trường profile hợp lệ.",
  });

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Email không hợp lệ.",
    "string.empty": "Email không hợp lệ.",
    "any.required": "Email không hợp lệ.",
  }),
});

const otpFieldSchema = Joi.string()
  .trim()
  .length(6)
  .pattern(/^\d{6}$/)
  .messages({
    "string.length": "OTP phải là 6 chữ số.",
    "string.pattern.base": "OTP phải là 6 chữ số.",
    "string.empty": "OTP phải là 6 chữ số.",
    "any.required": "OTP phải là 6 chữ số.",
  });

const verifyOtpSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Email không hợp lệ.",
    "string.empty": "Email không hợp lệ.",
    "any.required": "Email không hợp lệ.",
  }),
  otp: otpFieldSchema.optional(),
  otpCode: otpFieldSchema.optional(),
})
  .or("otp", "otpCode")
  .messages({
    "object.missing": "OTP phải là 6 chữ số.",
  });

const resetPasswordSchema = Joi.object({
  resetToken: Joi.string().required().messages({
    "string.empty": "Thiếu token xác thực.",
    "any.required": "Thiếu token xác thực.",
  }),
  newPassword: Joi.string().min(6).required().messages({
    "string.min": "Mật khẩu mới phải có ít nhất 6 ký tự.",
    "string.empty": "Mật khẩu mới phải có ít nhất 6 ký tự.",
    "any.required": "Mật khẩu mới phải có ít nhất 6 ký tự.",
  }),
});

const registerSchema = Joi.object({
  username: Joi.string().required().messages({
    "string.empty": "Vui lòng điền đầy đủ thông tin.",
    "any.required": "Vui lòng điền đầy đủ thông tin.",
  }),
  email: Joi.string().email().required().messages({
    "string.email": "Email không hợp lệ.",
    "string.empty": "Vui lòng điền đầy đủ thông tin.",
    "any.required": "Vui lòng điền đầy đủ thông tin.",
  }),
  password: Joi.string().min(6).required().messages({
    "string.min": "Mật khẩu phải có ít nhất 6 ký tự.",
    "string.empty": "Vui lòng điền đầy đủ thông tin.",
    "any.required": "Vui lòng điền đầy đủ thông tin.",
  }),
});

const otpSchema = Joi.object({
  email: Joi.string().required().messages({
    "string.empty": "Email và mã OTP không được để trống.",
    "any.required": "Email và mã OTP không được để trống.",
  }),
  otp: otpFieldSchema.optional(),
  otpCode: otpFieldSchema.optional(),
})
  .or("otp", "otpCode")
  .messages({
    "object.missing": "Mã OTP phải có 6 chữ số.",
  });
// Validate FlashCardSet
const flashcardSetCreateSchema = Joi.object({
  title: Joi.string().required().trim().messages({
    "string.empty": "Tiêu đề bộ thẻ không được để trống.",
    "any.required": "Tiêu đề bộ thẻ không được để trống.",
  }),
  description: Joi.string().allow("").optional(),
  thumbnailUrl: Joi.string().allow("").optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  isPublic: Joi.boolean().default(true).optional(),
});

const flashcardSetUpdateSchema = Joi.object({
  title: Joi.string().trim().optional(),
  description: Joi.string().allow("").optional(),
  thumbnailUrl: Joi.string().allow("").optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  isPublic: Joi.boolean().optional(),
});
// End Validate FlashCardSet

//Validate Card
const cardCreateSchema = Joi.object({
  term: Joi.string().required().trim().messages({
    "string.empty": "Mặt trước của thẻ không được để trống",
    "any.required": "Mặt trước của thẻ không được để trống",
  }),
  definitionVi: Joi.string().required().trim().messages({
    "string.empty": "Nghĩa tiếng Việt không được để trống",
    "any.required": "Nghĩa tiếng Việt không được để trống",
  }),
  pronunciation: Joi.string().optional().allow(""),
  partOfSpeech: Joi.string().optional().allow(""),
  exampleSentence: Joi.string().optional().allow(""),
  exampleSentenceVi: Joi.string().optional().allow(""),
  collocations: Joi.array().items(Joi.string()).optional(),
  relatedWords: Joi.array().items(Joi.string()).optional(),
  note: Joi.string().optional().allow(""),
  imageUrl: Joi.string().optional().allow(""),
  audioUrl: Joi.string().optional().allow(""),
  orderIndex: Joi.number().optional(),
  isActive: Joi.boolean().default(true).optional(),
});

const cardUpdateSchema = Joi.object({
  term: Joi.string().optional().trim(),
  pronunciation: Joi.string().optional().allow(""),
  partOfSpeech: Joi.string().optional().allow(""),
  definitionVi: Joi.string().optional().trim(),
  exampleSentence: Joi.string().optional().allow(""),
  exampleSentenceVi: Joi.string().optional().allow(""),
  collocations: Joi.array().items(Joi.string()).optional(),
  relatedWords: Joi.array().items(Joi.string()).optional(),
  note: Joi.string().optional().allow(""),
  imageUrl: Joi.string().optional().allow(""),
  audioUrl: Joi.string().optional().allow(""),
  orderIndex: Joi.number().optional(),
  isActive: Joi.boolean().optional(),
});

//End Validate Card

// Validate Course
const courseCreateSchema = Joi.object({
  title: Joi.string().required().trim().messages({
    "string.empty": "Tiêu đề khóa học không được để trống.",
    "any.required": "Tiêu đề khóa học không được để trống.",
  }),
  price: Joi.number().min(0).required().messages({
    "number.base": "Giá khóa học phải là số.",
    "number.min": "Giá khóa học không được âm.",
    "any.required": "Giá khóa học là bắt buộc.",
  }),
  description: Joi.string().allow("").optional(),
  thumbnailUrl: Joi.string().uri().allow("").optional(),
  introVideoUrl: Joi.string().uri().allow("").optional(),
  category: Joi.string().allow("").optional(),
  level: Joi.string().valid("beginner", "intermediate", "advanced").optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  discountPrice: Joi.number().min(0).allow(null).optional(),
  currency: Joi.string().allow("").optional(),
});
// End Validate Course

// Validate Lesson
const lessonCreateSchema = Joi.object({
  title: Joi.string().required().trim().messages({
    "string.empty": "Tiêu đề bài học không được để trống.",
    "any.required": "Tiêu đề bài học không được để trống.",
  }),
  description: Joi.string().allow("").optional(),
  orderIndex: Joi.number().integer().min(0).optional(),
  type: Joi.string()
    .valid("video", "flashcard", "quiz", "reading", "mixed")
    .optional()
    .messages({
      "any.only": "Loại bài học không hợp lệ.",
    }),
  videoUrl: Joi.string().uri().allow("").optional(),
  videoDuration: Joi.number().min(0).optional(),
  flashcardSetId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .allow(null, "")
    .optional()
    .messages({ "string.pattern.base": "flashcardSetId không hợp lệ." }),
  attachments: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        url: Joi.string().uri().required(),
      })
    )
    .optional(),
  isFree: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
});

const lessonUpdateSchema = Joi.object({
  title: Joi.string().trim().optional(),
  description: Joi.string().allow("").optional(),
  orderIndex: Joi.number().integer().min(0).optional(),
  type: Joi.string()
    .valid("video", "flashcard", "quiz", "reading", "mixed")
    .optional()
    .messages({
      "any.only": "Loại bài học không hợp lệ.",
    }),
  videoUrl: Joi.string().uri().allow("").optional(),
  videoDuration: Joi.number().min(0).optional(),
  flashcardSetId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .allow(null, "")
    .optional()
    .messages({ "string.pattern.base": "flashcardSetId không hợp lệ." }),
  attachments: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        url: Joi.string().uri().required(),
      })
    )
    .optional(),
  isFree: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
}).min(1).messages({
  "object.min": "Vui lòng cung cấp ít nhất một trường hợp lệ để cập nhật.",
});
// End Validate Lesson

// Validate Course Moderation (Admin/Manager)
const courseModerationSchema = Joi.object({
  status: Joi.string()
    .valid("published", "rejected")
    .required()
    .messages({
      "any.only": 'Trạng thái chỉ được phép là "published" hoặc "rejected".',
      "any.required": "Trạng thái phê duyệt là bắt buộc.",
    }),
  reviewNote: Joi.string().allow("").optional(),
}).custom((value, helpers) => {
  if (value.status === "rejected" && !value.reviewNote) {
    return helpers.error("any.invalid");
  }
  return value;
}).messages({
  "any.invalid": "Lý do từ chối (reviewNote) là bắt buộc khi từ chối khóa học.",
});
// End Validate Course Moderation

// Validate StudySession
const studySessionStartSchema = Joi.object({
  setId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.pattern.base": "Set ID không hợp lệ.",
      "string.empty": "Set ID không được để trống.",
      "any.required": "Set ID không được để trống.",
    }),
  sessionType: Joi.string()
    .valid("flashcard", "quiz", "listen_fill", "listen_choose", "mixed")
    .default("flashcard")
    .optional(),
});

const sessionAnswerCreateSchema = Joi.object({
  cardId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.pattern.base": "Card ID không hợp lệ.",
      "string.empty": "Card ID không được để trống.",
      "any.required": "Card ID không được để trống.",
    }),
  questionType: Joi.string()
    .valid(
      "flashcard",
      "multiple_choice",
      "listen_fill",
      "listen_choose",
      "type_answer",
    )
    .required(),
  userAnswer: Joi.string().allow("").optional(),
  isCorrect: Joi.boolean().optional(),
  skipped: Joi.boolean().optional(),
  difficulty: Joi.string()
    .valid("again", "hard", "good", "easy")
    .allow(null)
    .optional(),
  timeSpentMs: Joi.number().optional(),
});

const fcmTokenSchema = Joi.object({
  userId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.pattern.base": "User ID không hợp lệ.",
      "any.required": "User ID là bắt buộc.",
    }),
  token: Joi.string().required().messages({
    "any.required": "Token là bắt buộc.",
  }),
});

// Validate Order
const orderCreateSchema = Joi.object({
  courseId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.pattern.base": "Course ID không hợp lệ.",
      "string.empty": "Course ID là bắt buộc.",
      "any.required": "Course ID là bắt buộc.",
    }),
  paymentMethod: Joi.string()
    .valid("vnpay")
    .default("vnpay")
    .optional(),
});

// Validate Community Post & Comment
const postCreateSchema = Joi.object({
  title: Joi.string().required().trim().messages({
    "string.empty": "Tiêu đề bài viết không được để trống.",
    "any.required": "Tiêu đề bài viết không được để trống.",
  }),
  content: Joi.string().required().trim().messages({
    "string.empty": "Nội dung bài viết không được để trống.",
    "any.required": "Nội dung bài viết không được để trống.",
  }),
  category: Joi.string()
    .valid("Question", "Study Group", "Success Story", "Discussion")
    .default("Discussion")
    .optional(),
});

const commentCreateSchema = Joi.object({
  content: Joi.string().required().trim().messages({
    "string.empty": "Nội dung bình luận không được để trống.",
    "any.required": "Nội dung bình luận không được để trống.",
  }),
});

const learningActionSchema = Joi.object({
  actionType: Joi.string()
    .valid("lesson", "quiz", "flashcard", "speak", "listen", "grammar", "custom")
    .required()
    .messages({
      "any.only": "Loại hành động học tập không hợp lệ.",
      "any.required": "Loại hành động học tập là bắt buộc.",
    }),
  actionId: Joi.string().optional(),
  xp: Joi.number().integer().min(0).optional(),
  metadata: Joi.object().optional(),
});


const validateLogin = validate(loginSchema);
const validateProfileUpdate = validate(profileUpdateSchema);
const validateForgotPassword = validate(forgotPasswordSchema);
const validateVerifyOtp = validate(verifyOtpSchema);
const validateResetPassword = validate(resetPasswordSchema);
const validateRegister = validate(registerSchema);
const validateOtp = validate(otpSchema);
const validateFlashcardSetCreate = validate(flashcardSetCreateSchema);
const validateFlashcardSetUpdate = validate(flashcardSetUpdateSchema);
const validateCardCreate = validate(cardCreateSchema);
const validateCardUpdate = validate(cardUpdateSchema);
const validateStudySessionStart = validate(studySessionStartSchema);
const validateSessionAnswerCreate = validate(sessionAnswerCreateSchema);
const validateCourseCreate = validate(courseCreateSchema);
const validateLessonCreate = validate(lessonCreateSchema);
const validateLessonUpdate = validate(lessonUpdateSchema);
const validateCourseModeration = validate(courseModerationSchema);
const validateFcmToken = validate(fcmTokenSchema);
const validateOrderCreate = validate(orderCreateSchema);
const validatePostCreate = validate(postCreateSchema);
const validateCommentCreate = validate(commentCreateSchema);
const validateLearningAction = validate(learningActionSchema);

module.exports = {
  validateLogin,
  validateProfileUpdate,
  validateForgotPassword,
  validateVerifyOtp,
  validateResetPassword,
  validateRegister,
  validateOtp,
  validateFlashcardSetCreate,
  validateFlashcardSetUpdate,
  validateCardCreate,
  validateCardUpdate,
  validateStudySessionStart,
  validateSessionAnswerCreate,
  validateCourseCreate,
  validateLessonCreate,
  validateLessonUpdate,
  validateCourseModeration,
  validateFcmToken,
  validateOrderCreate,
  validatePostCreate,
  validateCommentCreate,
  validateLearningAction,
};

