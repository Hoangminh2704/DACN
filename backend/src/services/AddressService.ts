import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface AddressData {
    name: string;
    phone: string;
    province: string;
    district: string;
    ward: string;
    street: string;
    type: 'home' | 'office';
    isDefault?: boolean;
}

export class AddressService {
    /**
     * Get all addresses for a user
     */
    static async getAddresses(userId: string) {
        const addresses = await prisma.address.findMany({
            where: { userId },
            orderBy: [
                { isDefault: 'desc' },
                { createdAt: 'desc' }
            ]
        });

        return addresses.map(addr => ({
            ...addr,
            fullAddress: `${addr.street}, ${addr.ward}, ${addr.district}, ${addr.province}`
        }));
    }

    /**
     * Create a new address
     */
    static async createAddress(userId: string, data: AddressData) {
        const fullAddress = `${data.street}, ${data.ward}, ${data.district}, ${data.province}`;

        // If this is set as default, unset all other defaults
        if (data.isDefault) {
            await prisma.address.updateMany({
                where: { userId, isDefault: true },
                data: { isDefault: false }
            });
        }

        const address = await prisma.address.create({
            data: {
                userId,
                name: data.name,
                phone: data.phone,
                province: data.province,
                district: data.district,
                ward: data.ward,
                street: data.street,
                fullAddress,
                type: data.type,
                isDefault: data.isDefault || false
            }
        });

        // If this is default, update user's address field
        if (data.isDefault) {
            await prisma.user.update({
                where: { id: userId },
                data: { address: fullAddress }
            });
        }

        return address;
    }

    /**
     * Update an existing address
     */
    static async updateAddress(addressId: string, userId: string, data: Partial<AddressData>) {
        // Verify ownership
        const existing = await prisma.address.findFirst({
            where: { id: addressId, userId }
        });

        if (!existing) {
            throw new Error('Address not found or access denied');
        }

        // If setting as default, unset other defaults
        if (data.isDefault) {
            await prisma.address.updateMany({
                where: { userId, isDefault: true, id: { not: addressId } },
                data: { isDefault: false }
            });
        }

        const updateData: any = { ...data };

        // Rebuild fullAddress if any address component changed
        let newFullAddress: string | null = null;
        if (data.street || data.ward || data.district || data.province) {
            const street = data.street || existing.street;
            const ward = data.ward || existing.ward;
            const district = data.district || existing.district;
            const province = data.province || existing.province;
            newFullAddress = `${street}, ${ward}, ${district}, ${province}`;
            updateData.fullAddress = newFullAddress;
        }

        const address = await prisma.address.update({
            where: { id: addressId },
            data: updateData
        });

        // If this is being set as default, update user's address field
        if (data.isDefault) {
            const addressToUse = newFullAddress || existing.fullAddress;
            await prisma.user.update({
                where: { id: userId },
                data: { address: addressToUse }
            });
        }

        return address;
    }

    /**
     * Delete an address
     */
    static async deleteAddress(addressId: string, userId: string) {
        // Verify ownership
        const existing = await prisma.address.findFirst({
            where: { id: addressId, userId }
        });

        if (!existing) {
            throw new Error('Address not found or access denied');
        }

        await prisma.address.delete({
            where: { id: addressId }
        });

        return { success: true };
    }

    /**
     * Set an address as default
     */
    static async setDefaultAddress(addressId: string, userId: string) {
        // Verify ownership
        const existing = await prisma.address.findFirst({
            where: { id: addressId, userId }
        });

        if (!existing) {
            throw new Error('Address not found or access denied');
        }

        // Unset all other defaults
        await prisma.address.updateMany({
            where: { userId, isDefault: true },
            data: { isDefault: false }
        });

        // Set this one as default
        const address = await prisma.address.update({
            where: { id: addressId },
            data: { isDefault: true }
        });

        // Update user's address field with this default address
        await prisma.user.update({
            where: { id: userId },
            data: { address: existing.fullAddress }
        });

        return address;
    }
}
