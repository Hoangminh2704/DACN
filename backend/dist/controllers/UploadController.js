"use strict";
/**
 * Upload Controller - Handle file uploads
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadController = exports.upload = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// Config multer storage
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        const storeId = req.body.storeId || 'default';
        const uploadDir = path_1.default.join(__dirname, '../../uploads/policies', storeId);
        // Create directory if not exists
        if (!fs_1.default.existsSync(uploadDir)) {
            fs_1.default.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `policy-${uniqueSuffix}${path_1.default.extname(file.originalname)}`);
    }
});
const fileFilter = (req, file, cb) => {
    // Only allow PDF files
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    }
    else {
        cb(new Error('Only PDF files are allowed'));
    }
};
exports.upload = (0, multer_1.default)({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max
    }
});
class UploadController {
    /**
     * POST /api/upload/policy-pdf
     * Upload policy PDF file
     */
    async uploadPolicyPDF(req, res) {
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
        }
        catch (error) {
            console.error('Upload error:', error);
            res.status(500).json({ error: 'Upload failed' });
        }
    }
}
exports.UploadController = UploadController;
exports.default = new UploadController();
