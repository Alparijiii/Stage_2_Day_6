import multer from "multer";
import path from "path";
import { FileFilterCallback } from "multer";
import { Request } from "express";
import fs from "fs";

const storage = multer.diskStorage({
    destination:'src/uploads',
    filename:(req, file, cb)=>{
        cb(null, `${Date.now()}-${file.originalname}`);
    },
});

const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Hanya file gambar (JPEG, JPG, PNG, GIF) yang diizinkan!'));
    }
}

export const upload = multer({
    storage,
    fileFilter: fileFilter,
});

const uploadDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
