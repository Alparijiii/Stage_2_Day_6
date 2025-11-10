import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import path from "path";
import { prisma } from "../connection/client";
import { registerSchema, loginSchema } from "../validation/auth-validation";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "change_this_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role } = req.body;
    const { error } = registerSchema.validate({ name, email, password, role });
    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "Email sudah terdaftar." });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    let picturePath = "";
    if (req.file) {
      picturePath = path.join("uploads", req.file.filename);
    }
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || "user",
        picture: picturePath,
      },
    });
    const token = jwt.sign({
         id: user.id, role: user.role },
         process.env.JWT_SECRET as string,
         { expiresIn: "1h" }
    );
    res.status(201).json({
      success: true,
      message: "Registrasi berhasil.",
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          picture: user.picture,
        },
        token,
      },
    });
  } catch (err: any) {
    console.error("Register error:", err);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server.",
      error: err.message,
    });
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });
    const { email, password } = value;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ success: false, message: "Email atau password salah." });
    // @ts-ignore
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success: false, message: "Email atau password salah." });
    const payload = { id: user.id, role: (user as any).role, name: user.name, email: user.email };
    const token = jwt.sign(
  { id: user.id, role: user.role },
  process.env.JWT_SECRET as string,
  { expiresIn: "1h" }
);
    res.status(200).json({
      success: true,
      message: "Login berhasil.",
      data: { user: { id: user.id, name: user.name, email: user.email, role: (user as any).role }, token },
    });
  } catch (err) {
    next(err);
  }
};