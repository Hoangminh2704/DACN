"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfileService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
class ProfileService {
    /**
     * Get user profile
     */
    static async getProfile(userId) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                username: true,
                fullName: true,
                phoneNumber: true,
                gender: true,
                dateOfBirth: true,
                avatar: true,
                role: true,
                createdAt: true,
                updatedAt: true
            }
        });
        if (!user) {
            throw new Error('User not found');
        }
        return {
            id: user.id,
            email: user.email,
            username: user.username,
            fullName: user.fullName,
            phone: user.phoneNumber,
            gender: user.gender,
            dateOfBirth: user.dateOfBirth,
            avatar: user.avatar,
            role: user.role,
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
        };
    }
    /**
     * Update user profile
     */
    static async updateProfile(userId, data) {
        const updateData = {};
        if (data.fullName !== undefined)
            updateData.fullName = data.fullName;
        if (data.phone !== undefined)
            updateData.phoneNumber = data.phone;
        if (data.gender !== undefined)
            updateData.gender = data.gender;
        if (data.dateOfBirth !== undefined)
            updateData.dateOfBirth = data.dateOfBirth;
        if (data.avatar !== undefined)
            updateData.avatar = data.avatar;
        const user = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: {
                id: true,
                email: true,
                username: true,
                fullName: true,
                phoneNumber: true,
                gender: true,
                dateOfBirth: true,
                avatar: true,
                role: true,
                createdAt: true,
                updatedAt: true
            }
        });
        return {
            id: user.id,
            email: user.email,
            username: user.username,
            fullName: user.fullName,
            phone: user.phoneNumber,
            gender: user.gender,
            dateOfBirth: user.dateOfBirth,
            avatar: user.avatar,
            role: user.role,
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
        };
    }
}
exports.ProfileService = ProfileService;
