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
    }
    parseFilePath(fileUrl) {
        const urlParts = fileUrl.split("/");
        const bucketIndex = urlParts.findIndex((part) => part === this.bucketName);
        if (bucketIndex === -1)
            return null;
        return urlParts.slice(bucketIndex + 1).join("/");
    }
    async uploadFile(file, folder) {
        try {
            const timestamp = Date.now();
            const ext = path_1.default.extname(file.originalname);
            const basename = path_1.default
                .basename(file.originalname, ext)
                .toLowerCase()
                .replace(/[^a-z0-9]/g, "-")
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, "");
            const filename = `${folder}/${timestamp}-${basename}${ext}`;
            const { data, error } = await this.supabase.storage
                .from(this.bucketName)
                .upload(filename, file.buffer, {
                contentType: file.mimetype,
                cacheControl: "3600",
                upsert: false,
            });
            if (error) {
                throw new Error(`Failed to upload file: ${error.message}`);
            }
            const { data: publicUrlData } = this.supabase.storage
                .from(this.bucketName)
                .getPublicUrl(data.path);
            return publicUrlData.publicUrl;
        }
        catch (error) {
            console.error("Upload error:", error);
            throw error;
        }
    }
    async uploadMultipleFiles(files, folder) {
        const uploadPromises = files.map((file) => this.uploadFile(file, folder));
        return Promise.all(uploadPromises);
    }
    async deleteFile(fileUrl) {
        try {
            const filePath = this.parseFilePath(fileUrl);
            if (!filePath) {
                console.warn("Invalid file URL for deletion:", fileUrl);
                return false;
            }
            const { error } = await this.supabase.storage
                .from(this.bucketName)
                .remove([filePath]);
            if (error) {
                console.error("Supabase delete error:", error);
                return false;
            }
            return true;
        }
        catch (error) {
            console.error("Delete error:", error);
            return false;
        }
    }
    async deleteFileByUrl(fileUrl) {
        return this.deleteFile(fileUrl);
    }
    async listFilesInFolder(folder) {
        try {
            const { data, error } = await this.supabase.storage
                .from(this.bucketName)
                .list(folder);
            if (error) {
                console.error("Failed to list files:", error);
                return [];
            }
            return (data || [])
                .filter((item) => item.name)
                .map((item) => `${folder}/${item.name}`);
        }
        catch (error) {
            console.error("List files error:", error);
            return [];
        }
    }
    async deleteAllFilesInFolder(folder) {
        try {
            const files = await this.listFilesInFolder(folder);
            if (files.length === 0)
                return 0;
            const { error } = await this.supabase.storage
                .from(this.bucketName)
                .remove(files);
            if (error) {
                console.error("Failed to delete files:", error);
                return 0;
            }
            return files.length;
        }
        catch (error) {
            console.error("Delete folder files error:", error);
            return 0;
        }
    }
    async cleanUnusedFiles(folder, currentUrls) {
        try {
            const files = await this.listFilesInFolder(folder);
            if (files.length === 0)
                return 0;
            const currentPaths = currentUrls
                .filter((url) => url && url.includes(this.bucketName))
                .map((url) => {
                const filePath = this.parseFilePath(url);
                return filePath || "";
            })
                .filter(Boolean);
            const unusedFiles = files.filter((filePath) => !currentPaths.includes(filePath));
            if (unusedFiles.length === 0)
                return 0;
            const { error } = await this.supabase.storage
                .from(this.bucketName)
                .remove(unusedFiles);
            if (error) {
                console.error("Failed to clean files:", error);
                return 0;
            }
            return unusedFiles.length;
        }
        catch (error) {
            console.error("Clean unused files error:", error);
            return 0;
        }
    }
    async fileExists(fileUrl) {
        try {
            const filePath = this.parseFilePath(fileUrl);
            if (!filePath)
                return false;
            const { data, error } = await this.supabase.storage
                .from(this.bucketName)
                .list(filePath.substring(0, filePath.lastIndexOf("/")), {
                search: filePath.substring(filePath.lastIndexOf("/") + 1),
            });
            if (error) {
                console.error("Error checking file existence:", error.message);
                return false;
            }
            return data && data.length > 0;
        }
        catch (error) {
            console.error("File exists check error:", error);
            return false;
        }
    }
    async ensureBucket() {
        try {
            const { data: buckets, error } = await this.supabase.storage.listBuckets();
            if (error) {
                console.error("Failed to list buckets:", error);
                return;
            }
            const bucketExists = buckets?.some((b) => b.name === this.bucketName);
            if (!bucketExists) {
                const { error: createError } = await this.supabase.storage.createBucket(this.bucketName, {
                    public: true,
                });
                if (createError) {
                    console.error("Failed to create bucket:", createError);
                }
            }
        }
        catch (error) {
            console.error("Bucket check error:", error);
        }
    }
}
exports.default = new StorageService();
