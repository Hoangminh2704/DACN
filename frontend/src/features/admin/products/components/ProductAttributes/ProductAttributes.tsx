import React, { useState, useEffect, useRef } from "react";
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

const ProductAttributes: React.FC<ProductAttributesProps> = ({
  value = {},
  onChange,
}) => {
  // --- CHỐT CHẶN CHỐNG GHI ĐÈ ---
  const isInternalUpdateRef = useRef(false);

  const initialRows: AttributeRow[] = React.useMemo(() => {
    if (Object.keys(value).length > 0) {
      return Object.entries(value).map(([key, val], index) => ({
        id: `attr-${index}`,
        name: key,
        value: String(val),
      }));
    }
    return [];
  }, [value]);

  const [attributes, setAttributes] = useState<AttributeRow[]>(initialRows);

  useEffect(() => {
    // Nếu là thao tác nội bộ (nhập chữ, thêm dòng) thì KHÔNG ghi đè lại state từ cha
    if (isInternalUpdateRef.current) {
      isInternalUpdateRef.current = false;
      return;
    }
    setAttributes(initialRows);
  }, [initialRows]);

  const notifyChange = (rows: AttributeRow[]) => {
    if (!onChange) return;

    const validRows = rows.filter(
      (row) => row.name.trim() !== "" && row.value.trim() !== "",
    );

    const attributesObject = validRows.reduce(
      (acc, row) => {
        let parsedValue: string | number | boolean = row.value;

        if (!isNaN(Number(row.value)) && row.value.trim() !== "") {
          parsedValue = Number(row.value);
        } else if (row.value.toLowerCase() === "true") {
          parsedValue = true;
        } else if (row.value.toLowerCase() === "false") {
          parsedValue = false;
        }

        acc[row.name] = parsedValue;
        return acc;
      },
      {} as Record<string, string | number | boolean>,
    );

    // Bật cờ thông báo đây là internal update trước khi gọi onChange
    isInternalUpdateRef.current = true;
    onChange(attributesObject);
  };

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

  const handleNameChange = (id: string, name: string) => {
    const updated = attributes.map((attr) =>
      attr.id === id ? { ...attr, name } : attr,
    );
    setAttributes(updated);
    notifyChange(updated);
  };

  const handleValueChange = (id: string, value: string) => {
    const updated = attributes.map((attr) =>
      attr.id === id ? { ...attr, value } : attr,
    );
    setAttributes(updated);
    notifyChange(updated);
  };

  const handleRemove = (id: string) => {
    const updated = attributes.filter((attr) => attr.id !== id);
    setAttributes(updated);
    notifyChange(updated);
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
                .reduce(
                  (acc, row) => {
                    acc[row.name] = row.value;
                    return acc;
                  },
                  {} as Record<string, string>,
                ),
              null,
              2,
            )}
          </pre>
        </details>
      )}
    </div>
  );
};

export default ProductAttributes;
