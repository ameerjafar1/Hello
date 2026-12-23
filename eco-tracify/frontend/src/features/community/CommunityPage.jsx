import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import {
  addPostComment,
  createPost,
  deletePost,
  deletePostComment,
  listPosts,
  togglePostLike,
  updatePost,
} from '../../services/ecotrackifyService.js'
import { AlertBanner } from '../../components/ui/AlertBanner.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Icon } from '../../components/ui/Icon.jsx'

export function CommunityPage() {
  const { token } = useAuth()
  const [posts, setPosts] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [content, setContent] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingContent, setEditingContent] = useState('')
  const [openComments, setOpenComments] = useState({})
  const [commentDrafts, setCommentDrafts] = useState({})
  const [commentLoading, setCommentLoading] = useState({})
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loadPosts = useCallback(
    async (page = 1) => {
      if (!token) return
      const data = await listPosts(token, { page, limit: 10 })
      setPosts(data.posts || [])
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 })
    },
    [token]
  )

  useEffect(() => {
    let active = true
    async function init() {
      if (!token) return
      try {
        const data = await listPosts(token, { page: 1, limit: 10 })
        if (active) {
          setPosts(data.posts || [])
          setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 })
        }
      } catch {
        // Ignore initial load error
      }
    }
    init()
    return () => {
      active = false
    }
  }, [token])

  async function handlePublish(event) {
    event.preventDefault()
    if (!content.trim()) return
    setNotice(null)
    setSubmitting(true)
    try {
      const res = await createPost(token, { content: content.trim() })
      setNotice({ type: 'success', text: res.message })
      setContent('')
      await loadPosts(1)
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLike(id) {
    try {
      const res = await togglePostLike(token, id)
      setPosts((prev) => prev.map((p) => (p.id === id ? res.post : p)))
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  async function handleAddComment(event, postId) {
    event.preventDefault()
    const draft = (commentDrafts[postId] || '').trim()
    if (!draft) return

    setCommentLoading((prev) => ({ ...prev, [postId]: true }))
    try {
      const res = await addPostComment(token, postId, { content: draft })
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.post : p)))
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }))
      setOpenComments((prev) => ({ ...prev, [postId]: true }))
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setCommentLoading((prev) => ({ ...prev, [postId]: false }))
    }
  }

  async function handleDeleteComment(postId, commentId) {
    try {
      const res = await deletePostComment(token, postId, commentId)
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.post : p)))
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  async function handleSaveEdit(id) {
    if (!editingContent.trim()) return
    try {
      const res = await updatePost(token, id, { content: editingContent.trim() })
      setPosts((prev) => prev.map((p) => (p.id === id ? res.post : p)))
      setEditingId(null)
      setEditingContent('')
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  async function handleDelete(id) {
    try {
      await deletePost(token, id)
      setPosts((prev) => prev.filter((p) => p.id !== id))
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  return (
    <div className="mx-auto max-w-[780px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="eco-font-display text-[28px] font-semibold tracking-[-0.03em] text-[var(--eco-ink-900)]">
            Community Feed
          </h1>
          <p className="text-[13px] text-[var(--eco-ink-500)]">
            Public feed showing the latest 10 posts per page. Like and comment on member updates.
          </p>
        </div>

        <span className="rounded-full border border-[var(--eco-border)] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[var(--eco-ink-700)]">
          {pagination.total ?? posts.length} total posts
        </span>
      </div>

      <form
        onSubmit={handlePublish}
        className="rounded-[18px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)] space-y-3"
      >
        <textarea
          rows={3}
          minLength={3}
          maxLength={1000}
          required
          placeholder="What greener choice are you celebrating today?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-3.5 text-[13.5px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
        />
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-[var(--eco-ink-400)]">{content.length} / 1000</span>
          <Button type="submit" loading={submitting} className="!w-auto !h-10 px-5">
            Publish post
          </Button>
        </div>
      </form>

      {notice && <AlertBanner type={notice.type} message={notice.text} />}

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-12 text-center text-[13px] text-[var(--eco-ink-500)]">
            No community posts yet. Start the conversation!
          </div>
        ) : (
          posts.map((post) => {
            const commentsVisible = Boolean(openComments[post.id])
            const comments = post.comments || []

            return (
              <article
                key={post.id}
                className="rounded-[18px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--eco-moss-200)] text-[11px] font-bold text-[var(--eco-forest-900)] uppercase">
                      {post.author.displayName.slice(0, 2)}
                    </span>
                    <div>
                      <span className="block text-[13px] font-semibold text-[var(--eco-ink-900)]">
                        @{post.author.displayName}
                      </span>
                      <span className="block text-[10.5px] text-[var(--eco-ink-400)]">
                        {new Date(post.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {post.isOwner && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Edit post"
                        onClick={() => {
                          setEditingId(post.id)
                          setEditingContent(post.content)
                        }}
                        className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] text-[var(--eco-ink-500)] hover:bg-[var(--eco-bg-subtle)]"
                      >
                        <Icon name="edit" size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete post"
                        onClick={() => handleDelete(post.id)}
                        className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] text-[var(--eco-error-text)] hover:bg-[var(--eco-error-bg)]"
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {editingId === post.id ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="w-full rounded-[10px] border border-[var(--eco-sage-400)] p-3 text-[13px] outline-none"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={() => handleSaveEdit(post.id)}
                        className="!w-auto !h-9 px-4 !text-[12px]"
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setEditingId(null)}
                        className="!w-auto !h-9 px-4 !text-[12px]"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3.5 text-[13.5px] leading-[1.65] text-[var(--eco-ink-800)] whitespace-pre-wrap">
                    {post.content}
                  </p>
                )}

                {/* Like & Comment Action Bar */}
                <div className="mt-4 flex items-center gap-3 border-t border-[var(--eco-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => handleLike(post.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                      post.likedByMe
                        ? 'border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]'
                        : 'border-[var(--eco-border)] bg-white text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-subtle)]'
                    }`}
                  >
                    <Icon
                      name="heart"
                      size={13}
                      className={post.likedByMe ? 'fill-current' : ''}
                    />
                    <span>{post.likesCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--eco-border)] bg-white px-3 py-1 text-[12px] font-semibold text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-subtle)]"
                  >
                    <span>
                      {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
                    </span>
                  </button>
                </div>

                {/* Comments Drawer */}
                {commentsVisible && (
                  <div className="mt-3.5 space-y-3 rounded-[12px] bg-[var(--eco-bg-canvas)] p-3.5">
                    {comments.length === 0 ? (
                      <p className="text-[12px] text-[var(--eco-ink-500)]">
                        No comments yet. Be the first to reply!
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {comments.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-start justify-between gap-2 rounded-[10px] border border-[var(--eco-border)] bg-white px-3 py-2 text-[12.5px]"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[var(--eco-forest-800)]">
                                @{c.author.displayName}
                              </span>{' '}
                              <span className="text-[var(--eco-ink-800)]">{c.content}</span>
                              <span className="mt-0.5 block text-[10px] text-[var(--eco-ink-400)]">
                                {new Date(c.createdAt).toLocaleString()}
                              </span>
                            </div>
                            {c.isOwner && (
                              <button
                                type="button"
                                aria-label="Delete comment"
                                onClick={() => handleDeleteComment(post.id, c.id)}
                                className="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded text-[var(--eco-error-text)] hover:bg-[var(--eco-error-bg)]"
                              >
                                <Icon name="trash" size={12} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => handleAddComment(e, post.id)}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        type="text"
                        minLength={1}
                        maxLength={500}
                        required
                        placeholder="Write a comment…"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        className="h-9 flex-1 rounded-[8px] border border-[var(--eco-border)] bg-white px-3 text-[12.5px] outline-none focus:border-[var(--eco-sage-400)]"
                      />
                      <Button
                        type="submit"
                        loading={Boolean(commentLoading[post.id])}
                        loadingText="…"
                        className="!w-auto !h-9 px-3.5 !text-[12px]"
                      >
                        Reply
                      </Button>
                    </form>
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>

      {/* Pagination Bar */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[var(--eco-border)] pt-4">
          <span className="text-[12px] text-[var(--eco-ink-500)]">
            Showing page {pagination.page} of {pagination.totalPages} (10 posts / page)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              disabled={pagination.page <= 1}
              onClick={() => loadPosts(pagination.page - 1)}
              className="!w-auto !h-9 !px-3.5 !text-[12px]"
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadPosts(pagination.page + 1)}
              className="!w-auto !h-9 !px-3.5 !text-[12px]"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
