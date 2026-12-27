'use client'

interface Phase {
  number: number
  name: string
  status: 'completed' | 'in-progress' | 'upcoming'
  tasks: number
  completedTasks: number
}

const PHASES: Phase[] = [
  {
    number: 1,
    name: 'Database Schema Enhancement',
    status: 'completed',
    tasks: 6,
    completedTasks: 6,
  },
  {
    number: 2,
    name: 'Data Population & Seeding',
    status: 'completed',
    tasks: 4,
    completedTasks: 4,
  },
  {
    number: 3,
    name: 'API Development',
    status: 'completed',
    tasks: 4,
    completedTasks: 4,
  },
  {
    number: 4,
    name: 'Frontend UI Components',
    status: 'upcoming',
    tasks: 7,
    completedTasks: 0,
  },
  {
    number: 5,
    name: 'Testing & Validation',
    status: 'upcoming',
    tasks: 5,
    completedTasks: 0,
  },
  {
    number: 6,
    name: 'Documentation & Deployment',
    status: 'upcoming',
    tasks: 7,
    completedTasks: 0,
  },
]

export default function PhaseIndicator() {
  const totalTasks = PHASES.reduce((sum, p) => sum + p.tasks, 0)
  const completedTasks = PHASES.reduce((sum, p) => sum + p.completedTasks, 0)
  const progressPercent = Math.round((completedTasks / totalTasks) * 100)

  return (
    <div className="bg-gradient-to-r from-brand-50 to-indigo-50 dark:from-brand-900/20 dark:to-indigo-900/20 rounded-lg p-6 border border-brand-200 dark:border-brand-800">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Project Progress
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          SoccerBeacon - Leagues, Cups and Tournaments Updates
        </p>
      </div>

      {/* Overall Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            Overall Progress
          </span>
          <span className="text-sm font-bold text-brand-600 dark:text-brand-400">
            {completedTasks}/{totalTasks} Tasks ({progressPercent}%)
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-brand-500 to-indigo-600 h-full rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Phases */}
      <div className="space-y-3">
        {PHASES.map((phase) => (
          <div
            key={phase.number}
            className={`p-4 rounded-lg border transition-all ${
              phase.status === 'completed'
                ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
                : phase.status === 'in-progress'
                ? 'bg-brand-50 dark:bg-brand-900/20 border-brand-300 dark:border-brand-700'
                : 'bg-gray-50 dark:bg-gray-800 border-gray-300 dark:border-gray-600'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <div
                  className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    phase.status === 'completed'
                      ? 'bg-green-500 text-white'
                      : phase.status === 'in-progress'
                      ? 'bg-brand-500 text-white'
                      : 'bg-gray-400 text-white'
                  }`}
                >
                  {phase.status === 'completed' ? '✓' : phase.number}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Phase {phase.number}: {phase.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {phase.completedTasks}/{phase.tasks} tasks completed
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0">
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                    phase.status === 'completed'
                      ? 'bg-green-200 dark:bg-green-900 text-green-800 dark:text-green-200'
                      : phase.status === 'in-progress'
                      ? 'bg-brand-200 dark:bg-brand-900 text-brand-800 dark:text-brand-200'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                  }`}
                >
                  {phase.status === 'completed'
                    ? 'Completed'
                    : phase.status === 'in-progress'
                    ? 'In Progress'
                    : 'Upcoming'}
                </span>
              </div>
            </div>

            {/* Phase progress bar */}
            {phase.tasks > 0 && (
              <div className="mt-3 ml-11">
                <div className="w-full bg-gray-300 dark:bg-gray-600 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      phase.status === 'completed'
                        ? 'bg-green-500'
                        : phase.status === 'in-progress'
                        ? 'bg-brand-500'
                        : 'bg-gray-400'
                    }`}
                    style={{
                      width: `${Math.round((phase.completedTasks / phase.tasks) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Current Phase Info */}
      <div className="mt-6 p-4 bg-brand-100 dark:bg-brand-900/40 border border-brand-300 dark:border-brand-700 rounded-lg">
        <p className="text-sm text-brand-900 dark:text-brand-200">
          <strong>Current Phase:</strong> Phase 4 - Frontend UI Components
          <br />
          <strong>Status:</strong> Ready to start (0/7 tasks completed)
          <br />
          <strong>Next:</strong> Create Leagues Directory page
        </p>
      </div>
    </div>
  )
}
