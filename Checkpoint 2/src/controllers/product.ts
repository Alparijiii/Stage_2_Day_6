import { Request, Response, NextFunction } from "express";
import { prisma } from "../connection/client";
import { createProductSchema, updateProductSchema } from "../validation/product-validation";
import { AuthRequest } from "../middleware/auth-middleware";
import path from "path";

export const getProducts = async (req: Request, res: Response) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { id: "asc" },
    });
    res.status(200).json({ success: true, data: products });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
};

export const getProduct = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ success: false, message: "Invalid ID" });

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch product" });
  }
};

export const createProduct = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { error, value } = createProductSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const user = req.user;
    let supplierId: number | null = null;

    if (user?.role === "supplier") supplierId = user.id;
    else if (req.body.supplierId) supplierId = Number(req.body.supplierId);
    else return res.status(400).json({ success: false, message: "supplierId required" });

    let picturePath = value.picture || "";
    if (req.file) {
      picturePath = path.join("uploads", req.file.filename);
    }

    const product = await prisma.product.create({
      data: {
        name: value.name,
        price: value.price,
        stock: value.stock,
        supplierId,
        picture: picturePath,
      },
    });

    res.status(201).json({ success: true, message: "Product created", data: product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ success: false, message: "Invalid product ID" });

    const { error, value } = updateProductSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const user = req.user;
    if (user?.role === "supplier" && product.supplierId !== user.id) {
      return res.status(403).json({ success: false, message: "Forbidden. Not your product." });
    }

    if (req.file) value.picture = path.join("uploads", req.file.filename);

    const updated = await prisma.product.update({ where: { id }, data: value });
    res.status(200).json({ success: true, message: "Product updated", data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ success: false, message: "Invalid product ID" });

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const user = req.user;
    if (user?.role === "supplier" && product.supplierId !== user.id) {
      return res.status(403).json({ success: false, message: "Forbidden. Not your product." });
    }

    await prisma.product.delete({ where: { id } });
    res.status(200).json({ success: true, message: "Product deleted" });
  } catch (err) {
    next(err);
  }
};

export const getSuppliersProducts = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });

    const products = user.role === "supplier"
      ? await prisma.product.findMany({ where: { supplierId: user.id } })
      : await prisma.product.findMany();

    res.status(200).json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

export const filterProducts = async (req: Request, res: Response) => {
  try {
    const { sortBy, order, minPrice, maxPrice, limit, offset } = req.query;
    const filters: any = {};
    if (minPrice) filters.price = { gte: Number(minPrice) };
    if (maxPrice) filters.price = { ...filters.price, lte: Number(maxPrice) };

    const orderBy: any = sortBy && order ? { [sortBy as string]: order as "asc" | "desc" } : { id: "asc" };
    const take = limit ? Number(limit) : undefined;
    const skip = offset ? Number(offset) : undefined;

    const [products, total] = await Promise.all([
      prisma.product.findMany({ where: filters, orderBy, take, skip }),
      prisma.product.count({ where: filters }),
    ]);

    res.status(200).json({ success: true, data: products, total });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
};
