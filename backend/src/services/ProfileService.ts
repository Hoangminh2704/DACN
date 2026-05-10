import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface ProfileUpdateData {
    fullName?: string;
    phone?: string;
    gender?: string | null;
    dateOfBirth?: string | null;
    avatar?: string | null;
    occupation?: string | null;
    interests?: string[];
}

export interface ProfileWithVoucherResponse {
    success: boolean;
    data?: any;
    voucher?: any;
    message?: string;
    error?: string;
}

function generateVoucherCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'WELCOME';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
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
                isProfileCompleted: true,
                occupation: true,
                interests: true,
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
            isProfileCompleted: user.isProfileCompleted,
            occupation: user.occupation,
            interests: user.interests || [],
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
        if (data.occupation !== undefined) updateData.occupation = data.occupation;
        if (data.interests !== undefined) updateData.interests = data.interests;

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
                isProfileCompleted: true,
                occupation: true,
                interests: true,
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
            isProfileCompleted: user.isProfileCompleted,
            occupation: user.occupation,
            interests: user.interests || [],
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
        };
    }

    /**
     * Complete profile and create welcome voucher (transaction)
     */
    static async completeProfileAndCreateVoucher(userId: string, data: ProfileUpdateData): Promise<ProfileWithVoucherResponse> {
        try {
            const result = await prisma.$transaction(async (tx) => {
                // 1. Update profile data
                const updateData: any = {
                    isProfileCompleted: true
                };

                if (data.fullName !== undefined) updateData.fullName = data.fullName;
                if (data.phone !== undefined) updateData.phoneNumber = data.phone;
                if (data.gender !== undefined) updateData.gender = data.gender;
                if (data.dateOfBirth !== undefined) updateData.dateOfBirth = data.dateOfBirth;
                if (data.avatar !== undefined) updateData.avatar = data.avatar;
                if (data.occupation !== undefined) updateData.occupation = data.occupation;
                if (data.interests !== undefined) updateData.interests = data.interests;

                const user = await tx.user.update({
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
                        isProfileCompleted: true,
                        occupation: true,
                        interests: true,
                        createdAt: true,
                        updatedAt: true
                    }
                });

                // 2. Create welcome voucher
                const voucherCode = generateVoucherCode();
                const voucher = await tx.voucher.create({
                    data: {
                        userId: userId,
                        code: voucherCode,
                        discountPercent: 10,
                        discountAmount: 0,
                        minOrderAmount: 100000,
                        description: 'Mã giảm giá 10% cho đơn hàng đầu tiên - Chào mừng thành viên mới!',
                        isUsed: false,
                        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
                    }
                });

                return { user, voucher };
            });

            return {
                success: true,
                data: {
                    id: result.user.id,
                    email: result.user.email,
                    username: result.user.username,
                    fullName: result.user.fullName,
                    phone: result.user.phoneNumber,
                    gender: result.user.gender,
                    dateOfBirth: result.user.dateOfBirth,
                    avatar: result.user.avatar,
                    role: result.user.role,
                    isProfileCompleted: result.user.isProfileCompleted,
                    occupation: result.user.occupation,
                    interests: result.user.interests || [],
                    createdAt: result.user.createdAt.toISOString(),
                    updatedAt: result.user.updatedAt.toISOString()
                },
                voucher: {
                    code: result.voucher.code,
                    discountPercent: result.voucher.discountPercent,
                    minOrderAmount: result.voucher.minOrderAmount,
                    description: result.voucher.description,
                    expiresAt: result.voucher.expiresAt?.toISOString()
                },
                message: 'Hoàn tất hồ sơ và nhận voucher thành công!'
            };
        } catch (error: any) {
            console.error('Error completing profile:', error);
            return {
                success: false,
                error: error.message || 'Failed to complete profile'
            };
        }
    }
}
