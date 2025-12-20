/**
 * Shop Policy Management Page
 * Admin có thể tạo, sửa, xóa, upload PDF policies
 */

import React, { useState, useEffect } from 'react';
import { useAdmin } from '@shared/contexts/AdminContext';
import './ShopPolicyPage.scss';

interface ShopPolicy {
    id: string;
    policyType: string;
    title: string;
    content?: string;
    pdfUrl?: string;
    description?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

const POLICY_TYPES = [
    { value: 'return', label: 'Return Policy' },
    { value: 'warranty', label: 'Warranty' },
    { value: 'shipping', label: 'Shipping' },
    { value: 'payment', label: 'Payment' },
    { value: 'privacy', label: 'Privacy' },
];

export const ShopPolicyPage: React.FC = () => {
    const { shop } = useAdmin();
    const [policies, setPolicies] = useState<ShopPolicy[]>([]);
    const [loading, setLoading] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingPolicy, setEditingPolicy] = useState<ShopPolicy | null>(null);
    const [error, setError] = useState('');

    // Form state
    const [formData, setFormData] = useState({
        policyType: 'return',
        title: '',
        content: '',
        pdfUrl: '',
        description: '',
    });

    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const storeId = shop?.id || '';

    useEffect(() => {
        if (storeId) {
            fetchPolicies();
        }
    }, [storeId]);

