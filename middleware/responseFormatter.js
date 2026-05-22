/**
 * Response formatter middleware — standardizes all API responses
 * to a consistent format: { success, data, message, error, pagination }
 */
const responseFormatter = (req, res, next) => {
  // Override res.json to standardize responses
  const originalJson = res.json.bind(res)

  res.json = (body) => {
    // Don't re-format if already in standard format
    const isStandardResponse = body && typeof body === 'object' && typeof body.success === 'boolean'
    if (isStandardResponse) {
      return originalJson(body)
    }

    const statusCode = res.statusCode || 200

    const standardized = {
      success: body?.success ?? statusCode < 400,
      data: body?.data ?? null,
      message: body?.message ?? null,
      error: body?.error ?? null,
      pagination: body?.pagination ?? null,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      _standardized: true
    }

    // Preserve status code and use originalJson to avoid recursion
    res.statusCode = statusCode
    originalJson(standardized)
  }

  next()
}

module.exports = responseFormatter