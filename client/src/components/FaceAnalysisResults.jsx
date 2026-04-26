import { Eye, Camera, Smile, TrendingUp, Clock, BarChart3 } from 'lucide-react'
import clsx from 'clsx'

export default function FaceAnalysisResults({ results, className = '' }) {
  if (!results) return null

  const getConfidenceColor = (confidence) => {
    if (confidence >= 70) return 'text-green-400'
    if (confidence >= 40) return 'text-yellow-400'
    return 'text-red-400'
  }

  const getEyeContactColor = (rate) => {
    if (rate >= 70) return 'text-green-400'
    if (rate >= 40) return 'text-yellow-400'
    return 'text-red-400'
  }

  const getExpressionEmoji = (expression) => {
    const emojis = {
      happy: '😊',
      neutral: '😐',
      sad: '😢',
      angry: '😠',
      fearful: '😨',
      disgusted: '🤢',
      surprised: '😲'
    }
    return emojis[expression] || '😐'
  }

  return (
    <div className={clsx('space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center gap-2 text-sm font-medium text-gray-300">
        <Camera className="w-4 h-4" />
        Face Analysis Results
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Face Detection Rate */}
        <div className="bg-gray-800/50 rounded-lg p-3 text-center">
          <div className="text-lg font-bold text-white">
            {results.faceDetectionRate}%
          </div>
          <div className="text-xs text-gray-400 mt-1">Face Detection</div>
        </div>

        {/* Eye Contact */}
        <div className="bg-gray-800/50 rounded-lg p-3 text-center">
          <div className={clsx('text-lg font-bold', getEyeContactColor(results.eyeContactRate))}>
            {results.eyeContactRate}%
          </div>
          <div className="text-xs text-gray-400 mt-1">Eye Contact</div>
        </div>

        {/* Confidence */}
        <div className="bg-gray-800/50 rounded-lg p-3 text-center">
          <div className={clsx('text-lg font-bold', getConfidenceColor(results.averageConfidence))}>
            {results.averageConfidence}%
          </div>
          <div className="text-xs text-gray-400 mt-1">Confidence</div>
        </div>

        {/* Duration */}
        <div className="bg-gray-800/50 rounded-lg p-3 text-center">
          <div className="text-lg font-bold text-white">
            {results.duration}s
          </div>
          <div className="text-xs text-gray-400 mt-1">Duration</div>
        </div>
      </div>

      {/* Dominant Expression */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-2">
          <Smile className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-300">Dominant Expression</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl">{getExpressionEmoji(results.dominantExpression)}</span>
          <div>
            <div className="text-white font-medium capitalize">{results.dominantExpression}</div>
            <div className="text-xs text-gray-400">
              {Math.round(results.expressionBreakdown[results.dominantExpression])}% of the time
            </div>
          </div>
        </div>
      </div>

      {/* Expression Breakdown */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-300">Expression Breakdown</span>
        </div>
        <div className="space-y-2">
          {Object.entries(results.expressionBreakdown)
            .filter(([, percentage]) => percentage > 0)
            .sort(([, a], [, b]) => b - a)
            .map(([expression, percentage]) => (
              <div key={expression} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{getExpressionEmoji(expression)}</span>
                  <span className="text-sm text-gray-300 capitalize">{expression}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-brand-500 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-400 w-8 text-right">
                    {Math.round(percentage)}%
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* AI Feedback */}
      {results.summary && results.summary.length > 0 && (
        <div className="bg-brand-600/5 border border-brand-600/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-brand-400" />
            <span className="text-sm font-medium text-brand-400">Non-verbal Communication Feedback</span>
          </div>
          <ul className="space-y-1">
            {results.summary.map((feedback, index) => (
              <li key={index} className="text-sm text-gray-300 flex items-start gap-2">
                <span className="text-brand-500 mt-0.5">•</span>
                {feedback}
              </li>
            ))}
          </ul>
        </div>
      )}


    </div>
  )
}