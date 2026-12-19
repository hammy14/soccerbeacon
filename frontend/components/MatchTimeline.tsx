interface MatchEvent {
  id: number;
  event_type: string;
  minute: number;
  extra_minute?: number;
  player_name?: string;
  player_number?: number;
  related_player_name?: string;
  team_name: string;
  team_id: number;
}

function eventIcon(type: string): string {
  switch (type) {
    case 'goal': return '⚽';
    case 'penalty': return '⚽(P)';
    case 'own_goal': return '⚽(OG)';
    case 'yellow_card': return '🟨';
    case 'red_card': return '🟥';
    case 'second_yellow': return '🟨🟥';
    case 'substitution': return '🔄';
    default: return '📋';
  }
}

export default function MatchTimeline({ events, homeTeamId }: { events: MatchEvent[]; homeTeamId: number }) {
  if (!events || events.length === 0) {
    return <p className="text-gray-500 text-center py-4">No events recorded for this match.</p>;
  }

  return (
    <div className="space-y-2">
      {events.map((event) => {
        const isHome = event.team_id === homeTeamId;
        return (
          <div
            key={event.id}
            className={`flex items-center gap-3 p-3 rounded-lg bg-gray-50 ${isHome ? '' : 'flex-row-reverse text-right'}`}
          >
            <span className="text-sm font-mono text-gray-500 w-12 flex-shrink-0 text-center">
              {event.minute}&apos;{event.extra_minute ? `+${event.extra_minute}` : ''}
            </span>
            <span className="text-lg flex-shrink-0">{eventIcon(event.event_type)}</span>
            <div className="flex-1">
              <p className="text-sm font-medium">
                {event.player_name || 'Unknown'}
                {event.related_player_name && (
                  <span className="text-gray-400"> → {event.related_player_name}</span>
                )}
              </p>
              <p className="text-xs text-gray-400">{event.team_name}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
