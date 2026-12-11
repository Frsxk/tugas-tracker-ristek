interface IconProps {
  name: string;
  filled?: boolean;
  className?: string;
  size?: number;
}

/** Material Symbols Rounded. Decorative: pair it with visible text or an aria-label. */
export function Icon({ name, filled, className = '', size }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={`icon ${filled ? 'icon-filled' : ''} ${className}`}
      style={size ? { fontSize: size } : undefined}
    >
      {name}
    </span>
  );
}
