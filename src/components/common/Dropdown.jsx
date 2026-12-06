import { useEffect, useRef, useState } from 'react';

export default function Dropdown({
  trigger,
  items = [],
  align = 'right',
  header = null,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div className="relative inline-block" ref={containerRef}>
      <div onClick={() => setOpen((prev) => !prev)}>{trigger}</div>
      {open && (
        <div
          className={`absolute z-40 mt-2 w-56 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
          role="menu"
        >
          {header && (
            <div className="border-b border-slate-100 px-3.5 py-2">
              {header}
            </div>
          )}
          {items.map((item, idx) => {
            if (item.divider) {
              return (
                <div
                  key={`div_${idx}`}
                  className="my-1 border-t border-slate-100"
                />
              );
            }
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm transition-colors ${
                  item.danger
                    ? 'text-red-600 hover:bg-red-50'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {Icon && <Icon className="h-4 w-4 shrink-0" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
