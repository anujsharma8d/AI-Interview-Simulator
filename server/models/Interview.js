const mongoose = require('mongoose');

// Schema for individual Q&A pairs within an interview
const questionAnswerSchema = new mongoose.Schema({
  questionNumber: { type: Number, required: true },
  question: { type: String, required: true },
  userAnswer: { type: String, default: '' },
  feedback: {
    score: { type: Number, min: 0, max: 10 },
    strengths: [String],
    weaknesses: [String],
    improvement: String,
    correct_answer: String,
  },
  answeredAt: { type: Date },
});

const interviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      required: true,
      enum: [
        'Frontend Developer',
        'Backend Developer',
        'Full Stack Developer',
        'Data Science',
        'Machine Learning',
        'DevOps',
        'System Design',
        'Behavioral',
      ],
    },
    difficulty: {
      type: String,
      required: true,
      enum: ['Easy', 'Medium', 'Hard'],
    },
    mode: {
      type: String,
      enum: ['Technical', 'Behavioral', 'Mixed'],
      default: 'Technical',
    },
    totalQuestions: {
      type: Number,
      default: 5,
    },
    questionsAnswered: {
      type: Number,
      default: 0,
    },
    qaHistory: [questionAnswerSchema],
    overallScore: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
    },
    summary: {
      totalScore: { type: Number, default: 0 },
      averageScore: { type: Number, default: 0 },
      topStrengths: [String],
      topWeaknesses: [String],
      overallFeedback: { type: String, default: '' },
    },
    duration: { type: Number, default: 0 }, // in seconds
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Interview', interviewSchema);
