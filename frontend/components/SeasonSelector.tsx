'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface SeasonSelectorProps {
  seasons: string[];
  selected: string;
  onChange: (season: string) => void;
  loading?: boolean;
}

export default function SeasonSelector({
  seasons,
  selected,
  onChange,
  loading = false,
}: SeasonSelectorProps) {
  if (seasons.length === 0) {
    return null;
  }

  const currentIndex = seasons.indexOf(selected);
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < seasons.length - 1;

  const handlePrev = () => {
    if (canGoPrev) {
      onChange(seasons[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    if (canGoNext) {
      onChange(seasons[currentIndex + 1]);
    }
  };

  return (
    <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
      <button
        onClick={handlePrev}
        disabled={!canGoPrev || loading}
        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
      </button>

      <div className="flex-1 mx-4">
        <div className="flex items-center justify-center gap-2">
          <select
            value={selected}
            onChange={(e) => onChange(e.target.value)}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
          >
            {seasons.map((season) => (
              <option key={season} value={season}>
                {season}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={handleNext}
        disabled={!canGoNext || loading}
        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
      </button>
    </div>
  );
}
