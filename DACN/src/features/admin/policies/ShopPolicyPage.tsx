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

interface AIDocument {
    id: string;
    file_name: string;
    file_url: string;
    document_type: string;
    file_size: number;
    status: 'processing' | 'indexed' | 'failed';
    uploaded_at: string;
    indexed_at?: string;
}

const POLICY_TYPES = [
    { value: 'return', label: 'Return Policy' },
    { value: 'warranty', label: 'Warranty' },
    { value: 'shipping', label: 'Shipping' },
    { value: 'payment', label: 'Payment' },
    { value: 'privacy', label: 'Privacy' },
];

const DOCUMENT_TYPES = [
    { value: 'policy', label: 'Policy' },
    { value: 'catalog', label: 'Catalog' },
    { value: 'guide', label: 'Guide' },
    { value: 'manual', label: 'Manual' },
    { value: 'general', label: 'General' },
];

export const ShopPolicyPage: React.FC = () => {
    const { shop } = useAdmin();
    const [policies, setPolicies] = useState<ShopPolicy[]>([]);
    const [aiDocuments, setAiDocuments] = useState<AIDocument[]>([]);
    const [loading, setLoading] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingPolicy, setEditingPolicy] = useState<ShopPolicy | null>(null);
    const [error, setError] = useState('');
    const [uploadingAI, setUploadingAI] = useState(false);
    const [selectedDocType, setSelectedDocType] = useState('policy');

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
            fetchAIDocuments();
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

    const fetchAIDocuments = async () => {
        try {
            console.log('📥 Fetching AI documents for store:', storeId);
            const response = await fetch(`http://localhost:8000/api/stores/${storeId}/documents`);
            const data = await response.json();
            console.log('📄 AI Documents response:', data);

            if (data.success) {
                setAiDocuments(data.documents);
                console.log('✓ Set AI documents:', data.documents.length, 'items');
            } else {
                console.warn('⚠️ Fetch AI documents failed:', data);
            }
        } catch (err) {
            console.error('❌ Failed to fetch AI documents:', err);
        }
    };

    const handleUploadAIDocument = async (file: File, docType: string) => {
        try {
            setUploadingAI(true);
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(
                `http://localhost:8000/api/stores/${storeId}/documents/upload?document_type=${docType}`,
                {
                    method: 'POST',
                    body: formData,
                }
            );

            const data = await response.json();

            if (data.success) {
                setError('');
                alert('✓ Upload successful! AI is learning from the document...');
                await fetchAIDocuments();
            } else {
                throw new Error(data.message || 'Upload failed');
            }
        } catch (err) {
            console.error('Upload AI document failed:', err);
            setError('Failed to upload document for AI');
        } finally {
            setUploadingAI(false);
        }
    };

    const handleDeleteAIDocument = async (docId: string) => {
        if (!window.confirm('Delete this document? AI will no longer have access to it.')) return;

        try {
            const response = await fetch(
                `http://localhost:8000/api/stores/${storeId}/documents/${docId}`,
                { method: 'DELETE' }
            );

            const data = await response.json();
            if (data.success) {
                alert('✓ Document deleted successfully');
                await fetchAIDocuments();
            }
        } catch (err) {
            console.error('Delete AI document failed:', err);
            setError('Failed to delete document');
        }
    };

    const handleViewAIDocument = (fileUrl: string) => {
        window.open(fileUrl, '_blank');
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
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

    const handleUploadPDFToChatbot = async (file: File): Promise<void> => {
        // Upload PDF qua chatbot backend (port 8000) để AI học
        try {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);

            const response = await fetch(
                `http://localhost:8000/api/stores/${storeId}/documents/upload?document_type=policy`,
                {
                    method: 'POST',
                    body: formDataUpload,
                }
            );

            const data = await response.json();
            if (!data.success) {
                throw new Error(data.message || 'Upload to AI failed');
            }

            console.log('✓ PDF uploaded to AI successfully');
        } catch (err) {
            console.error('Upload to chatbot failed:', err);
            throw err;
        }
    };

    const handleSubmit = async () => {
        try {
            setLoading(true);
            setError('');

            // Case 1: User uploaded PDF → Gửi qua chatbot backend
            if (selectedFile) {
                await handleUploadPDFToChatbot(selectedFile);
                alert('✓ PDF uploaded successfully! AI is learning from it...');
                await fetchAIDocuments();
                handleCloseDialog();
                return;
            }

            // Case 2: Manual policy (text) → Lưu vào database
            const payload = {
                ...formData,
                pdfUrl: null,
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

            const savedPolicy = await response.json();

            // Sync manual policy to AI (chatbot backend)
            await syncPolicyToAI(savedPolicy);

            await fetchPolicies();
            handleCloseDialog();
            alert('✓ Policy saved and synced to AI successfully!');
        } catch (err) {
            console.error('Save failed:', err);
            setError('Lưu chính sách thất bại');
        } finally {
            setLoading(false);
        }
    };

    const syncPolicyToAI = async (policy: any) => {
        // Sync manual policy to chatbot backend for AI to learn
        try {
            await fetch('http://localhost:8000/api/sync/policy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    policy_id: policy.id,
                    store_id: storeId,
                    policy_type: policy.policyType,
                    title: policy.title,
                    content: policy.content || '',
                    description: policy.description || '',
                }),
            });
            console.log('✓ Policy synced to AI');
        } catch (err) {
            console.error('Failed to sync policy to AI:', err);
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

            // Delete from AI
            await fetch(`http://localhost:8000/api/sync/policy/${id}?store_id=${storeId}`, {
                method: 'DELETE',
            });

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
                    <h1 className="page-title">
                        <span className="material-symbols-outlined">policy</span>
                        Shop Policies
                    </h1>
                    <p className="page-subtitle">
                        Manage store policies (manual or PDF). AI chatbot learns from all policies automatically.
                    </p>
                </div>
            </div>

            {error && (
                <div className="alert alert-error">
                    {error}
                    <button onClick={() => setError('')}>×</button>
                </div>
            )}

            <div className="toolbar-wrapper">
                <button className="btn-add-new" onClick={() => handleOpenDialog()}>
                    <span className="material-symbols-outlined">add</span>
                    Add New Policy
                </button>
            </div>

            <div className="policy-list">
                {/* Manual Policies from Database */}
                {policies.map((policy) => (
                    <div key={`manual-${policy.id}`} className="policy-card">
                        <div className="policy-content">
                            <div className="policy-badges">
                                <span className="badge badge-manual">
                                    <span className="material-symbols-outlined">edit_note</span>
                                    Manual
                                </span>
                                <span className="badge badge-primary">
                                    {POLICY_TYPES.find(t => t.value === policy.policyType)?.label || policy.policyType}
                                </span>
                                <span className={`badge ${policy.isActive ? 'badge-active' : 'badge-inactive'}`}>
                                    {policy.isActive ? 'Active' : 'Inactive'}
                                </span>
                            </div>

                            <h3>{policy.title}</h3>

                            {policy.description && (
                                <p className="policy-description">{policy.description}</p>
                            )}

                            {policy.content && (
                                <p className="policy-preview">
                                    {policy.content.substring(0, 150)}...
                                </p>
                            )}

                            <p className="policy-meta">
                                Created: {new Date(policy.createdAt).toLocaleDateString()}
                            </p>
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

                {/* PDF Documents from Chatbot Backend */}
                {aiDocuments.map((doc) => (
                    <div key={`pdf-${doc.id}`} className="policy-card">
                        <div className="policy-content">
                            <div className="policy-badges">
                                <span className="badge badge-pdf">
                                    <span className="material-symbols-outlined">description</span>
                                    PDF
                                </span>
                                <span className="badge badge-primary">
                                    {DOCUMENT_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type}
                                </span>
                                <span className={`badge ${doc.status === 'indexed' ? 'badge-active' : 'badge-inactive'}`}>
                                    {doc.status === 'indexed' ? 'Active' : doc.status === 'processing' ? 'Processing' : 'Failed'}
                                </span>
                            </div>

                            <h3>{doc.file_name}</h3>
                            <p className="policy-description">
                                {formatFileSize(doc.file_size)} • Uploaded {new Date(doc.uploaded_at).toLocaleDateString()}
                            </p>
                        </div>

                        <div className="policy-actions">
                            <button
                                className="btn-icon"
                                onClick={() => handleViewAIDocument(doc.file_url)}
                                title="View PDF"
                            >
                                <span className="material-symbols-outlined">visibility</span>
                            </button>
                            <button
                                className="btn-icon btn-danger"
                                onClick={() => handleDeleteAIDocument(doc.id)}
                                title="Delete"
                            >
                                <span className="material-symbols-outlined">delete</span>
                            </button>
                        </div>
                    </div>
                ))}

                {policies.length === 0 && aiDocuments.length === 0 && !loading && (
                    <div className="policy-empty">
                        <span className="material-symbols-outlined">description</span>
                        <p>No policies yet. Add manual policy or upload PDF to get started.</p>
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
