import express from "express";

import { register, login } from "../controllers/auth-user";
import { upload } from "../utils/multer";
import { limiter } from "../middleware/limit";

export const router = express.Router();

router.post("/auth/register",limiter, upload.single("picture"), register);
router.post("/auth/login", login);

export default router;