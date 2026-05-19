import React, { useState, useEffect, useRef } from "react";
import "./ProductVariants.scss";

// Types
export interface OptionValue {
  id: string;
  value: string;
}

export interface OptionGroup {
  id: string;
  name: string;
  values: OptionValue[];
}

export interface ProductVariant {
  id: string;
  sku: string;
  tier1?: string;
  tier2?: string;
  tier1Name?: string; // e.g., "Capacity" — dynamic group name from UI
  tier2Name?: string; // e.g., "Color"
  price: number;
  stock: number;
  imageUrl?: string;
}

interface ProductVariantsProps {
  value?: ProductVariant[];
  basePrice?: number;
  onChange?: (variants: ProductVariant[]) => void;
}

const ProductVariants: React.FC<ProductVariantsProps> = ({
  value = [],
  basePrice = 0,
  onChange,
}) => {
  // --- CHỐT CHẶN VÒNG LẶP (ANTI-INFINITE LOOP FLAGS) ---
  const isInternalUpdateRef = useRef(false);
  const isFirstRenderRef = useRef(true);
  const savedVariantsRef = useRef<ProductVariant[]>(value);

  // State chính
  const [optionGroups, setOptionGroups] = useState<OptionGroup[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [showVariantTable, setShowVariantTable] = useState(false);

  // State cho bulk edit
  const [bulkPrice, setBulkPrice] = useState<string>("");
  const [bulkStock, setBulkStock] = useState<string>("");

  // 1. HYDRATE DỮ LIỆU TỪ CHA (CHỈ CHẠY KHI MỞ MODAL EDIT)
  useEffect(() => {
    // Nếu sự thay đổi 'value' là do chính Component này vửa gọi onChange() -> BỎ QUA để chống lặp
    if (isInternalUpdateRef.current) {
      isInternalUpdateRef.current = false;
      return;
    }

    if (!value || value.length === 0) {
      setOptionGroups([]);
      setVariants([]);
      setShowVariantTable(false);
      return;
    }

    savedVariantsRef.current = value;

    // Trích xuất tên nhóm đã lưu từ dữ liệu biến thể
    const savedTier1Name = value[0]?.tier1Name || "";
    const savedTier2Name = value[0]?.tier2Name || "";

    const uniqueTier1 = [
      ...new Set(
        value.map((v) => v.tier1).filter((t): t is string => Boolean(t)),
      ),
    ];
    const uniqueTier2 = [
      ...new Set(
        value.map((v) => v.tier2).filter((t): t is string => Boolean(t)),
      ),
    ];

    setOptionGroups((prevGroups) => {
      const groups: OptionGroup[] = [];
      if (uniqueTier1.length > 0) {
        groups.push({
          id: prevGroups[0]?.id || "group-tier1",
          name: savedTier1Name || prevGroups[0]?.name || "Tùy chọn 1",
          values: uniqueTier1.map((v, i) => ({ id: `v1-${i}`, value: v })),
        });
      }
      if (uniqueTier2.length > 0) {
        groups.push({
          id: prevGroups[1]?.id || "group-tier2",
          name: savedTier2Name || prevGroups[1]?.name || "Tùy chọn 2",
          values: uniqueTier2.map((v, i) => ({ id: `v2-${i}`, value: v })),
        });
      }
      return groups;
    });

    setVariants(value);
    setShowVariantTable(true);
  }, [value]);

  // Hàm sinh cấu hình biến thể (Cartesian Product)
  const generateVariants = (groups: OptionGroup[]): ProductVariant[] => {
    const group1 = groups[0];
    const group2 = groups[1];

    if (!group1 || group1.values.length === 0) return [];

    let combinations: ProductVariant[] = [];

    if (!group2 || group2.values.length === 0) {
      combinations = group1.values.map((val1, index) => ({
        id: `variant-${Date.now()}-${index}`,
        sku: `SKU-${val1.value.toUpperCase().replace(/\s+/g, "-")}`,
        tier1: val1.value,
        tier1Name: group1.name,
        price: basePrice,
        stock: 0,
      }));
    } else {
      group1.values.forEach((val1) => {
        group2.values.forEach((val2) => {
          combinations.push({
            id: `variant-${Date.now()}-${val1.id}-${val2.id}`,
            sku: `SKU-${val1.value}-${val2.value}`
              .toUpperCase()
              .replace(/\s+/g, "-"),
            tier1: val1.value,
            tier2: val2.value,
            tier1Name: group1.name,
            tier2Name: group2.name,
            price: basePrice,
            stock: 0,
          });
        });
      });
    }

    // Giữ nguyên giá và tồn kho của các biến thể đã chỉnh sửa trước đó
    const existingMap = new Map(
      savedVariantsRef.current.map((v) => [
        `${v.tier1 ?? ""}-${v.tier2 ?? ""}`,
        v,
      ]),
    );

    return combinations.map((combo) => {
      const key = `${combo.tier1 ?? ""}-${combo.tier2 ?? ""}`;
      const existing = existingMap.get(key);

      if (existing) {
        return {
          ...combo, // (1) Rải 'combo' ra trước để lấy tier1Name và tier2Name MỚI NHẤT
          id: existing.id,
          price: existing.price, // (2) Chỉ copy đè lại Giá, Tồn kho, SKU từ 'existing' cũ
          stock: existing.stock,
          sku: existing.sku,
          imageUrl: existing.imageUrl,
          // ⚠️ CHÚ Ý: Tuyệt đối không copy existing.tier1Name vào đây!
        };
      }
      return combo;
    });
  };

  // 2. SINH DỮ LIỆU KHI NGƯỜI DÙNG THAO TÁC TRÊN GIAO DIỆN
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      if (value && value.length > 0) return; // Bỏ qua lần render đầu tiên nếu đã có dữ liệu
    }

    if (optionGroups.length === 0) {
      setVariants([]);
      setShowVariantTable(false);
      return;
    }

    const generated = generateVariants(optionGroups);
    setVariants(generated);
    setShowVariantTable(true);
    savedVariantsRef.current = generated;

    if (onChange) {
      isInternalUpdateRef.current = true; // Bật cờ đánh dấu đây là internal update
      onChange(generated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionGroups]);

  // Các hàm xử lý sự kiện
  const handleAddGroup = () => {
    if (optionGroups.length >= 2) {
      alert("Maximum 2 option groups allowed (e.g., Color and Size)");
      return;
    }
    const newGroup: OptionGroup = {
      id: `group-${Date.now()}`,
      name: "",
      values: [],
    };
    setOptionGroups([...optionGroups, newGroup]);
  };

  const handleGroupNameChange = (groupId: string, name: string) => {
    setOptionGroups((prev) =>
      prev.map((group) => (group.id === groupId ? { ...group, name } : group)),
    );
  };

  const handleAddValue = (groupId: string) => {
    setOptionGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: [
                ...group.values,
                { id: `value-${Date.now()}`, value: "" },
              ],
            }
          : group,
      ),
    );
  };

  const handleValueChange = (
    groupId: string,
    valueId: string,
    newValue: string,
  ) => {
    setOptionGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: group.values.map((val) =>
                val.id === valueId ? { ...val, value: newValue } : val,
              ),
            }
          : group,
      ),
    );
  };

  const handleRemoveValue = (groupId: string, valueId: string) => {
    setOptionGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: group.values.filter((val) => val.id !== valueId),
            }
          : group,
      ),
    );
  };

  const handleRemoveGroup = (groupId: string) => {
    setOptionGroups((prev) => prev.filter((group) => group.id !== groupId));
  };

  const handleVariantChange = (
    variantId: string,
    field: keyof ProductVariant,
    val: string | number,
  ) => {
    const updated = variants.map((variant) =>
      variant.id === variantId ? { ...variant, [field]: val } : variant,
    );
    setVariants(updated);
    savedVariantsRef.current = updated;

    if (onChange) {
      isInternalUpdateRef.current = true;
      onChange(updated);
    }
  };

  const handleBulkUpdate = (
    updates: Partial<Pick<ProductVariant, "price" | "stock">>,
  ) => {
    const updated = variants.map((variant) => ({
      ...variant,
      ...updates,
    }));
    setVariants(updated);
    savedVariantsRef.current = updated;

    if (onChange) {
      isInternalUpdateRef.current = true;
      onChange(updated);
    }
  };

  return (
    <div className="product-variants">
      <div className="product-variants__header">
        <h3 className="product-variants__title">🎨 Product Variants</h3>
        <p className="product-variants__description">
          Create variants by combining options (like Shopee). Max 2 groups.
        </p>
      </div>

      <div className="option-groups">
        {optionGroups.map((group, groupIndex) => (
          <div key={group.id} className="option-group">
            <div className="option-group__header">
              <input
                type="text"
                className="option-group__name-input"
                placeholder={`Option ${groupIndex + 1} (e.g., Color, Size)`}
                value={group.name}
                onChange={(e) =>
                  handleGroupNameChange(group.id, e.target.value)
                }
              />
              <button
                type="button"
                className="option-group__remove-btn"
                onClick={() => handleRemoveGroup(group.id)}
                title="Remove group"
              >
                ✕
              </button>
            </div>

            <div className="option-group__values">
              {group.values.map((val) => (
                <div key={val.id} className="option-value">
                  <input
                    type="text"
                    className="option-value__input"
                    placeholder="Value (e.g., Red)"
                    value={val.value}
                    onChange={(e) =>
                      handleValueChange(group.id, val.id, e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="option-value__remove"
                    onClick={() => handleRemoveValue(group.id, val.id)}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="option-group__add-value-btn"
                onClick={() => handleAddValue(group.id)}
              >
                + Add {group.name || "Option"}
              </button>
            </div>
          </div>
        ))}

        {optionGroups.length < 2 && (
          <button
            type="button"
            className="option-groups__add-btn"
            onClick={handleAddGroup}
          >
            + Add Option Group
          </button>
        )}
      </div>

      {showVariantTable && variants.length > 0 && (
        <div className="variants-table">
          <div className="variants-table__header">
            <h4>Generated Variants ({variants.length})</h4>
          </div>

          <div className="bulk-edit-panel">
            <div className="bulk-edit-panel__title">
              <span className="material-icons-outlined">edit_note</span>
              <strong>Bulk Apply</strong>
              <span className="bulk-edit-panel__hint">
                Apply the same price/stock to all variants
              </span>
            </div>
            <div className="bulk-edit-panel__controls">
              <div className="bulk-edit-group">
                <label htmlFor="bulk-price">💰 Bulk Price</label>
                <input
                  type="number"
                  id="bulk-price"
                  className="bulk-edit-input"
                  placeholder="Enter price"
                  value={bulkPrice}
                  onChange={(e) => setBulkPrice(e.target.value)}
                  step="0.01"
                />
              </div>
              <div className="bulk-edit-group">
                <label htmlFor="bulk-stock">📦 Bulk Stock</label>
                <input
                  type="number"
                  id="bulk-stock"
                  className="bulk-edit-input"
                  placeholder="Enter stock"
                  value={bulkStock}
                  onChange={(e) => setBulkStock(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="bulk-edit-apply-btn"
                onClick={() => {
                  const updates: Partial<
                    Pick<ProductVariant, "price" | "stock">
                  > = {};
                  const price = parseFloat(bulkPrice);
                  const stock = parseInt(bulkStock);
                  if (bulkPrice && !isNaN(price)) updates.price = price;
                  if (bulkStock && !isNaN(stock)) updates.stock = stock;

                  if (Object.keys(updates).length > 0) {
                    handleBulkUpdate(updates);
                  }

                  setBulkPrice("");
                  setBulkStock("");
                }}
              >
                ✓ Apply to All
              </button>
            </div>
          </div>

          <div className="variants-table__scroll">
            <table className="variants-table__content">
              <thead>
                <tr>
                  <th>{optionGroups[0]?.name || "Tier 1"}</th>
                  {optionGroups[1] && (
                    <th>{optionGroups[1].name || "Tier 2"}</th>
                  )}
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant) => (
                  <tr key={variant.id}>
                    <td className="variants-table__tier">{variant.tier1}</td>
                    {optionGroups[1] && (
                      <td className="variants-table__tier">{variant.tier2}</td>
                    )}
                    <td>
                      <input
                        type="text"
                        className="variants-table__input"
                        value={variant.sku}
                        onChange={(e) =>
                          handleVariantChange(variant.id, "sku", e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="variants-table__input variants-table__input--number"
                        value={variant.price}
                        onChange={(e) =>
                          handleVariantChange(
                            variant.id,
                            "price",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="variants-table__input variants-table__input--number"
                        value={variant.stock}
                        onChange={(e) =>
                          handleVariantChange(
                            variant.id,
                            "stock",
                            parseInt(e.target.value) || 0,
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductVariants;
