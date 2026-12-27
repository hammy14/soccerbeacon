'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useToast } from './Toast';

interface Comment {
  id: number;
  user_name: string;
  content: string;
  created_at: string;
  parent_id: number | null;
  replies: Comment[];
}

interface CommentsProps {
  articleId: number;
}

export default function Comments({ articleId }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const { showToast } = useToast();

  const isLoggedIn = typeof window !== 'undefined' && !!localStorage.getItem('token');

  useEffect(() => {
    loadComments();
  }, [articleId]);

  async function loadComments() {
    try {
      const res = await api.get(`/comments/article/${articleId}`);
      setComments(res.data.comments || []);
    } catch {
      // Silently fail — comments are non-critical
    } finally {
      setLoading(false);
    }
  }

  async function postComment(content: string, parentId: number | null = null) {
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await api.post(`/comments/article/${articleId}`, {
        content: content.trim(),
        parent_id: parentId,
      });
      if (res.data.comment) {
        if (parentId) {
          // Add reply to parent
          setComments(prev => prev.map(c =>
            c.id === parentId ? { ...c, replies: [...c.replies, res.data.comment] } : c
          ));
        } else {
          setComments(prev => [...prev, res.data.comment]);
        }
      }
      setNewComment('');
      setReplyTo(null);
      setReplyContent('');
      showToast('Comment posted', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to post comment', 'error');
    } finally {
      setPosting(false);
    }
  }

  async function deleteComment(id: number) {
    try {
      await api.delete(`/comments/${id}`);
      setComments(prev => prev.filter(c => c.id !== id).map(c => ({
        ...c,
        replies: c.replies.filter(r => r.id !== id),
      })));
      showToast('Comment deleted', 'info');
    } catch {
      showToast('Failed to delete comment', 'error');
    }
  }

  function formatDate(dateStr: string) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  }

  const totalCount = comments.reduce((sum, c) => sum + 1 + c.replies.length, 0);

  return (
    <div className="mt-12 pt-8 border-t dark:border-gray-700">
      <h3 className="text-xl font-bold mb-6">
        Comments {totalCount > 0 && <span className="text-gray-400 font-normal text-base">({totalCount})</span>}
      </h3>

      {/* New comment form */}
      {isLoggedIn ? (
        <div className="mb-8">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            className="w-full px-4 py-3 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 resize-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            rows={3}
            maxLength={2000}
          />
          <div className="flex justify-between items-center mt-2">
            <span className="text-xs text-gray-400">{newComment.length}/2000</span>
            <button
              onClick={() => postComment(newComment)}
              disabled={posting || !newComment.trim()}
              className="btn btn-primary text-sm"
            >
              {posting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-8 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
          <p className="text-gray-500 dark:text-gray-400">
            <a href="/login" className="text-brand-600 hover:underline">Log in</a> or{' '}
            <a href="/register" className="text-brand-600 hover:underline">create an account</a> to comment.
          </p>
        </div>
      )}

      {/* Comments list */}
      {loading ? (
        <div className="text-center py-4 text-gray-400">Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <p>No comments yet. Be the first to share your thoughts!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div key={comment.id} className="group">
              {/* Main comment */}
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-brand-100 dark:bg-brand-900 rounded-full flex items-center justify-center text-sm font-bold text-brand-600 dark:text-brand-300">
                      {comment.user_name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <span className="font-medium text-sm">{comment.user_name}</span>
                    <span className="text-xs text-gray-400">{formatDate(comment.created_at)}</span>
                  </div>
                  {isLoggedIn && (
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                      <button onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)} className="text-xs text-brand-600 hover:underline">Reply</button>
                      <button onClick={() => deleteComment(comment.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{comment.content}</p>
              </div>

              {/* Replies */}
              {comment.replies.length > 0 && (
                <div className="ml-8 mt-2 space-y-2">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="p-3 bg-gray-100 dark:bg-gray-750 rounded-lg group/reply">
                      <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center text-xs font-bold text-green-600 dark:text-green-300">
                            {reply.user_name?.charAt(0).toUpperCase() || '?'}
                          </div>
                          <span className="font-medium text-xs">{reply.user_name}</span>
                          <span className="text-xs text-gray-400">{formatDate(reply.created_at)}</span>
                        </div>
                        {isLoggedIn && (
                          <button onClick={() => deleteComment(reply.id)} className="opacity-0 group-hover/reply:opacity-100 text-xs text-red-500 hover:underline">Delete</button>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{reply.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply form */}
              {replyTo === comment.id && (
                <div className="ml-8 mt-2">
                  <textarea
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Write a reply..."
                    className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 resize-none text-sm"
                    rows={2}
                    maxLength={2000}
                  />
                  <div className="flex gap-2 mt-1">
                    <button
                      onClick={() => postComment(replyContent, comment.id)}
                      disabled={posting || !replyContent.trim()}
                      className="btn btn-primary text-xs py-1 px-3"
                    >
                      Reply
                    </button>
                    <button onClick={() => { setReplyTo(null); setReplyContent(''); }} className="text-xs text-gray-500 hover:text-gray-700">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
