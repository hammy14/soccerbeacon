'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import StructuredDataSchema from '@/components/StructuredDataSchema';
import { generateArticleSchema } from '@/lib/seo';
import Image from 'next/image';
import ShareButtons from '@/components/ShareButtons';
import Comments from '@/components/Comments';

interface Article {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image?: string;
  published_at: string;
  author?: string;
  league_id?: number;
  league_name?: string;
}

export default function ArticleDetailsPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const response = await api.get(`/articles/${slug}`);
        setArticle(response.data.article || response.data);
        setRelated(response.data.relatedArticles ?? []);
      } catch (err) {
        console.error('Error fetching article:', err);
        setError('Failed to load article');
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [slug]);

  if (loading) {
    return (
      <div className="container py-12">
        <div className="text-center">Loading article...</div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="container py-12">
        <div className="text-center text-red-600">{error || 'Article not found'}</div>
        <div className="text-center mt-4">
          <Link href="/articles" className="btn btn-primary">
            Back to Articles
          </Link>
        </div>
      </div>
    );
  }

  const publishDate = new Date(article.published_at);
  // Reading time from the content's word count (~200 wpm).
  const wordCount = (article.content || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(wordCount / 200));

  return (
    <div>
      <StructuredDataSchema data={generateArticleSchema({ headline: article.title, description: article.excerpt, image: article.featured_image, author: article.author || 'Soccer Beacon', publishedDate: article.published_at, url: `https://soccerbeacon.com/articles/${article.slug}` })} />
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <Link href="/articles" className="text-brand-200 hover:text-white mb-4 inline-block">
            ← Back to Articles
          </Link>
          <h1 className="text-4xl font-bold mb-4">{article.title}</h1>
          <div className="flex items-center gap-4 text-brand-200">
            {article.author && (
              <span>By {article.author}</span>
            )}
            <span>{publishDate.toLocaleDateString()}</span>
            <span>{readingMinutes} min read</span>
            {article.league_name && (
              <span className="badge badge-light">{article.league_name}</span>
            )}
          </div>
        </div>
      </section>

      {/* Article Content */}
      <section className="container py-16">
        <div className="max-w-3xl mx-auto">
          {article.featured_image && (
            <div className="relative w-full h-96 mb-8">
              <Image
                src={article.featured_image}
                alt={article.title}
                fill
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-cover rounded-lg"
              />
            </div>
          )}

          <div className="prose prose-lg max-w-none">
            <p className="text-xl text-gray-600 mb-8">{article.excerpt}</p>
            <div
              className="text-gray-800 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: article.content }}
            />
          </div>

          {/* Article Meta */}
          <div className="mt-12 pt-8 border-t">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                {article.author && (
                  <p className="text-gray-600 dark:text-gray-400">
                    Written by <span className="font-bold">{article.author}</span>
                  </p>
                )}
                <p className="text-gray-600 dark:text-gray-400">
                  Published on {publishDate.toLocaleDateString()}
                </p>
                <div className="mt-3">
                  <ShareButtons title={article.title} description={article.excerpt} />
                </div>
              </div>
              <Link href="/articles" className="btn btn-primary">
                Read More Articles
              </Link>
            </div>
          </div>

          {/* Related articles */}
          {related.length > 0 && (
            <div className="mt-12 pt-8 border-t">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Related Articles</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/articles/${r.slug}`}
                    className="block p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition"
                  >
                    <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2">{r.title}</h3>
                    {r.excerpt && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">{r.excerpt}</p>}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Comments Section */}
          <Comments articleId={article.id} />
        </div>
      </section>
    </div>
  );
}
