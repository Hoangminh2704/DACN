/**
 * Category Management Page
 * Admin có thể tạo, sửa, xóa categories cho shop
 */

import React, { useState, useEffect } from 'react';
import { useAdmin } from '@shared/contexts/AdminContext';
import './CategoryPage.scss';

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

interface Category {
    id: string;
    name: string;
    slug: string;
    description?: string;
    imageUrl?: string;
    isActive: boolean;
    order: number;
    createdAt: string;
    updatedAt: string;
}

const CategoryPage: React.FC = () => {
    const { shop } = useAdmin();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        description: '',
        imageUrl: '',
        isActive: true,
        order: 0,
    });

    const storeId = shop?.id || '';

    useEffect(() => {
        if (storeId) {
            fetchCategories();
        }
    }, [storeId]);

    const fetchCategories = async () => {
        try {
            setLoading(true);
            const response = await fetch(`http://localhost:4000/api/stores/${storeId}/categories`);
            const data = await response.json();
            setCategories(data);
        } catch (err) {
            console.error('Failed to fetch categories:', err);
            setError('Không thể tải danh sách danh mục');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDialog = (category?: Category) => {
        if (category) {
            setEditingCategory(category);
            setFormData({
                name: category.name,
                slug: category.slug,
                description: category.description || '',
                imageUrl: category.imageUrl || '',
                isActive: category.isActive,
                order: category.order,
            });
        } else {
            setEditingCategory(null);
            setFormData({
                name: '',
                slug: '',
                description: '',
                imageUrl: '',
                isActive: true,
                order: 0,
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingCategory(null);
    };

    const handleNameChange = (name: string) => {
        setFormData({
            ...formData,
            name,
            // Auto-generate slug from name using slugify function
            slug: slugify(name),
        });
    };

    const handleSubmit = async () => {
        try {
            setLoading(true);
            setError('');

            if (!formData.name.trim()) {
                setError('Tên danh mục không được để trống');
                return;
            }

            const url = editingCategory
                ? `http://localhost:4000/api/stores/${storeId}/categories/${editingCategory.id}`
                : `http://localhost:4000/api/stores/${storeId}/categories`;

            const method = editingCategory ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save category');
            }

            await fetchCategories();
            handleCloseDialog();
        } catch (err: any) {
            console.error('Save failed:', err);
            setError(err.message || 'Lưu danh mục thất bại');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Bạn có chắc muốn xóa danh mục này?')) return;

        try {
            setLoading(true);
            const response = await fetch(`http://localhost:4000/api/stores/${storeId}/categories/${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) throw new Error('Delete failed');

            await fetchCategories();
        } catch (err) {
            console.error('Delete failed:', err);
            setError('Xóa danh mục thất bại');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleActive = async (category: Category) => {
        try {
            const response = await fetch(
                `http://localhost:4000/api/stores/${storeId}/categories/${category.id}`,
                {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ isActive: !category.isActive }),
                }
            );

            if (!response.ok) throw new Error('Toggle failed');

            await fetchCategories();
        } catch (err) {
            console.error('Toggle failed:', err);
            setError('Cập nhật trạng thái thất bại');
        }
    };

    return (
        <div className="category-page">
            <div className="category-header">
                <h1>Quản lý Danh mục</h1>
                <button className="btn-primary" onClick={() => handleOpenDialog()}>
                    <span className="material-symbols-outlined">add</span>
                    Thêm Danh mục
                </button>
            </div>

            {error && (
                <div className="alert alert-error">
                    {error}
                    <button onClick={() => setError('')}>×</button>
                </div>
            )}

            <div className="category-list">
                {loading && categories.length === 0 ? (
                    <div className="category-loading">Đang tải...</div>
                ) : categories.length === 0 ? (
                    <div className="category-empty">
                        <p>Chưa có danh mục nào. Nhấn "Thêm Danh mục" để tạo mới.</p>
                    </div>
                ) : (
                    <div className="category-grid">
                        {categories.map((category) => (
                            <div key={category.id} className="category-card">
                                {category.imageUrl && (
                                    <div className="category-image">
                                        <img src={category.imageUrl} alt={category.name} />
                                    </div>
                                )}
                                <div className="category-content">
                                    <div className="category-header-row">
                                        <h3>{category.name}</h3>
                                        <span className={`badge ${category.isActive ? 'badge-success' : 'badge-default'}`}>
                                            {category.isActive ? 'Hoạt động' : 'Tạm dừng'}
                                        </span>
                                    </div>
                                    <p className="category-slug">/{category.slug}</p>
                                    {category.description && (
                                        <p className="category-description">{category.description}</p>
                                    )}
                                    <div className="category-actions">
                                        <button
                                            className="btn-icon"
                                            onClick={() => handleToggleActive(category)}
                                            title={category.isActive ? 'Tạm dừng' : 'Kích hoạt'}
                                        >
                                            <span className="material-symbols-outlined">
                                                {category.isActive ? 'visibility_off' : 'visibility'}
                                            </span>
                                        </button>
                                        <button
                                            className="btn-icon"
                                            onClick={() => handleOpenDialog(category)}
                                            title="Sửa"
                                        >
                                            <span className="material-symbols-outlined">edit</span>
                                        </button>
                                        <button
                                            className="btn-icon btn-danger"
                                            onClick={() => handleDelete(category.id)}
                                            title="Xóa"
                                        >
                                            <span className="material-symbols-outlined">delete</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Dialog thêm/sửa category */}
            {dialogOpen && (
                <div className="modal-overlay" onClick={handleCloseDialog}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{editingCategory ? 'Cập nhật Danh mục' : 'Thêm Danh mục mới'}</h2>
                            <button className="btn-close" onClick={handleCloseDialog}>×</button>
                        </div>

                        <div className="modal-body">
                            <div className="form-group">
                                <label>Tên danh mục *</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.name}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    placeholder="VD: Điện thoại"
                                />
                            </div>

                            <div className="form-group">
                                <label>Slug (URL)</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.slug}
                                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                    placeholder="dien-thoai"
                                />
                                <p className="form-hint">URL thân thiện, tự động tạo từ tên</p>
                            </div>

                            <div className="form-group">
                                <label>Mô tả</label>
                                <textarea
                                    className="form-textarea"
                                    rows={3}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Mô tả về danh mục này..."
                                />
                            </div>

                            <div className="form-group">
                                <label>URL Hình ảnh</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.imageUrl}
                                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                                    placeholder="https://example.com/image.jpg"
                                />
                            </div>

                            <div className="form-group">
                                <label>Thứ tự hiển thị</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.order}
                                    onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
                                    min="0"
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={formData.isActive}
                                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                    />
                                    <span>Kích hoạt danh mục</span>
                                </label>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={handleCloseDialog}>
                                Hủy
                            </button>
                            <button
                                className="btn-primary"
                                onClick={handleSubmit}
                                disabled={loading || !formData.name.trim()}
                            >
                                {loading ? 'Đang lưu...' : 'Lưu'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CategoryPage;
