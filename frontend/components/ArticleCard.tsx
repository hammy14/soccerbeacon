import Link from 'next/link';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';

interface Article {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  featured_image?: string;
  published_at: string;
  league_name?: string;
}

function timeAgo(value?: string) {
  if (!value) return '';
  const d = new Date(value);
  return isNaN(d.getTime()) ? '' : formatDistanceToNow(d, { addSuffix: true });
}

export default function ArticleCard({ article }: { article: Article }) {
  const posted = timeAgo(article.published_at);
  return (
    <Link href={`/articles/${article.slug}`}>
      <div className="card overflow-hidden cursor-pointer h-full flex flex-col">
        {article.featured_image ? (
          <div className="relative w-full h-48">
            <Image
              src={article.featured_image}
              alt={article.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover"
            />
          </div>
        ) : (
          // Branded placeholder keeps cards uniform when an article has no image.
          <div className="w-full h-48 bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center text-white/90 text-4xl">
            ⚽
          </div>
        )}
        <div className="p-6 flex flex-col flex-1">
          {article.league_name && (
            <span className="inline-block self-start mb-2 px-2 py-1 rounded text-xs font-medium bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200">
              {article.league_name}
            </span>
          )}
          <h3 className="font-bold text-lg mb-2 line-clamp-2">{article.title}</h3>
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2 flex-1">
            {article.excerpt}
          </p>
          {posted && <p className="text-gray-500 text-xs">{posted}</p>}
        </div>
      </div>
    </Link>
  );
}
