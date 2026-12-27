import Link from 'next/link';
import Image from 'next/image';

interface League {
  id: number;
  name: string;
  country: string;
  logo_url?: string;
}

export default function LeagueCard({ league }: { league: League }) {
  return (
    <Link href={`/leagues/${league.id}`}>
      <div className="card p-6 text-center cursor-pointer">
        {league.logo_url ? (
          <Image
            src={league.logo_url}
            alt={`${league.name} logo`}
            width={80}
            height={80}
            className="mx-auto mb-4 object-contain"
          />
        ) : (
          <div className="w-20 h-20 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
            <span className="text-2xl">⚽</span>
          </div>
        )}
        <h3 className="font-bold text-lg mb-2">{league.name}</h3>
        <p className="text-gray-600 text-sm">{league.country}</p>
      </div>
    </Link>
  );
}
