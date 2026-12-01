import React, { forwardRef, useRef } from "react";
import { X } from "lucide-react";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
  clearButtonClassName?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onChange,
      onClear,
      className = "",
      clearButtonClassName = "",
      disabled,
      type = "text",
      ...rest
    },
    forwardedRef
  ) => {
    const innerRef = useRef<HTMLInputElement | null>(null);

    const setRefs = (el: HTMLInputElement | null) => {
      innerRef.current = el;
      if (typeof forwardedRef === "function") {
        forwardedRef(el);
      } else if (forwardedRef) {
        (forwardedRef as React.MutableRefObject<HTMLInputElement | null>).current = el;
      }
    };

    const handleClear = (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onClear();
      // Synchronously focus the input inside the click gesture so iOS/Android
      // keeps/places the cursor in the input and brings up the virtual keyboard.
      if (innerRef.current) {
        innerRef.current.focus();
      }
    };

    const normalizedClassName = className.replace(/\bpr-\d+(?:\.\d+)?\b/g, "").trim();

    return (
      <>
        <input
          ref={setRefs}
          type={type}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`${normalizedClassName} pr-9`}
          {...rest}
        />
        {Boolean(value) && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Очистити пошук"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            className={`absolute inset-y-0 right-0 flex items-center justify-center w-9 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors ${clearButtonClassName}`}
          >
            <X size={16} />
          </button>
        )}
      </>
    );
  }
);

SearchInput.displayName = "SearchInput";
