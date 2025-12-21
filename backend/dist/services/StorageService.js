"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/services/StorageService.ts
const supabase_js_1 = require("@supabase/supabase-js");
const path_1 = __importDefault(require("path"));
class StorageService {
    constructor() {
        this.bucketName = "store-assets";
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
        if (!supabaseUrl || !supabaseKey) {
            throw new Error("Missing Supabase credentials in environment variables");
        }
        this.supabase = (0, supabase_js_1.createClient)(supabaseUrl, supabaseKey);
        console.log("✅ Supabase Storage Service initialized");
    }
    /**
     * Upload a file to Supabase Storage
     * @param file - Multer file object
     * @param folder - Folder name in bucket (e.g., 'logos', 'banners', 'intro')
     * @returns Public URL of uploaded file
     */
    async uploadFile(file, folder) {
        try {
            // Generate unique filename
            const timestamp = Date.now();
            const ext = path_1.default.extname(file.originalname);
            const basename = path_1.default
                .basename(file.originalname, ext)
                .toLowerCase()
                .replace(/[^a-z0-9]/g, "-")
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, "");
            const filename = `${folder}/${timestamp}-${basename}${ext}`;
            console.log(`📤 Uploading file to Supabase: ${filename}`);
            // Upload file buffer to Supabase
            const { data, error } = await this.supabase.storage
                .from(this.bucketName)
                .upload(filename, file.buffer, {
                contentType: file.mimetype,
                cacheControl: "3600",
                upsert: false,
            });
            if (error) {
                console.error("❌ Supabase upload error:", error);
                throw new Error(`Failed to upload file: ${error.message}`);
            }
            // Get public URL
            const { data: publicUrlData } = this.supabase.storage
                .from(this.bucketName)
                .getPublicUrl(data.path);
            const publicUrl = publicUrlData.publicUrl;
            console.log(`✅ File uploaded successfully: ${publicUrl}`);
            return publicUrl;
        }
        catch (error) {
            console.error("❌ Upload error:", error);
            throw error;
        }
    }
    /**
     * Upload multiple files to Supabase Storage
     * @param files - Array of Multer file objects
     * @param folder - Folder name in bucket
     * @returns Array of public URLs
     */
    async uploadMultipleFiles(files, folder) {
        const uploadPromises = files.map((file) => this.uploadFile(file, folder));
        return Promise.all(uploadPromises);
    }
    /**
     * Delete a file from Supabase Storage
     * @param fileUrl - Public URL of the file to delete
     * @returns Success boolean
     */
    async deleteFile(fileUrl) {
        try {
            // Extract path from URL
            const urlParts = fileUrl.split("/");
            const bucketIndex = urlParts.findIndex((part) => part === this.bucketName);
            if (bucketIndex === -1) {
                console.warn("⚠️ Invalid file URL for deletion:", fileUrl);
                return false;
            }
            const filePath = urlParts.slice(bucketIndex + 1).join("/");
            console.log(`🗑️ Deleting file from Supabase: ${filePath}`);
            const { error } = await this.supabase.storage
                .from(this.bucketName)
                .remove([filePath]);
            if (error) {
                console.error("❌ Supabase delete error:", error);
                return false;
            }
            console.log(`✅ File deleted successfully: ${filePath}`);
            return true;
        }
        catch (error) {
            console.error("❌ Delete error:", error);
            return false;
        }
    }
    /**
     * Delete a file by URL (alias for deleteFile)
     * @param fileUrl - Public URL of the file
     * @returns Success boolean
     */
    async deleteFileByUrl(fileUrl) {
        return this.deleteFile(fileUrl);
    }
    /**
     * Check if bucket exists, create if not
     */
    async ensureBucket() {
        try {
            const { data: buckets, error } = await this.supabase.storage.listBuckets();
            if (error) {
                console.error("❌ Failed to list buckets:", error);
                return;
            }
            const bucketExists = buckets?.some((b) => b.name === this.bucketName);
            if (!bucketExists) {
                console.log(`📦 Creating bucket: ${this.bucketName}`);
                const { error: createError } = await this.supabase.storage.createBucket(this.bucketName, {
                    public: true,
                });
                if (createError) {
                    console.error("❌ Failed to create bucket:", createError);
                }
                else {
                    console.log(`✅ Bucket created: ${this.bucketName}`);
                }
            }
            else {
                console.log(`✅ Bucket already exists: ${this.bucketName}`);
            }
        }
        catch (error) {
            console.error("❌ Bucket check error:", error);
        }
    }
}
exports.default = new StorageService();
