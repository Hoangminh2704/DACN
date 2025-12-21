/**
 * Upload routes - File upload endpoints
 */

import { Router } from 'express';
import UploadController, { upload } from '../controllers/UploadController';

const router = Router();

// Upload policy PDF
router.post(
    '/policy-pdf',
    upload.single('file'),
    UploadController.uploadPolicyPDF.bind(UploadController)
);

export default router;
