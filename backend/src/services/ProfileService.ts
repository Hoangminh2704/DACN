import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface ProfileUpdateData {
    fullName?: string;
    phone?: string;
    gender?: string | null;
    dateOfBirth?: string | null;
    avatar?: string | null;
}

export class ProfileService {
    /**
     * Get user profile
     */
    static async getProfile(userId: string) {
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
    static async updateProfile(userId: string, data: ProfileUpdateData) {
        const updateData: any = {};

        if (data.fullName !== undefined) updateData.fullName = data.fullName;
        if (data.phone !== undefined) updateData.phoneNumber = data.phone;
        if (data.gender !== undefined) updateData.gender = data.gender;
        if (data.dateOfBirth !== undefined) updateData.dateOfBirth = data.dateOfBirth;
        if (data.avatar !== undefined) updateData.avatar = data.avatar;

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
