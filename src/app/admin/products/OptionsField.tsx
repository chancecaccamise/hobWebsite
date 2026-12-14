"use client";

import { useState } from "react";
import { limits, type ProductOption } from "@/lib/product-types";
import { PlusIcon, TrashIcon } from "../_components/icons";
import styles from "../admin.module.css";
import shop from "./products.module.css";

const SUGGESTED = ["Size", "Color", "Style"];

export function OptionsField({
  options,
  onChange,
}: {
  options: ProductOption[];
  onChange: (options: ProductOption[]) => void;
}) {
  const update = (index: number, change: Partial<ProductOption>) =>
    onChange(options.map((option, i) => (i === index ? { ...option, ...change } : option)));

  return (
    <div className={shop.options}>
      {options.map((option, i) => (
        <fieldset key={i} className={shop.option}>
          <legend className={shop.srOnly}>Option {i + 1}</legend>
          <div className={shop.optionHead}>
            <label className={styles.adminField}>
              <span>Option name</span>
              <input
                type="text"
                value={option.name}
                maxLength={limits.optionName}
                placeholder="e.g. Size"
                onChange={(e) => update(i, { name: e.target.value })}
              />
            </label>
            <button
              type="button"
              className={`${styles.iconButton} ${styles.danger}`}
              onClick={() => onChange(options.filter((_, j) => j !== i))}
              title="Remove option"
              aria-label={`Remove option ${option.name || i + 1}`}
            >
              <TrashIcon />
            </button>
          </div>
          <Choices option={option} onChange={(values) => update(i, { values })} />
        </fieldset>
      ))}
      {options.length < limits.options && (
        <div>
          <button
            type="button"
            className={styles.outlineButton}
            onClick={() => {
              const name = SUGGESTED.find((s) => !options.some((o) => o.name.toLowerCase() === s.toLowerCase())) ?? "";
              onChange([...options, { name, values: [] }]);
            }}
          >
            <PlusIcon />
            {options.length === 0 ? "Add options like size or color" : "Add another option"}
          </button>
        </div>
      )}
    </div>
  );
}

function Choices({ option, onChange }: { option: ProductOption; onChange: (values: string[]) => void }) {
  const [text, setText] = useState("");

  // Commas add several at once: "S, M, L".
  const add = () => {
    const values = text.split(",").map((v) => v.trim()).filter(Boolean);
    const next = [...new Set([...option.values, ...values])];
    setText("");
    if (next.length !== option.values.length) onChange(next);
  };

  return (
    <div className={styles.adminField}>
      <span>Choices</span>
      <div className={shop.choices}>
        {option.values.map((value) => (
          <span key={value} className={shop.choice}>
            {value}
            <button
              type="button"
              onClick={() => onChange(option.values.filter((v) => v !== value))}
              aria-label={`Remove ${value}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          value={text}
          maxLength={200}
          placeholder={option.values.length === 0 ? "Type one and press Enter, e.g. S, M, L" : "Add another"}
          aria-label={`Add a choice for ${option.name || "this option"}`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !text && option.values.length > 0) {
              onChange(option.values.slice(0, -1));
            }
          }}
          onBlur={add}
        />
      </div>
    </div>
  );
}
