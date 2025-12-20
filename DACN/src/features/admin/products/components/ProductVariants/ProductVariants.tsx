import React, { useState, useEffect } from "react";
import "./ProductVariants.scss";

// Types
export interface OptionValue {
  id: string;
  value: string;
}

export interface OptionGroup {
  id: string;
  name: string; // e.g., "Color", "Size"
  values: OptionValue[]; // e.g., ["Red", "Blue"]
}

export interface ProductVariant {
  id: string;
  sku: string;
  tier1?: string; // First option value (e.g., "Red")
  tier2?: string; // Second option value (e.g., "S")
  price: number;
  stock: number;
  imageUrl?: string;
}

interface ProductVariantsProps {
  value?: ProductVariant[];
  basePrice?: number; // Default price from parent form
  onChange?: (variants: ProductVariant[]) => void;
}

/**
 * ProductVariants Component (Shopee-style Variant Generator)
 * Step 1: Add Option Groups (Color, Size, etc.)
 * Step 2: Add Values to each group
 * Step 3: Auto-generate Cartesian Product (Red-S, Red-M, Blue-S, Blue-M)
 * Step 4: Edit Price, Stock, SKU for each variant
 */
const ProductVariants: React.FC<ProductVariantsProps> = ({
  value = [],
  basePrice = 0,
  onChange,
}) => {
  const [optionGroups, setOptionGroups] = useState<OptionGroup[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>(value);
  const [showVariantTable, setShowVariantTable] = useState(false);

  // State for bulk edit inputs
  const [bulkPrice, setBulkPrice] = useState<string>("");
  const [bulkStock, setBulkStock] = useState<string>("");

  // 🔥 FIX: Sync variants state when value prop changes (for edit mode)
  useEffect(() => {
    console.log("🎯 ProductVariants received value prop:", value);

    if (value && value.length > 0) {
      console.log("✅ Setting variants from prop:", value);
      setVariants(value);
      setShowVariantTable(true);
    } else {
      console.log("⚠️ value prop is empty, clearing variants");
      setVariants([]);
      setShowVariantTable(false);
    }
  }, [value]);

  // Generate variants when option groups change
  useEffect(() => {
    if (optionGroups.length === 0) {
      setVariants([]);
      setShowVariantTable(false);
      return;
    }

    const generated = generateVariants();
    setVariants(generated);
    setShowVariantTable(true);

    if (onChange) {
      onChange(generated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionGroups]);

  // Cartesian Product Generator
  const generateVariants = (): ProductVariant[] => {
    const group1 = optionGroups[0];
    const group2 = optionGroups[1];

    if (!group1 || group1.values.length === 0) return [];

    let combinations: ProductVariant[] = [];

    if (!group2 || group2.values.length === 0) {
      // Only 1 group (e.g., only Color)
      combinations = group1.values.map((val1, index) => ({
        id: `variant-${Date.now()}-${index}`,
        sku: `SKU-${val1.value.toUpperCase().replace(/\s+/g, "-")}`,
        tier1: val1.value,
        price: basePrice,
        stock: 0,
      }));
    } else {
      // 2 groups (e.g., Color × Size)
      group1.values.forEach((val1) => {
        group2.values.forEach((val2) => {
          combinations.push({
            id: `variant-${Date.now()}-${val1.id}-${val2.id}`,
            sku: `SKU-${val1.value}-${val2.value}`
              .toUpperCase()
              .replace(/\s+/g, "-"),
            tier1: val1.value,
            tier2: val2.value,
            price: basePrice,
            stock: 0,
          });
        });
      });
    }

    // Preserve existing data if variant already exists
    const existingMap = new Map(
      variants.map((v) => [`${v.tier1}-${v.tier2}`, v])
    );

    return combinations.map((combo) => {
      const key = `${combo.tier1}-${combo.tier2}`;
      const existing = existingMap.get(key);

      if (existing) {
        return {
          ...combo,
          price: existing.price,
          stock: existing.stock,
          sku: existing.sku,
        };
      }
      return combo;
    });
  };

  // Add new option group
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

  // Update group name
  const handleGroupNameChange = (groupId: string, name: string) => {
    setOptionGroups((prev) =>
      prev.map((group) => (group.id === groupId ? { ...group, name } : group))
    );
  };

  // Add value to group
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
          : group
      )
    );
  };

  // Update value in group
  const handleValueChange = (
    groupId: string,
    valueId: string,
    newValue: string
  ) => {
    setOptionGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: group.values.map((val) =>
                val.id === valueId ? { ...val, value: newValue } : val
              ),
            }
          : group
      )
    );
  };

  // Remove value from group
  const handleRemoveValue = (groupId: string, valueId: string) => {
    setOptionGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: group.values.filter((val) => val.id !== valueId),
            }
          : group
      )
    );
  };

  // Remove entire group
  const handleRemoveGroup = (groupId: string) => {
    setOptionGroups((prev) => prev.filter((group) => group.id !== groupId));
  };

  // Update variant field
  const handleVariantChange = (
    variantId: string,
    field: keyof ProductVariant,
    value: string | number
  ) => {
    const updated = variants.map((variant) =>
      variant.id === variantId ? { ...variant, [field]: value } : variant
    );
    setVariants(updated);

    if (onChange) {
      onChange(updated);
    }
  };

  // Bulk update all variants
  const handleBulkUpdate = (field: "price" | "stock", value: number) => {
    const updated = variants.map((variant) => ({ ...variant, [field]: value }));
    setVariants(updated);

    if (onChange) {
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

      {/* Option Groups Configuration */}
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

      {/* Variants Table */}
      {showVariantTable && variants.length > 0 && (
        <div className="variants-table">
          <div className="variants-table__header">
            <h4>Generated Variants ({variants.length})</h4>
          </div>

          {/* ✅ SHOPEE-STYLE BULK EDIT (Inline Form) */}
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
                <label htmlFor="bulk-stock">� Bulk Stock</label>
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
                  const price = parseFloat(bulkPrice);
                  const stock = parseInt(bulkStock);

                  if (bulkPrice && !isNaN(price)) {
                    handleBulkUpdate("price", price);
                  }
                  if (bulkStock && !isNaN(stock)) {
                    handleBulkUpdate("stock", stock);
                  }

                  // Clear inputs after apply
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
                        aria-label={`SKU for ${variant.tier1}${
                          variant.tier2 ? ` - ${variant.tier2}` : ""
                        }`}
                        title="SKU"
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
                            parseFloat(e.target.value) || 0
                          )
                        }
                        aria-label={`Price for ${variant.tier1}${
                          variant.tier2 ? ` - ${variant.tier2}` : ""
                        }`}
                        title="Price"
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
                            parseInt(e.target.value) || 0
                          )
                        }
                        aria-label={`Stock for ${variant.tier1}${
                          variant.tier2 ? ` - ${variant.tier2}` : ""
                        }`}
                        title="Stock"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview JSON */}
      {variants.length > 0 && process.env.NODE_ENV === "development" && (
        <details className="product-variants__preview">
          <summary>📋 Preview JSON Output</summary>
          <pre>{JSON.stringify(variants, null, 2)}</pre>
        </details>
      )}
    </div>
  );
};

export default ProductVariants;
