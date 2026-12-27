interface Statistics {
  home_possession: number;
  away_possession: number;
  home_shots: number;
  away_shots: number;
  home_shots_on_target: number;
  away_shots_on_target: number;
  home_corners: number;
  away_corners: number;
  home_fouls: number;
  away_fouls: number;
  home_offsides: number;
  away_offsides: number;
  home_yellow_cards: number;
  away_yellow_cards: number;
  home_red_cards: number;
  away_red_cards: number;
}

function StatBar({ label, home, away }: { label: string; home: number; away: number }) {
  const total = home + away || 1;
  const homePercent = (home / total) * 100;

  return (
    <div className="py-2">
      <div className="flex justify-between text-sm mb-1">
        <span className="font-medium">{home}</span>
        <span className="text-gray-500">{label}</span>
        <span className="font-medium">{away}</span>
      </div>
      <div className="flex h-2 rounded-full overflow-hidden bg-gray-200">
        <div
          className="bg-brand-500 transition-all duration-500"
          style={{ width: `${homePercent}%` }}
        />
        <div
          className="bg-red-400 transition-all duration-500"
          style={{ width: `${100 - homePercent}%` }}
        />
      </div>
    </div>
  );
}

export default function MatchStats({ stats }: { stats: Statistics | null }) {
  if (!stats) {
    return <p className="text-gray-500 text-center py-4">No statistics available for this match.</p>;
  }

  return (
    <div className="space-y-1">
      <StatBar label="Possession %" home={stats.home_possession} away={stats.away_possession} />
      <StatBar label="Shots" home={stats.home_shots} away={stats.away_shots} />
      <StatBar label="Shots on Target" home={stats.home_shots_on_target} away={stats.away_shots_on_target} />
      <StatBar label="Corners" home={stats.home_corners} away={stats.away_corners} />
      <StatBar label="Fouls" home={stats.home_fouls} away={stats.away_fouls} />
      <StatBar label="Offsides" home={stats.home_offsides} away={stats.away_offsides} />
      <StatBar label="Yellow Cards" home={stats.home_yellow_cards} away={stats.away_yellow_cards} />
      <StatBar label="Red Cards" home={stats.home_red_cards} away={stats.away_red_cards} />
    </div>
  );
}