    const fetchPolicies = async () => {
        try {
            setLoading(true);
            const response = await fetch(`http://localhost:4000/api/stores/${storeId}/policies`);
            const data = await response.json();
            setPolicies(data);
        } catch (err) {
            console.error('Failed to fetch policies:', err);
            setError('Failed to load policies');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDialog = (policy?: ShopPolicy) => {
        if (policy) {
            setEditingPolicy(policy);
            setFormData({
                policyType: policy.policyType,
                title: policy.title,
                content: policy.content || '',
                pdfUrl: policy.pdfUrl || '',
                description: policy.description || '',
            });
        } else {
            setEditingPolicy(null);
            setFormData({
                policyType: 'return',
                title: '',
                content: '',
                pdfUrl: '',
                description: '',
            });
        }
        setSelectedFile(null);
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingPolicy(null);
        setSelectedFile(null);
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (file.type !== 'application/pdf') {
                setError('Chỉ chấp nhận file PDF');
                return;
            }
            setSelectedFile(file);
        }
    };

    const handleUploadPDF = async (): Promise<string | null> => {
        if (!selectedFile) return null;

        const formDataUpload = new FormData();
        formDataUpload.append('file', selectedFile);
        formDataUpload.append('storeId', storeId);

        try {
            const response = await fetch(`http://localhost:4000/api/upload/policy-pdf`, {
                method: 'POST',
                body: formDataUpload,
            });

            if (!response.ok) throw new Error('Upload failed');

            const data = await response.json();
            return data.url; // URL của PDF đã upload
        } catch (err) {
            console.error('Upload failed:', err);
            setError('Upload PDF thất bại');
            return null;
        }
    };

    const handleSubmit = async () => {
        try {
            setLoading(true);
            setError('');

            // Upload PDF nếu có
            let pdfUrl = formData.pdfUrl;
            if (selectedFile) {
                const uploadedUrl = await handleUploadPDF();
                if (uploadedUrl) {
                    pdfUrl = uploadedUrl;
                }
            }

            const payload = {
                ...formData,
                pdfUrl: pdfUrl || null,
                content: formData.content || null,
            };

            const url = editingPolicy
                ? `http://localhost:4000/api/stores/${storeId}/policies/${editingPolicy.id}`
                : `http://localhost:4000/api/stores/${storeId}/policies`;

            const method = editingPolicy ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) throw new Error('Failed to save policy');

            await fetchPolicies();
            handleCloseDialog();
        } catch (err) {
            console.error('Save failed:', err);
            setError('Lưu chính sách thất bại');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Bạn có chắc muốn xóa chính sách này?')) return;

        try {
            setLoading(true);
            const response = await fetch(`http://localhost:4000/api/stores/${storeId}/policies/${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) throw new Error('Delete failed');

            await fetchPolicies();
        } catch (err) {
            console.error('Delete failed:', err);
            setError('Xóa chính sách thất bại');
        } finally {
            setLoading(false);
        }
    };

    const handleViewPDF = (pdfUrl: string) => {
        window.open(pdfUrl, '_blank');
    };

    return (
        <div className="policy-page">
            <div className="page-header">
                <div className="header-content">
                    <h1 className="page-title">Shop Policies</h1>
                    <p className="page-subtitle">Manage your shop policies and terms</p>
                </div>
            </div>

            <div className="toolbar-wrapper">
                <button className="btn-add-new" onClick={() => handleOpenDialog()}>
                    <span className="material-symbols-outlined">add</span>
                    Add New Policy
                </button>
                <div className="filters-group"></div>
            </div>

            {error && (
                <div className="alert alert-error">
                    {error}
                    <button onClick={() => setError('')}>×</button>
                </div>
            )}

            <div className="policy-list">
                {policies.map((policy) => (
                    <div key={policy.id} className="policy-card">
                        <div className="policy-content">
                            <div className="policy-badges">
                                <span className="badge badge-primary">
                                    {POLICY_TYPES.find(t => t.value === policy.policyType)?.label}
                                </span>
                                <span className={`badge ${policy.isActive ? 'badge-success' : 'badge-default'}`}>
                                    {policy.isActive ? 'Active' : 'Inactive'}
                                </span>
                            </div>

                            <h3>{policy.title}</h3>

                            {policy.description && (
                                <p className="policy-description">{policy.description}</p>
                            )}

                            {policy.pdfUrl && (
                                <button
                                    className="btn-link"
                                    onClick={() => handleViewPDF(policy.pdfUrl!)}
                                >
                                    <span className="material-symbols-outlined">visibility</span>
                                    View PDF
                                </button>
                            )}

                            {policy.content && !policy.pdfUrl && (
                                <p className="policy-preview">
                                    {policy.content.substring(0, 150)}...
                                </p>
                            )}
                        </div>

                        <div className="policy-actions">
                            <button
                                className="btn-icon"
                                onClick={() => handleOpenDialog(policy)}
                                title="Edit"
                            >
                                <span className="material-symbols-outlined">edit</span>
                            </button>
                            <button
                                className="btn-icon btn-danger"
                                onClick={() => handleDelete(policy.id)}
                                title="Delete"
                            >
                                <span className="material-symbols-outlined">delete</span>
                            </button>
                        </div>
                    </div>
                ))}

                {policies.length === 0 && !loading && (
                    <div className="policy-empty">
                        <p>No policies yet. Click "Add New Policy" to create one.</p>
                    </div>
                )}
            </div>

            {/* Dialog add/edit policy */}
            {dialogOpen && (
                <div className="modal-overlay" onClick={handleCloseDialog}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{editingPolicy ? 'Update Policy' : 'Add New Policy'}</h2>
                            <button className="btn-close" onClick={handleCloseDialog}>×</button>
                        </div>

                        <div className="modal-body">
                            <div className="form-group">
                                <label>Policy Type *</label>
                                <select
                                    value={formData.policyType}
                                    onChange={(e) => setFormData({ ...formData, policyType: e.target.value })}
                                    className="form-select"
                                >
                                    {POLICY_TYPES.map((type) => (
                                        <option key={type.value} value={type.value}>
                                            {type.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Title *</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="Enter policy title"
                                />
                            </div>

                            <div className="form-group">
                                <label>Short Description</label>
                                <textarea
                                    className="form-textarea"
                                    rows={2}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Brief description of the policy"
                                />
                            </div>

                            <div className="form-divider">Choose one of the following:</div>

                            <div className="form-group">
                                <label>Policy Content (Text)</label>
                                <textarea
                                    className="form-textarea"
                                    rows={6}
                                    value={formData.content}
                                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                    placeholder="Enter policy content here..."
                                />
                            </div>

                            <div className="form-or">OR</div>

                            <div className="form-group">
                                <label>Upload PDF</label>
                                <label className="btn-upload">
                                    <span className="material-symbols-outlined">upload</span>
                                    Upload PDF
                                    <input
                                        type="file"
                                        hidden
                                        accept="application/pdf"
                                        onChange={handleFileSelect}
                                    />
                                </label>
                                {selectedFile && (
                                    <p className="file-selected">✓ Selected: {selectedFile.name}</p>
                                )}
                                {formData.pdfUrl && !selectedFile && (
                                    <button
                                        className="btn-link"
                                        onClick={() => handleViewPDF(formData.pdfUrl)}
                                    >
                                        View Current PDF
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={handleCloseDialog}>
                                Cancel
                            </button>
                            <button
                                className="btn-primary"
                                onClick={handleSubmit}
                                disabled={loading || (!formData.content && !formData.pdfUrl && !selectedFile)}
                            >
                                {loading ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ShopPolicyPage;
