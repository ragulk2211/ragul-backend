/**
 * Async handler wrapper — catches unhandled promise rejections in route handlers
 * and forwards them to the centralized error handler.
 *
 * Usage:
 *   router.get('/', asyncHandler(async (req, res, next) => { ... }))
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

module.exports = asyncHandler