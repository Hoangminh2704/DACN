import React, { useEffect, useState, useCallback } from "react";
import { useAdmin } from "@shared/contexts/AdminContext";
import axios from "axios";
import "./CategoryManager.scss";

interface Category {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    isActive: boolean;
    order: number;
    createdAt: string;
    updatedAt: string;
}

const CategoryManager: React.FC = () => {
    const { shop } = useAdmin();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        name: "",
        slug: "",
        description: "",
        imageUrl: "",
        isActive: true,
        order: 0,
    });

    // Fetch categories
    const fetchCategories = useCallback(async () => {
        if (!shop?.id) return;

        setLoading(true);
        try {
            const response = await axios.get(
                `http://localhost:4000/api/stores/${shop.id}/categories`
            );
            setCategories(response.data);
        } catch (error) {
            console.error("Error fetching categories:", error);
            alert("Failed to load categories");
        } finally {
            setLoading(false);
        }
    }, [shop?.id]);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    // Open modal for add/edit
    const openModal = (category?: Category) => {
        if (category) {
            setEditingCategory(category);
            setFormData({
                name: category.name,
                slug: category.slug,
                description: category.description || "",
                imageUrl: category.imageUrl || "",
                isActive: category.isActive,
                order: category.order,
            });
        } else {
            setEditingCategory(null);
            setFormData({
                name: "",
                slug: "",
                description: "",
                imageUrl: "",
                isActive: true,
                order: 0,
            });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingCategory(null);
        setFormData({
            name: "",
            slug: "",
            description: "",
            imageUrl: "",
            isActive: true,
            order: 0,
        });
    };

    // Auto-generate slug from name
    const generateSlug = (name: string) => {
        const vietnameseMap: { [key: string]: string } = {
            à: "a", á: "a", ạ: "a", ả: "a", ã: "a", â: "a", ầ: "a", ấ: "a", ậ: "a", ẩ: "a", ẫ: "a",
            ă: "a", ằ: "a", ắ: "a", ặ: "a", ẳ: "a", ẵ: "a",
            è: "e", é: "e", ẹ: "e", ẻ: "e", ẽ: "e", ê: "e", ề: "e", ế: "e", ệ: "e", ể: "e", ễ: "e",
            ì: "i", í: "i", ị: "i", ỉ: "i", ĩ: "i",
            ò: "o", ó: "o", ọ: "o", ỏ: "o", õ: "o", ô: "o", ồ: "o", ố: "o", ộ: "o", ổ: "o", ỗ: "o",
            ơ: "o", ờ: "o", ớ: "o", ợ: "o", ở: "o", ỡ: "o",
            ù: "u", ú: "u", ụ: "u", ủ: "u", ũ: "u", ư: "u", ừ: "u", ứ: "u", ự: "u", ử: "u", ữ: "u",
            ỳ: "y", ý: "y", ỵ: "y", ỷ: "y", ỹ: "y",
            đ: "d",
        };

        return name
            .toLowerCase()
            .split("")
            .map((char) => vietnameseMap[char] || char)
            .join("")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    };

    // Handle form input change
    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value, type } = e.target;

        if (type === "checkbox") {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData((prev) => ({ ...prev, [name]: checked }));
        } else {
            setFormData((prev) => ({ ...prev, [name]: value }));

            // Auto-generate slug when name changes
            if (name === "name" && !editingCategory) {
                setFormData((prev) => ({ ...prev, slug: generateSlug(value) }));
            }
        }
    };

    // Handle save (create or update)
    const handleSave = async () => {
        if (!shop?.id) return;
        if (!formData.name.trim()) {
            alert("Category name is required");
            return;
        }

        try {
            if (editingCategory) {
                // Update existing category
                await axios.put(
                    `http://localhost:4000/api/stores/${shop.id}/categories/${editingCategory.id}`,
                    formData
                );
                alert("Category updated successfully!");
            } else {
                // Create new category
                await axios.post(
                    `http://localhost:4000/api/stores/${shop.id}/categories`,
                    formData
                );
                alert("Category created successfully!");
            }
            closeModal();
            fetchCategories();
        } catch (error: any) {
            console.error("Error saving category:", error);
            const errorMsg = error.response?.data?.error || "Failed to save category";
            alert(errorMsg);
        }
    };

    // Handle delete
    const handleDelete = async (category: Category) => {
        if (!shop?.id) return;
        if (!confirm(`Are you sure you want to delete "${category.name}"?`)) return;

        try {
            await axios.delete(
                `http://localhost:4000/api/stores/${shop.id}/categories/${category.id}`
            );
            alert("Category deleted successfully!");
            fetchCategories();
        } catch (error: any) {
            console.error("Error deleting category:", error);
            const errorMsg = error.response?.data?.error || "Failed to delete category";
            alert(errorMsg);
        }
    };

    // Toggle active status
    const toggleActive = async (category: Category) => {
        if (!shop?.id) return;

        try {
            await axios.put(
                `http://localhost:4000/api/stores/${shop.id}/categories/${category.id}`,
                { isActive: !category.isActive }
            );
            fetchCategories();
        } catch (error) {
            console.error("Error toggling category status:", error);
            alert("Failed to update category status");
        }
    };

    if (loading) {
        return (
            <div className="category-manager">
                <div className="loading-state">
                    <span className="material-symbols-outlined spin">progress_activity</span>
                    <p>Loading categories...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="category-manager">
            {/* Header */}
            <div className="page-header">
                <div className="header-content">
                    <h1>Categories</h1>
                    <p>Manage your product categories</p>
                </div>
            </div>

            {/* Toolbar */}
            <div className="toolbar-wrapper">
                <button className="btn-add-new" onClick={() => openModal()}>
                    <span className="material-symbols-outlined">add</span>
                    Add New Category
                </button>
                <div className="filters-group"></div>
            </div>

            {/* Categories Grid */}
            <div className="categories-grid">
                {categories.length === 0 ? (
                    <div className="empty-state">
                        <span className="material-symbols-outlined">category</span>
                        <h3>No categories yet</h3>
                        <p>Create your first category to organize your products</p>
                        <button className="btn-primary" onClick={() => openModal()}>
                            <span className="material-symbols-outlined">add</span>
                            Create Category
                        </button>
                    </div>
                ) : (
                    categories.map((category) => (
                        <div key={category.id} className="category-card">
                            <div className="category-image">
                                {category.imageUrl ? (
                                    <img src={category.imageUrl} alt={category.name} />
                                ) : (
                                    <div className="placeholder-image">
                                        <span className="material-symbols-outlined">category</span>
                                    </div>
                                )}
                            </div>
                            <div className="category-content">
                                <div className="category-header">
                                    <h3>{category.name}</h3>
                                    <div className="category-actions">
                                        <button
                                            className="btn-icon"
                                            onClick={() => openModal(category)}
                                            title="Edit"
                                        >
                                            <span className="material-symbols-outlined">edit</span>
                                        </button>
                                        <button
                                            className="btn-icon btn-danger"
                                            onClick={() => handleDelete(category)}
                                            title="Delete"
                                        >
                                            <span className="material-symbols-outlined">delete</span>
                                        </button>
                                    </div>
                                </div>
                                <p className="category-slug">/{category.slug}</p>
                                {category.description && (
                                    <p className="category-description">{category.description}</p>
                                )}
                                <div className="category-footer">
                                    <span className={`status-badge ${category.isActive ? "active" : "inactive"}`}>
                                        {category.isActive ? "Active" : "Inactive"}
                                    </span>
                                    <button
                                        className="btn-toggle"
                                        onClick={() => toggleActive(category)}
                                    >
                                        {category.isActive ? "Deactivate" : "Activate"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-container" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{editingCategory ? "Edit Category" : "Add New Category"}</h2>
                            <button className="btn-close" onClick={closeModal}>
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label htmlFor="name">
                                    Name <span className="required">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="Enter category name"
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="slug">Slug</label>
                                <input
                                    type="text"
                                    id="slug"
                                    name="slug"
                                    value={formData.slug}
                                    onChange={handleInputChange}
                                    placeholder="category-slug"
                                />
                                <small>Auto-generated from name. You can customize it.</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="description">Description</label>
                                <textarea
                                    id="description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    rows={3}
                                    placeholder="Enter category description"
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="imageUrl">Image URL</label>
                                <input
                                    type="text"
                                    id="imageUrl"
                                    name="imageUrl"
                                    value={formData.imageUrl}
                                    onChange={handleInputChange}
                                    placeholder="https://example.com/image.jpg"
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="order">Display Order</label>
                                    <input
                                        type="number"
                                        id="order"
                                        name="order"
                                        value={formData.order}
                                        onChange={handleInputChange}
                                        min="0"
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            name="isActive"
                                            checked={formData.isActive}
                                            onChange={handleInputChange}
                                        />
                                        <span>Active</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-cancel" onClick={closeModal}>
                                Cancel
                            </button>
                            <button className="btn-save" onClick={handleSave}>
                                <span className="material-symbols-outlined">save</span>
                                {editingCategory ? "Update" : "Create"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CategoryManager;
