import { rateLimit } from "express-rate-limit";

export const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 1,
  message: {
    success: false,
    message: "Terlalu banyak percobaan upload foto. Coba lagi setelah 10 menit.",
  },
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json(options.message);
  },
});
