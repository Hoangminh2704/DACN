import React, { useState, useEffect } from "react";
import "./ProductAttributes.scss";

export interface AttributeRow {
  id: string;
  name: string;
  value: string;
}

interface ProductAttributesProps {
  value?: Record<string, string | number | boolean>;
  onChange?: (attributes: Record<string, string | number | boolean>) => void;
}

/**
 * ProductAttributes Component
 * Allows dynamic addition of product specifications (Screen, RAM, Material, etc.)
 * Converts array of key-value pairs to JSON object for backend
 */
const ProductAttributes: React.FC<ProductAttributesProps> = ({
  value = {},
  onChange,
}) => {
  // Convert initial value (object) to array of rows
  const initialRows: AttributeRow[] = Object.entries(value).map(
    ([key, val], index) => ({
      id: `attr-${Date.now()}-${index}`,
      name: key,
      value: String(val),
    })
  );

  const [attributes, setAttributes] = useState<AttributeRow[]>(
    initialRows.length > 0 ? initialRows : []
  );

  // 🔥 FIX: Sync attributes state when value prop changes (for edit mode)
  useEffect(() => {
    console.log("🎯 ProductAttributes received value prop:", value);

    if (value && Object.keys(value).length > 0) {
      const rows = Object.entries(value).map(([key, val], index) => ({
        id: `attr-${Date.now()}-${index}`,
        name: key,
        value: String(val),
      }));
      console.log("✅ Setting attributes rows:", rows);
      setAttributes(rows);
    } else {
      console.log("⚠️ value prop is empty, clearing attributes");
      setAttributes([]);
    }
  }, [value]);

  // Add new attribute row
  const handleAddAttribute = () => {
    const newAttribute: AttributeRow = {
      id: `attr-${Date.now()}`,
      name: "",
      value: "",
    };
    const updated = [...attributes, newAttribute];
    setAttributes(updated);
    notifyChange(updated);
  };

  // Update attribute name
  const handleNameChange = (id: string, name: string) => {
    const updated = attributes.map((attr) =>
      attr.id === id ? { ...attr, name } : attr
    );
    setAttributes(updated);
    notifyChange(updated);
  };

  // Update attribute value
  const handleValueChange = (id: string, value: string) => {
    const updated = attributes.map((attr) =>
      attr.id === id ? { ...attr, value } : attr
    );
    setAttributes(updated);
    notifyChange(updated);
  };

  // Remove attribute row
  const handleRemove = (id: string) => {
    const updated = attributes.filter((attr) => attr.id !== id);
    setAttributes(updated);
    notifyChange(updated);
  };

  // Convert array to object and notify parent
  const notifyChange = (rows: AttributeRow[]) => {
    if (!onChange) return;

    // Filter out empty rows
    const validRows = rows.filter(
      (row) => row.name.trim() !== "" && row.value.trim() !== ""
    );

    // Convert to object: { "Screen": "6.7 inch", "RAM": "8GB" }
    const attributesObject = validRows.reduce((acc, row) => {
      // Try to parse as number or boolean
      let parsedValue: string | number | boolean = row.value;

      // Check if it's a number
      if (!isNaN(Number(row.value)) && row.value.trim() !== "") {
        parsedValue = Number(row.value);
      }
      // Check if it's a boolean
      else if (row.value.toLowerCase() === "true") {
        parsedValue = true;
      } else if (row.value.toLowerCase() === "false") {
        parsedValue = false;
      }

      acc[row.name] = parsedValue;
      return acc;
    }, {} as Record<string, string | number | boolean>);

    onChange(attributesObject);
  };

  return (
    <div className="product-attributes">
      <div className="product-attributes__header">
        <h3 className="product-attributes__title">🔧 Product Specifications</h3>
        <p className="product-attributes__description">
          Add technical specs like Screen Size, RAM, Material, etc.
        </p>
      </div>

      <div className="product-attributes__list">
        {attributes.length === 0 ? (
          <div className="product-attributes__empty">
            <p>
              No specifications added yet. Click "+ Add Attribute" to start.
            </p>
          </div>
        ) : (
          attributes.map((attr) => (
            <div key={attr.id} className="attribute-row">
              <div className="attribute-row__field">
                <label className="attribute-row__label">Name</label>
                <input
                  type="text"
                  className="attribute-row__input"
                  placeholder="e.g., Screen Size"
                  value={attr.name}
                  onChange={(e) => handleNameChange(attr.id, e.target.value)}
                />
              </div>

              <div className="attribute-row__field attribute-row__field--grow">
                <label className="attribute-row__label">Value</label>
                <input
                  type="text"
                  className="attribute-row__input"
                  placeholder="e.g., 6.7 inch OLED"
                  value={attr.value}
                  onChange={(e) => handleValueChange(attr.id, e.target.value)}
                />
              </div>

              <button
                type="button"
                className="attribute-row__remove"
                onClick={() => handleRemove(attr.id)}
                title="Remove attribute"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M15 5L5 15M5 5L15 15"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        className="product-attributes__add-btn"
        onClick={handleAddAttribute}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 5V15M5 10H15"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        Add Attribute
      </button>

      {/* Preview (Debug Mode) */}
      {attributes.length > 0 && process.env.NODE_ENV === "development" && (
        <details className="product-attributes__preview">
          <summary>📋 Preview JSON Output</summary>
          <pre>
            {JSON.stringify(
              attributes
                .filter((row) => row.name.trim() && row.value.trim())
                .reduce((acc, row) => {
                  acc[row.name] = row.value;
                  return acc;
                }, {} as Record<string, string>),
              null,
              2
            )}
          </pre>
        </details>
      )}
    </div>
  );
};

export default ProductAttributes;
