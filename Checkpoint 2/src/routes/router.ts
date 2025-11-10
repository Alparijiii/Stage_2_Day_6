import express from "express";
import {
  getProduct,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  filterProducts,
} from "../controllers/product";
import { register, login } from "../controllers/auth-user";
import { authMiddleware } from "../middleware/auth-middleware";
import { authorizeRoles } from "../middleware/role-middleware";
import { upload } from "../utils/multer";
import { limiter } from "../middleware/limit";

export const router = express.Router();

router.post("/auth/register",limiter, upload.single("picture"), register);
router.post("/auth/login", login);

router.get("/products", getProducts, filterProducts);
router.get("/product/:id", getProduct);
router.post("/product", limiter, upload.single("picture"), authMiddleware, authorizeRoles(["admin"]), createProduct);
router.put("/product/:id", limiter, upload.single("picture"), authMiddleware, authorizeRoles(["admin"]), updateProduct);
router.delete("/product/:id", authMiddleware, authorizeRoles(["admin"]), deleteProduct);

export default router;