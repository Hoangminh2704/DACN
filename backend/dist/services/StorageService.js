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
     * List all files in a folder
     * @param folder - Folder path (e.g., 'logos', 'slides')
     * @returns Array of file paths
     */
    async listFilesInFolder(folder) {
        try {
            console.log(`📂 Listing files in folder: ${folder}`);
            const { data, error } = await this.supabase.storage
                .from(this.bucketName)
                .list(folder);
            if (error) {
                console.error("❌ Failed to list files:", error);
                return [];
            }
            const filePaths = (data || [])
                .filter((item) => item.name) // Filter out empty names
                .map((item) => `${folder}/${item.name}`);
            console.log(`📂 Found ${filePaths.length} files in ${folder}`);
            return filePaths;
        }
        catch (error) {
            console.error("❌ List files error:", error);
            return [];
        }
    }
    /**
     * Delete all files in a folder
     * @param folder - Folder path to clean
     * @returns Number of deleted files
     */
    async deleteAllFilesInFolder(folder) {
        try {
            const files = await this.listFilesInFolder(folder);
            if (files.length === 0) {
                console.log(`📂 No files to delete in folder: ${folder}`);
                return 0;
            }
            console.log(`🗑️ Deleting ${files.length} files from folder: ${folder}`);
            const { error } = await this.supabase.storage
                .from(this.bucketName)
                .remove(files);
            if (error) {
                console.error("❌ Failed to delete files:", error);
                return 0;
            }
            console.log(`✅ Deleted ${files.length} files from folder: ${folder}`);
            return files.length;
        }
        catch (error) {
            console.error("❌ Delete folder files error:", error);
            return 0;
        }
    }
    /**
     * Clean unused files by comparing current URLs with stored URLs
     * @param folder - Folder to clean
     * @param currentUrls - Array of URLs currently in use (from database/UI)
     * @returns Number of deleted files
     */
    async cleanUnusedFiles(folder, currentUrls) {
        try {
            const files = await this.listFilesInFolder(folder);
            if (files.length === 0) {
                return 0;
            }
            // Extract file paths from current URLs
            const currentPaths = currentUrls
                .filter((url) => url && url.includes(this.bucketName))
                .map((url) => {
                const urlParts = url.split("/");
                const bucketIndex = urlParts.findIndex((part) => part === this.bucketName);
                return urlParts.slice(bucketIndex + 1).join("/");
            });
            // Find files not in current URLs
            const unusedFiles = files.filter((filePath) => !currentPaths.includes(filePath));
            if (unusedFiles.length === 0) {
                console.log(`📂 No unused files in folder: ${folder}`);
                return 0;
            }
            console.log(`🗑️ Cleaning ${unusedFiles.length} unused files from: ${folder}`);
            const { error } = await this.supabase.storage
                .from(this.bucketName)
                .remove(unusedFiles);
            if (error) {
                console.error("❌ Failed to clean files:", error);
                return 0;
            }
            console.log(`✅ Cleaned ${unusedFiles.length} unused files from: ${folder}`);
            return unusedFiles.length;
        }
        catch (error) {
            console.error("❌ Clean unused files error:", error);
            return 0;
        }
    }
    /**
     * Check if a file exists in Supabase Storage
     * @param fileUrl - Public URL of the file to check
     * @returns True if file exists, false otherwise
     */
    async fileExists(fileUrl) {
        try {
            // Extract path from URL
            const urlParts = fileUrl.split("/");
            const bucketIndex = urlParts.findIndex((part) => part === this.bucketName);
            if (bucketIndex === -1) {
                console.error(`❌ Invalid URL format: ${fileUrl}`);
                return false;
            }
            const filePath = urlParts.slice(bucketIndex + 1).join("/");
            // Try to get file metadata (doesn't download the file)
            const { data, error } = await this.supabase.storage
                .from(this.bucketName)
                .list(filePath.substring(0, filePath.lastIndexOf("/")), {
                search: filePath.substring(filePath.lastIndexOf("/") + 1),
            });
            if (error) {
                console.error(`❌ Error checking file existence: ${error.message}`);
                return false;
            }
            return data && data.length > 0;
        }
        catch (error) {
            console.error("❌ File exists check error:", error);
            return false;
        }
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
