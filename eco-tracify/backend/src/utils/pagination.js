export function parsePagination(query, { defaultLimit = 10, maxLimit = 50 } = {}) {
  const rawPage = Number.parseInt(query?.page, 10)
  const rawLimit = Number.parseInt(query?.limit, 10)

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit

  const skip = (page - 1) * limit
  return { page, limit, skip }
}

export function buildPagination(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  }
}
