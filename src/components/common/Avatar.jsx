import { getInitials } from '../../utils/formatters';

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[11px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
  xl: 'h-12 w-12 text-base',
};

export default function Avatar({
  name = '',
  color = '#DBEAFE',
  ink = '#1E40AF',
  size = 'md',
  className = '',
}) {
  return (
    <span
      title={name}
      aria-label={name}
      style={{ backgroundColor: color, color: ink }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none ${
        SIZE_CLASSES[size] || SIZE_CLASSES.md
      } ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
