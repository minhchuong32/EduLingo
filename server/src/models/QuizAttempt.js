const mongoose = require("mongoose");

const quizAttemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    lessonId: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", required: true },
    // Array of answers. For 'quiz', value is the index of the option. For 'essay', value is the text.
    answers: [{
      questionIndex: Number,
      selectedOption: Number,
      textAnswer: String
    }],
    score: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    isGraded: { type: Boolean, default: true },
    teacherFeedback: { type: String },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ userId: 1, lessonId: 1 });

const QuizAttempt = mongoose.model("QuizAttempt", quizAttemptSchema);
module.exports = QuizAttempt;
