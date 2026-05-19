/**
 * Category Controller
 * Quản lý danh mục sản phẩm của từng shop
 */

import { Request, Response } from 'express';
import prisma from '../utils/prisma';

/**
 * Chuyển string tiếng Việt thành slug
 * Ví dụ: "Điện thoại & Phụ kiện" -> "dien-thoai-phu-kien"
 */
function slugify(text: string): string {
    const vietnameseMap: { [key: string]: string } = {
        'à': 'a', 'á': 'a', 'ạ': 'a', 'ả': 'a', 'ã': 'a', 'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ậ': 'a', 'ẩ': 'a', 'ẫ': 'a', 'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ặ': 'a', 'ẳ': 'a', 'ẵ': 'a',
        'è': 'e', 'é': 'e', 'ẹ': 'e', 'ẻ': 'e', 'ẽ': 'e', 'ê': 'e', 'ề': 'e', 'ế': 'e', 'ệ': 'e', 'ể': 'e', 'ễ': 'e',
        'ì': 'i', 'í': 'i', 'ị': 'i', 'ỉ': 'i', 'ĩ': 'i',
        'ò': 'o', 'ó': 'o', 'ọ': 'o', 'ỏ': 'o', 'õ': 'o', 'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ộ': 'o', 'ổ': 'o', 'ỗ': 'o', 'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ợ': 'o', 'ở': 'o', 'ỡ': 'o',
        'ù': 'u', 'ú': 'u', 'ụ': 'u', 'ủ': 'u', 'ũ': 'u', 'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ự': 'u', 'ử': 'u', 'ữ': 'u',
        'ỳ': 'y', 'ý': 'y', 'ỵ': 'y', 'ỷ': 'y', 'ỹ': 'y',
        'đ': 'd',
        'À': 'A', 'Á': 'A', 'Ạ': 'A', 'Ả': 'A', 'Ã': 'A', 'Â': 'A', 'Ầ': 'A', 'Ấ': 'A', 'Ậ': 'A', 'Ẩ': 'A', 'Ẫ': 'A', 'Ă': 'A', 'Ằ': 'A', 'Ắ': 'A', 'Ặ': 'A', 'Ẳ': 'A', 'Ẵ': 'A',
        'È': 'E', 'É': 'E', 'Ẹ': 'E', 'Ẻ': 'E', 'Ẽ': 'E', 'Ê': 'E', 'Ề': 'E', 'Ế': 'E', 'Ệ': 'E', 'Ể': 'E', 'Ễ': 'E',
        'Ì': 'I', 'Í': 'I', 'Ị': 'I', 'Ỉ': 'I', 'Ĩ': 'I',
        'Ò': 'O', 'Ó': 'O', 'Ọ': 'O', 'Ỏ': 'O', 'Õ': 'O', 'Ô': 'O', 'Ồ': 'O', 'Ố': 'O', 'Ộ': 'O', 'Ổ': 'O', 'Ỗ': 'O', 'Ơ': 'O', 'Ờ': 'O', 'Ớ': 'O', 'Ợ': 'O', 'Ở': 'O', 'Ỡ': 'O',
        'Ù': 'U', 'Ú': 'U', 'Ụ': 'U', 'Ủ': 'U', 'Ũ': 'U', 'Ư': 'U', 'Ừ': 'U', 'Ứ': 'U', 'Ự': 'U', 'Ử': 'U', 'Ữ': 'U',
        'Ỳ': 'Y', 'Ý': 'Y', 'Ỵ': 'Y', 'Ỷ': 'Y', 'Ỹ': 'Y',
        'Đ': 'D'
    };

    return text
        .split('')
        .map(char => vietnameseMap[char] || char)
        .join('')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export class CategoryController {
    /**
     * GET /api/stores/:storeId/categories
     * Lấy tất cả categories của 1 shop
     */
    async getCategories(req: Request, res: Response) {
        try {
            const { storeId } = req.params;
            const { isActive } = req.query;

            const where: any = { storeId };
            if (isActive !== undefined) {
                where.isActive = isActive === 'true';
            }

            const categories = await prisma.category.findMany({
                where,
                orderBy: [{ order: 'asc' }, { createdAt: 'desc' }]
            });

            res.json(categories);
        } catch (error) {
            console.error('Error fetching categories:', error);
            res.status(500).json({ error: 'Failed to fetch categories' });
        }
    }

    /**
     * GET /api/stores/:storeId/categories/:id
     * Lấy 1 category theo ID
     */
    async getCategoryById(req: Request, res: Response) {
        try {
            const { storeId, id } = req.params;

            const category = await prisma.category.findUnique({
                where: { id, storeId }
            });

            if (!category) {
                return res.status(404).json({ error: 'Category not found' });
            }

            res.json(category);
        } catch (error) {
            console.error('Error fetching category:', error);
            res.status(500).json({ error: 'Failed to fetch category' });
        }
    }

    /**
     * POST /api/stores/:storeId/categories
     * Tạo category mới cho shop
     */
    async createCategory(req: Request, res: Response) {
        try {
            const { storeId } = req.params;
            const { name, slug, description, imageUrl, isActive, order } = req.body;

            // Validation
            if (!name || !name.trim()) {
                return res.status(400).json({ error: 'Category name is required' });
            }

            // Auto-generate slug if not provided
            const categorySlug = slug || slugify(name);

            // Check if slug already exists for this store
            const existing = await prisma.category.findUnique({
                where: {
                    storeId_slug: {
                        storeId,
                        slug: categorySlug
                    }
                }
            });

            if (existing) {
                return res.status(400).json({ error: 'Category slug already exists' });
            }

            const category = await prisma.category.create({
                data: {
                    storeId,
                    name: name.trim(),
                    slug: categorySlug,
                    description: description || null,
                    imageUrl: imageUrl || null,
                    isActive: isActive !== undefined ? isActive : true,
                    order: order !== undefined ? Number(order) : 0
                }
            });

            res.status(201).json(category);
        } catch (error) {
            console.error('Error creating category:', error);
            res.status(500).json({ error: 'Failed to create category' });
        }
    }

    /**
     * PUT /api/stores/:storeId/categories/:id
     * Cập nhật category (Cross-object guard: category must belong to storeId)
     */
    async updateCategory(req: Request, res: Response) {
        try {
            const { storeId, id } = req.params;
            const { name, slug, description, imageUrl, isActive, order } = req.body;

            // Cross-object mutation guard
            const existing = await prisma.category.findUnique({ where: { id } });
            if (!existing) {
                return res.status(404).json({ error: 'Category not found' });
            }
            if (existing.storeId !== storeId) {
                return res.status(403).json({ error: 'Forbidden — this category does not belong to your store' });
            }

            if (!existing) {
                return res.status(404).json({ error: 'Category not found' });
            }

            // If slug is being changed, check for duplicates
            let finalSlug = existing.slug;
            if (slug !== undefined) {
                finalSlug = slug || slugify(name || existing.name);

                if (finalSlug !== existing.slug) {
                    const duplicateSlug = await prisma.category.findUnique({
                        where: {
                            storeId_slug: {
                                storeId,
                                slug: finalSlug
                            }
                        }
                    });

                    if (duplicateSlug) {
                        return res.status(400).json({ error: 'Category slug already exists' });
                    }
                }
            }

            const updateData: any = {};
            if (name !== undefined) updateData.name = name.trim();
            if (slug !== undefined) updateData.slug = finalSlug;
            if (description !== undefined) updateData.description = description;
            if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
            if (isActive !== undefined) updateData.isActive = isActive;
            if (order !== undefined) updateData.order = Number(order);

            const category = await prisma.category.update({
                where: { id, storeId },
                data: updateData
            });

            res.json(category);
        } catch (error) {
            console.error('Error updating category:', error);
            res.status(500).json({ error: 'Failed to update category' });
        }
    }

    /**
     * DELETE /api/stores/:storeId/categories/:id
     * Xóa category (Cross-object guard)
     */
    async deleteCategory(req: Request, res: Response) {
        try {
            const { storeId, id } = req.params;

            // Cross-object mutation guard
            const existing = await prisma.category.findUnique({ where: { id } });
            if (!existing) {
                return res.status(404).json({ error: 'Category not found' });
            }
            if (existing.storeId !== storeId) {
                return res.status(403).json({ error: 'Forbidden — this category does not belong to your store' });
            }

            await prisma.category.delete({
                where: { id, storeId }
            });

            res.json({ message: 'Category deleted successfully' });
        } catch (error) {
            console.error('Error deleting category:', error);
            res.status(500).json({ error: 'Failed to delete category' });
        }
    }
}

export default new CategoryController();
