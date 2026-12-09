"use client";

import { useState, KeyboardEvent } from "react";

interface Props {
  id?: string;
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  max?: number;
  placeholder?: string;
}

export default function TagInput({
  id,
  tags,
  onChange,
  suggestions = [],
  max = 15,
  placeholder = "Type and press Enter or comma",
}: Props) {
  const [input, setInput] = useState("");

  function addTag(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (tags.length >= max) return;
    if (tags.map((t) => t.toLowerCase()).includes(trimmed.toLowerCase())) return;
    onChange([...tags, trimmed]);
  }

  function removeTag(index: number) {
    onChange(tags.filter((_, i) => i !== index));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(input);
      setInput("");
    } else if (e.key === "Backspace" && input === "" && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  }

  const unused = suggestions.filter(
    (s) => !tags.map((t) => t.toLowerCase()).includes(s.toLowerCase())
  );

  return (
    <div>
      {/* Tag pills + text input */}
      <div className="flex flex-wrap gap-1.5 min-h-[42px] border border-gray-300 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500 bg-white">
        {tags.map((tag, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs font-medium px-2 py-0.5 rounded-full"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(i)}
              className="text-blue-600 hover:text-blue-900 leading-none"
              aria-label={`Remove ${tag}`}
            >
              ×
            </button>
          </span>
        ))}
        {tags.length < max && (
          <input
            id={id}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => { if (input.trim()) { addTag(input); setInput(""); } }}
            placeholder={tags.length === 0 ? placeholder : ""}
            className="flex-1 min-w-[120px] text-sm outline-none bg-transparent"
          />
        )}
      </div>

      {/* Suggestion chips */}
      {unused.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {unused.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addTag(s)}
              className="text-xs border border-gray-300 rounded-full px-2.5 py-0.5 text-gray-600 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 transition-colors"
            >
              + {s}
            </button>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-600 mt-1">{tags.length}/{max} services</p>
    </div>
  );
}
