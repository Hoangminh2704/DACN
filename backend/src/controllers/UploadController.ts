/**
 * Upload Controller - Handle file uploads
 */

import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Config multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const storeId = req.body.storeId || 'default';
        const uploadDir = path.join(__dirname, '../../uploads/policies', storeId);

        // Create directory if not exists
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `policy-${uniqueSuffix}${path.extname(file.originalname)}`);
    }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Only allow PDF files
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Only PDF files are allowed'));
    }
};

export const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max
    }
});

export class UploadController {
    /**
     * POST /api/upload/policy-pdf
     * Upload policy PDF file
     */
    async uploadPolicyPDF(req: Request, res: Response) {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }

            const storeId = req.body.storeId;
            if (!storeId) {
                return res.status(400).json({ error: 'storeId is required' });
            }

            // Construct URL
            const fileUrl = `/uploads/policies/${storeId}/${req.file.filename}`;

            res.json({
                success: true,
                url: fileUrl,
                filename: req.file.filename,
                size: req.file.size,
            });
        } catch (error) {
            console.error('Upload error:', error);
            res.status(500).json({ error: 'Upload failed' });
        }
    }
}

export default new UploadController();
