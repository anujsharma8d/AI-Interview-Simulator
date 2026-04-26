const Interview = require('../models/Interview');

// @route   GET /api/dashboard/stats
// @desc    Get user's overall stats
// @access  Private
const getStats = async (req, res) => {
  try {
    const userId = req.user._id;

    // Aggregate stats from completed interviews
    const stats = await Interview.aggregate([
      { $match: { user: userId, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalInterviews: { $sum: 1 },
          averageScore: { $avg: '$overallScore' },
          totalQuestions: { $sum: '$questionsAnswered' },
          bestScore: { $max: '$overallScore' },
        },
      },
    ]);

    // Role distribution
    const roleStats = await Interview.aggregate([
      { $match: { user: userId, status: 'completed' } },
      { $group: { _id: '$role', count: { $sum: 1 }, avgScore: { $avg: '$overallScore' } } },
      { $sort: { count: -1 } },
    ]);

    // Difficulty distribution
    const difficultyStats = await Interview.aggregate([
      { $match: { user: userId, status: 'completed' } },
      { $group: { _id: '$difficulty', count: { $sum: 1 }, avgScore: { $avg: '$overallScore' } } },
    ]);

    // Score trend over last 10 interviews
    const recentInterviews = await Interview.find(
      { user: userId, status: 'completed' },
      { overallScore: 1, role: 1, difficulty: 1, completedAt: 1, createdAt: 1 }
    )
      .sort({ completedAt: -1 })
      .limit(10)
      .lean();

    res.json({
      stats: stats[0] || {
        totalInterviews: 0,
        averageScore: 0,
        totalQuestions: 0,
        bestScore: 0,
      },
      roleStats,
      difficultyStats,
      scoreTrend: recentInterviews.reverse(), // chronological order
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
};

// @route   GET /api/dashboard/interviews
// @desc    Get paginated list of user's past interviews
// @access  Private
const getInterviews = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { user: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.role) filter.role = req.query.role;

    const [interviews, total] = await Promise.all([
      Interview.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-qaHistory') // Exclude detailed Q&A for list view
        .lean(),
      Interview.countDocuments(filter),
    ]);

    res.json({
      interviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get interviews error:', error);
    res.status(500).json({ message: 'Failed to fetch interviews' });
  }
};

// @route   GET /api/dashboard/leaderboard
// @desc    Get top performers leaderboard
// @access  Private
const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Interview.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: '$user',
          totalInterviews: { $sum: 1 },
          averageScore: { $avg: '$overallScore' },
          bestScore: { $max: '$overallScore' },
        },
      },
      { $match: { totalInterviews: { $gte: 1 } } },
      { $sort: { averageScore: -1, totalInterviews: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo',
        },
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          name: '$userInfo.name',
          totalInterviews: 1,
          averageScore: { $round: ['$averageScore', 1] },
          bestScore: { $round: ['$bestScore', 1] },
        },
      },
    ]);

    res.json({ leaderboard });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ message: 'Failed to fetch leaderboard' });
  }
};

module.exports = { getStats, getInterviews, getLeaderboard };
