import mongoose from 'mongoose'
import CommunityPost from '../models/CommunityPost.js'
import { AppError } from '../utils/appError.js'
import { buildPagination, parsePagination } from '../utils/pagination.js'
import { createNotification } from './notification.service.js'

function displayNameFromAuthor(author) {
  if (!author || !author.email) return 'member'
  return author.email.split('@')[0]
}

export function serializePost(doc, currentUserId) {
  const authorId = String(doc.author?._id || doc.author)
  const likes = Array.isArray(doc.likes) ? doc.likes : []
  const rawComments = Array.isArray(doc.comments) ? doc.comments : []
  const userIdStr = String(currentUserId)

  const comments = rawComments.map((c) => {
    const commentAuthorId = String(c.author?._id || c.author)
    return {
      id: String(c._id),
      content: c.content,
      author: {
        id: commentAuthorId,
        displayName: displayNameFromAuthor(c.author),
      },
      isOwner: commentAuthorId === userIdStr || authorId === userIdStr,
      createdAt: c.createdAt,
    }
  })

  return {
    id: String(doc._id),
    content: doc.content,
    author: {
      id: authorId,
      displayName: displayNameFromAuthor(doc.author),
    },
    likesCount: likes.length,
    likedByMe: likes.some((id) => String(id) === userIdStr),
    commentsCount: comments.length,
    comments,
    isOwner: authorId === userIdStr,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

export async function listPosts(currentUserId, query) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 50 })

  const [docs, total] = await Promise.all([
    CommunityPost.find()
      .populate('author', 'email')
      .populate('comments.author', 'email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    CommunityPost.countDocuments(),
  ])

  return {
    posts: docs.map((doc) => serializePost(doc, currentUserId)),
    pagination: buildPagination(total, page, limit),
  }
}

export async function createPost(currentUserId, { content }) {
  const post = await CommunityPost.create({
    author: currentUserId,
    content,
    likes: [],
    comments: [],
  })
  await post.populate('author', 'email')

  return {
    message: 'Post published to the community.',
    post: serializePost(post, currentUserId),
  }
}

export async function updatePost(currentUserId, postId, { content }) {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  const post = await CommunityPost.findById(postId)
    .populate('author', 'email')
    .populate('comments.author', 'email')
  if (!post) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  if (String(post.author?._id || post.author) !== String(currentUserId)) {
    throw new AppError('You do not have permission to edit this post.', 403, 'FORBIDDEN')
  }

  post.content = content
  await post.save()

  return {
    message: 'Post updated.',
    post: serializePost(post, currentUserId),
  }
}

export async function deletePost(currentUserId, postId) {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  const post = await CommunityPost.findById(postId)
  if (!post) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  if (String(post.author) !== String(currentUserId)) {
    throw new AppError('You do not have permission to delete this post.', 403, 'FORBIDDEN')
  }

  await post.deleteOne()
}

export async function togglePostLike(currentUserId, postId) {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  const post = await CommunityPost.findById(postId)
    .populate('author', 'email')
    .populate('comments.author', 'email')
  if (!post) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  const userIdStr = String(currentUserId)
  const existingIndex = post.likes.findIndex((id) => String(id) === userIdStr)

  let addedLike = false
  if (existingIndex >= 0) {
    post.likes.splice(existingIndex, 1)
  } else {
    post.likes.push(currentUserId)
    addedLike = true
  }

  await post.save()

  const authorId = String(post.author?._id || post.author)
  if (addedLike && authorId !== userIdStr) {
    await createNotification({
      userId: authorId,
      type: 'post_liked',
      message: 'Someone liked your community post.',
    })
  }

  return {
    post: serializePost(post, currentUserId),
  }
}

export async function addPostComment(currentUserId, postId, { content }) {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  const post = await CommunityPost.findById(postId)
  if (!post) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  post.comments.push({
    author: currentUserId,
    content,
  })
  await post.save()

  await post.populate('author', 'email')
  await post.populate('comments.author', 'email')

  const postAuthorId = String(post.author?._id || post.author)
  if (postAuthorId !== String(currentUserId)) {
    await createNotification({
      userId: postAuthorId,
      type: 'post_commented',
      message: 'Someone commented on your community post.',
    })
  }

  return {
    message: 'Comment added.',
    post: serializePost(post, currentUserId),
  }
}

export async function deletePostComment(currentUserId, postId, commentId) {
  if (!mongoose.isValidObjectId(postId) || !mongoose.isValidObjectId(commentId)) {
    throw new AppError('Comment not found.', 404, 'NOT_FOUND')
  }

  const post = await CommunityPost.findById(postId)
  if (!post) {
    throw new AppError('Post not found.', 404, 'NOT_FOUND')
  }

  const comment = post.comments.id(commentId)
  if (!comment) {
    throw new AppError('Comment not found.', 404, 'NOT_FOUND')
  }

  const userIdStr = String(currentUserId)
  const isCommentAuthor = String(comment.author) === userIdStr
  const isPostOwner = String(post.author) === userIdStr

  if (!isCommentAuthor && !isPostOwner) {
    throw new AppError('You do not have permission to delete this comment.', 403, 'FORBIDDEN')
  }

  comment.deleteOne()
  await post.save()

  await post.populate('author', 'email')
  await post.populate('comments.author', 'email')

  return {
    post: serializePost(post, currentUserId),
  }
}
