'use client';

import { X } from 'lucide-react';

interface ConfederationFilterProps {
  selected: string[];
  onChange: (confederations: string[]) => void;
  showClear?: boolean;
}

const CONFEDERATIONS = [
  { code: 'UEFA', name: 'UEFA', color: 'bg-brand-100 dark:bg-brand-900' },
  { code: 'CONMEBOL', name: 'CONMEBOL', color: 'bg-yellow-100 dark:bg-yellow-900' },
  { code: 'AFC', name: 'AFC', color: 'bg-red-100 dark:bg-red-900' },
  { code: 'CAF', name: 'CAF', color: 'bg-green-100 dark:bg-green-900' },
  { code: 'CONCACAF', name: 'CONCACAF', color: 'bg-orange-100 dark:bg-orange-900' },
  { code: 'OFC', name: 'OFC', color: 'bg-purple-100 dark:bg-purple-900' },
];

export default function ConfederationFilter({
  selected,
  onChange,
  showClear = true,
}: ConfederationFilterProps) {
  const toggleConfederation = (code: string) => {
    if (selected.includes(code)) {
      onChange(selected.filter((c) => c !== code));
    } else {
      onChange([...selected, code]);
    }
  };

  const clearFilters = () => {
    onChange([]);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Confederations
        </label>
        {showClear && selected.length > 0 && (
          <button
            onClick={clearFilters}
            className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {CONFEDERATIONS.map((conf) => (
          <button
            key={conf.code}
            onClick={() => toggleConfederation(conf.code)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
              selected.includes(conf.code)
                ? `${conf.color} text-gray-900 dark:text-white ring-2 ring-offset-2 ring-gray-400 dark:ring-offset-gray-900`
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {conf.name}
          </button>
        ))}
      </div>

      {selected.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {selected.map((conf) => (
            <div
              key={conf}
              className="inline-flex items-center gap-2 bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200 px-3 py-1 rounded-full text-sm"
            >
              {conf}
              <button
                onClick={() => toggleConfederation(conf)}
                className="hover:text-brand-600 dark:hover:text-brand-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
