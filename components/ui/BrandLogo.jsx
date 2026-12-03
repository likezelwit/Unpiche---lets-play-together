'use client';
// components/ui/BrandLogo.jsx — Wordmark khas UnpicHe bergaya aplikasi game modern.
export default function BrandLogo({ size = 'md', onClick, className = '' }) {
  const sizes = {
    sm: 'text-xl',
    md: 'text-2xl sm:text-[1.7rem]',
    lg: 'text-4xl sm:text-5xl',
  };
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`font-display inline-flex items-baseline font-extrabold tracking-tight select-none ${sizes[size] || sizes.md} ${onClick ? 'cursor-pointer active:scale-95 transition-transform' : ''} ${className}`}
    >
      <span className="text-[#2563EB]">Unpic</span>
      <span className="text-[#EF4444]">H</span>
      <span className="text-[#F59E0B]">e</span>
    </Tag>
  );
}
