const Groq = require('groq-sdk');
const Interview = require('../models/Interview');
const User = require('../models/User');

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Helper: Build system prompt for question generation
const buildQuestionPrompt = (role, difficulty, mode, previousQuestions = []) => {
  const prevQList = previousQuestions.length
    ? `\nAlready asked questions (do NOT repeat):\n${previousQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
    : '';

  return `You are an expert technical interviewer conducting a ${difficulty} level ${mode} interview for a ${role} position.
Your task is to ask ONE interview question at a time.
${prevQList}

Rules:
- Ask a single, clear, focused question
- Match the difficulty: Easy = fundamentals, Medium = applied knowledge, Hard = deep expertise/system design
- For Technical mode: focus on coding concepts, algorithms, system design, or role-specific tech
- For Behavioral mode: use STAR-format questions about past experiences
- For Mixed mode: alternate between technical and behavioral
- Do NOT include the answer
- Do NOT number the question
- Keep it concise (1-3 sentences max)

Respond with ONLY the question text, nothing else.`;
};

// Helper: Build evaluation prompt
const buildEvaluationPrompt = (role, difficulty, question, answer) => {
  return `You are an expert technical interviewer evaluating a candidate's answer for a ${difficulty} level ${role} interview.

Question: "${question}"
Candidate's Answer: "${answer || '(No answer provided)'}"

Evaluate the answer and respond with ONLY a valid JSON object in this exact format:
{
  "score": <number 0-10>,
  "strengths": [<string>, ...],
  "weaknesses": [<string>, ...],
  "improvement": "<specific actionable advice>",
  "correct_answer": "<ideal comprehensive answer>"
}

Scoring guide:
- 0-2: Completely wrong or no answer
- 3-4: Partially correct, major gaps
- 5-6: Mostly correct, some gaps
- 7-8: Good answer, minor improvements needed
- 9-10: Excellent, comprehensive answer

Be constructive and specific. Strengths and weaknesses should each have 1-3 items.`;
};

// @route   POST /api/interview/start
// @desc    Start a new interview session
// @access  Private
const startInterview = async (req, res) => {
  try {
    const { role, difficulty, mode = 'Technical', totalQuestions = 5 } = req.body;

    if (!role || !difficulty) {
      return res.status(400).json({ message: 'Role and difficulty are required' });
    }

    // Create interview record in DB
    const interview = await Interview.create({
      user: req.user._id,
      role,
      difficulty,
      mode,
      totalQuestions,
      status: 'in_progress',
    });

    res.status(201).json({
      message: 'Interview started',
      interviewId: interview._id,
      role,
      difficulty,
      mode,
      totalQuestions,
    });
  } catch (error) {
    console.error('Start interview error:', error);
    res.status(500).json({ message: 'Failed to start interview' });
  }
};

// @route   POST /api/interview/question
// @desc    Get the next interview question from AI
// @access  Private
const getQuestion = async (req, res) => {
  try {
    const { interviewId } = req.body;

    // Fetch interview and verify ownership
    const interview = await Interview.findById(interviewId);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (interview.status !== 'in_progress') {
      return res.status(400).json({ message: 'Interview is not in progress' });
    }

    // Count questions that have been fully completed (have feedback)
    const completedQuestions = interview.qaHistory.filter(qa => qa.answeredAt && qa.feedback && qa.feedback.score !== undefined).length;
    
    // Check if all questions have been asked
    if (interview.qaHistory.length >= interview.totalQuestions) {
      return res.status(400).json({ message: 'All questions have been asked', completed: true });
    }

    // Check if there's already a pending question (asked but not answered/evaluated)
    // Use the MOST RECENT pending entry to avoid looping back to Q1 if older data is inconsistent.
    const pendingQuestion = [...interview.qaHistory].reverse().find((qa) => !qa.answeredAt);
    if (pendingQuestion) {
      console.log(`Returning existing pending question ${pendingQuestion.questionNumber}`);
      console.log(`Pending question: ${pendingQuestion.question.substring(0, 50)}...`);
      return res.json({
        question: pendingQuestion.question,
        questionNumber: pendingQuestion.questionNumber,
        totalQuestions: interview.totalQuestions,
      });
    }

    console.log('No pending questions found, generating new question...');

    // Collect previously asked questions to avoid repetition
    const previousQuestions = interview.qaHistory.map((qa) => qa.question);

    // Generate question via Groq
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: buildQuestionPrompt(
            interview.role,
            interview.difficulty,
            interview.mode,
            previousQuestions
          ),
        },
        {
          role: 'user',
          content: 'Ask me the next interview question.',
        },
      ],
      max_tokens: 300,
      temperature: 0.8,
    });

    const question = completion.choices[0].message.content.trim();
    
    // Calculate question number based on qaHistory length (ensures sequential numbering)
    const questionNumber = interview.qaHistory.length + 1;
    
    console.log(`Generated question ${questionNumber}/${interview.totalQuestions}: ${question.substring(0, 50)}...`);
    console.log(`Current qaHistory length: ${interview.qaHistory.length}`);

    // Add question to history (answer will be filled in later)
    const newQA = {
      questionNumber,
      question,
      userAnswer: '',
    };
    
    interview.qaHistory.push(newQA);
    interview.markModified('qaHistory');
    await interview.save();

    console.log(`Generated question ${questionNumber}/${interview.totalQuestions}: ${question.substring(0, 50)}...`);

    res.json({
      question,
      questionNumber,
      totalQuestions: interview.totalQuestions,
    });
  } catch (error) {
    console.error('Get question error:', error);
    if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
      return res.status(429).json({ message: 'API quota exceeded. Please check your Groq API key.' });
    }
    res.status(500).json({ message: 'Failed to generate question' });
  }
};

// @route   POST /api/interview/evaluate
// @desc    Submit answer and get AI feedback
// @access  Private
const evaluateAnswer = async (req, res) => {
  try {
    const { interviewId, questionNumber, answer, faceAnalysis } = req.body;
    const qNum = Number(questionNumber);

    if (!interviewId || !questionNumber) {
      return res.status(400).json({ message: 'interviewId and questionNumber are required' });
    }
    if (!Number.isFinite(qNum) || qNum <= 0) {
      return res.status(400).json({ message: 'questionNumber must be a positive number' });
    }

    // Fetch interview
    const interview = await Interview.findById(interviewId);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Find the QA entry for this question.
    // If numbering drifts for any reason, fall back to the most recent pending question.
    let qaEntry = interview.qaHistory.find((qa) => qa.questionNumber === qNum);
    if (!qaEntry) {
      qaEntry = [...interview.qaHistory].reverse().find((qa) => !qa.answeredAt);
    }
    if (!qaEntry) {
      console.log(`Question ${qNum} not found in history. Available questions:`, 
        interview.qaHistory.map(qa => `Q${qa.questionNumber}`).join(', '));
      return res.status(404).json({ message: 'Question not found in history' });
    }

    console.log(`Evaluating answer for question ${qNum}/${interview.totalQuestions}`);
    console.log(`Answer received: "${answer}"`);
    if (faceAnalysis) {
      console.log(`Face analysis received:`, {
        eyeContactRate: faceAnalysis.eyeContactRate,
        averageConfidence: faceAnalysis.averageConfidence,
        dominantExpression: faceAnalysis.dominantExpression
      });
    }

    // For debugging: Allow re-evaluation by removing the duplicate check temporarily
    // This will help us test if the evaluation is working
    console.log('Proceeding with fresh evaluation...');

    // Build enhanced evaluation prompt that includes face analysis
    let evaluationPrompt = buildEvaluationPrompt(
      interview.role,
      interview.difficulty,
      qaEntry.question,
      answer
    );

    // Add face analysis context if available
    if (faceAnalysis) {
      evaluationPrompt += `

ADDITIONAL CONTEXT - Face Analysis Results:
- Eye Contact: ${faceAnalysis.eyeContactRate}% of the time
- Confidence Level: ${faceAnalysis.averageConfidence}%
- Dominant Expression: ${faceAnalysis.dominantExpression}
- Face Detection Rate: ${faceAnalysis.faceDetectionRate}%

Consider this non-verbal communication data when evaluating. Include insights about body language, confidence, and presentation skills in your feedback.`;
    }

    // Call Groq to evaluate the answer
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: evaluationPrompt,
        },
      ],
      max_tokens: 800,
      temperature: 0.3, // Lower temp for consistent evaluation
    });

    // Parse JSON feedback from AI response
    let feedback;
    try {
      const rawContent = completion.choices[0].message.content.trim();
      console.log('Raw AI response:', rawContent);
      // Extract JSON if wrapped in markdown code blocks
      const jsonMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, rawContent];
      feedback = JSON.parse(jsonMatch[1] || rawContent);
      console.log('Parsed feedback:', feedback);
    } catch (parseError) {
      console.error('Failed to parse AI feedback JSON:', parseError);
      console.error('Raw content was:', completion.choices[0].message.content);
      // Fallback feedback if parsing fails
      feedback = {
        score: 5,
        strengths: ['Answer provided'],
        weaknesses: ['Could not fully evaluate'],
        improvement: 'Please try to be more specific in your answer.',
        correct_answer: 'Unable to generate correct answer at this time.',
      };
    }

    // Update QA entry with answer, feedback, and face analysis
    qaEntry.userAnswer = answer || '';
    qaEntry.feedback = feedback;
    qaEntry.faceAnalysis = faceAnalysis || null;
    qaEntry.answeredAt = new Date();
    
    // Mark the array as modified so Mongoose saves the changes
    interview.markModified('qaHistory');
    
    // Recalculate completed questions after adding feedback (answered questions with feedback)
    const updatedCompletedQuestions = interview.qaHistory.filter(qa => qa.answeredAt && qa.feedback && qa.feedback.score !== undefined).length;
    interview.questionsAnswered = updatedCompletedQuestions;

    // Check if interview is complete
    const isComplete = updatedCompletedQuestions >= interview.totalQuestions;

    if (isComplete) {
      // Calculate summary stats
      const scores = interview.qaHistory.map((qa) => qa.feedback?.score || 0);
      const totalScore = scores.reduce((sum, s) => sum + s, 0);
      const averageScore = totalScore / scores.length;

      // Aggregate strengths and weaknesses
      const allStrengths = interview.qaHistory.flatMap((qa) => qa.feedback?.strengths || []);
      const allWeaknesses = interview.qaHistory.flatMap((qa) => qa.feedback?.weaknesses || []);

      // Calculate face analysis summary if available
      const faceAnalysisData = interview.qaHistory
        .filter(qa => qa.faceAnalysis)
        .map(qa => qa.faceAnalysis);

      let faceAnalysisSummary = null;
      if (faceAnalysisData.length > 0) {
        const avgEyeContact = faceAnalysisData.reduce((sum, fa) => sum + fa.eyeContactRate, 0) / faceAnalysisData.length;
        const avgConfidence = faceAnalysisData.reduce((sum, fa) => sum + fa.averageConfidence, 0) / faceAnalysisData.length;
        const avgFaceDetection = faceAnalysisData.reduce((sum, fa) => sum + fa.faceDetectionRate, 0) / faceAnalysisData.length;
        
        // Get most common expression
        const expressions = faceAnalysisData.map(fa => fa.dominantExpression);
        const expressionCounts = expressions.reduce((acc, expr) => {
          acc[expr] = (acc[expr] || 0) + 1;
          return acc;
        }, {});
        const mostCommonExpression = Object.entries(expressionCounts)
          .sort(([,a], [,b]) => b - a)[0]?.[0] || 'neutral';

        faceAnalysisSummary = {
          averageEyeContact: Math.round(avgEyeContact),
          averageConfidence: Math.round(avgConfidence),
          averageFaceDetection: Math.round(avgFaceDetection),
          mostCommonExpression,
          totalQuestionsWithFaceData: faceAnalysisData.length
        };
      }

      // Generate overall feedback via AI (include face analysis summary)
      let overallFeedback = '';
      try {
        let summaryPrompt = `You are an expert interviewer. Provide a brief (2-3 sentences) overall performance summary for a candidate who completed a ${interview.difficulty} ${interview.role} interview with an average score of ${averageScore.toFixed(1)}/10.`;
        
        if (faceAnalysisSummary) {
          summaryPrompt += ` Face analysis showed ${faceAnalysisSummary.averageEyeContact}% eye contact, ${faceAnalysisSummary.averageConfidence}% confidence, and mostly ${faceAnalysisSummary.mostCommonExpression} expressions.`;
        }
        
        summaryPrompt += ' Be encouraging but honest.';

        const summaryCompletion = await groq.chat.completions.create({
          model: 'llama-3.1-8b-instant',
          messages: [
            {
              role: 'system',
              content: summaryPrompt,
            },
          ],
          max_tokens: 150,
          temperature: 0.5,
        });
        overallFeedback = summaryCompletion.choices[0].message.content.trim();
      } catch (e) {
        overallFeedback = `You completed the interview with an average score of ${averageScore.toFixed(1)}/10. Keep practicing to improve your skills.`;
      }

      interview.summary = {
        totalScore,
        averageScore: parseFloat(averageScore.toFixed(2)),
        topStrengths: [...new Set(allStrengths)].slice(0, 5),
        topWeaknesses: [...new Set(allWeaknesses)].slice(0, 5),
        overallFeedback,
        faceAnalysisSummary
      };
      interview.overallScore = parseFloat(averageScore.toFixed(2));
      interview.status = 'completed';
      interview.completedAt = new Date();
      interview.duration = Math.floor((new Date() - interview.startedAt) / 1000);

      // Update user stats
      const user = await User.findById(req.user._id);
      user.totalInterviews += 1;
      // Recalculate running average
      user.averageScore = parseFloat(
        ((user.averageScore * (user.totalInterviews - 1) + averageScore) / user.totalInterviews).toFixed(2)
      );
      await user.save();
    }

    await interview.save();

    res.json({
      feedback,
      questionNumber: qNum,
      questionsAnswered: updatedCompletedQuestions,
      totalQuestions: interview.totalQuestions,
      isComplete,
      summary: isComplete ? interview.summary : null,
    });
  } catch (error) {
    console.error('Evaluate answer error:', error);
    if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
      return res.status(429).json({ message: 'API quota exceeded. Please check your Groq API key.' });
    }
    res.status(500).json({ message: 'Failed to evaluate answer' });
  }
};

// @route   GET /api/interview/:id
// @desc    Get a specific interview by ID
// @access  Private
const getInterview = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    res.json({ interview });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   PATCH /api/interview/:id/abandon
// @desc    Abandon an in-progress interview
// @access  Private
const abandonInterview = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    interview.status = 'abandoned';
    await interview.save();
    res.json({ message: 'Interview abandoned' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   PATCH /api/interview/:id/reset
// @desc    Reset an interview (clear all Q&A history)
// @access  Private
const resetInterview = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Clear the Q&A history and reset counters
    interview.qaHistory = [];
    interview.questionsAnswered = 0;
    interview.status = 'in_progress';
    interview.summary = undefined;
    interview.overallScore = 0;
    interview.completedAt = undefined;
    interview.duration = 0;
    
    await interview.save();
    
    console.log(`Interview ${req.params.id} has been reset`);
    res.json({ message: 'Interview reset successfully' });
  } catch (error) {
    console.error('Reset interview error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   PATCH /api/interview/:id/fix-numbering
// @desc    Fix question numbering in an existing interview
// @access  Private
const fixQuestionNumbering = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Fix question numbering by reassigning sequential numbers
    interview.qaHistory.forEach((qa, index) => {
      qa.questionNumber = index + 1;
    });
    
    await interview.save();
    
    console.log(`Fixed question numbering for interview ${req.params.id}`);
    console.log('New question numbers:', interview.qaHistory.map(qa => `Q${qa.questionNumber}`));
    
    res.json({ 
      message: 'Question numbering fixed successfully',
      questions: interview.qaHistory.map(qa => ({
        questionNumber: qa.questionNumber,
        question: qa.question.substring(0, 50) + '...'
      }))
    });
  } catch (error) {
    console.error('Fix numbering error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { startInterview, getQuestion, evaluateAnswer, getInterview, abandonInterview, resetInterview, fixQuestionNumbering };
