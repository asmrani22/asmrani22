interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_STYLES = {
  sm: { box: 'w-9 h-9 rounded-xl', gap: 'gap-2', title: 'text-base', sub: 'text-[9px]' },
  md: { box: 'w-11 h-11 rounded-xl', gap: 'gap-2.5', title: 'text-lg', sub: 'text-[10px]' },
  lg: { box: 'w-16 h-16 rounded-2xl', gap: 'gap-3', title: 'text-2xl', sub: 'text-xs' },
} as const;

/**
 * Platform identity lockup: attached logo mark beside the two-line name —
 * "مدير الورشة" (bold Arabic) over "Workshop Manager" (light italic English).
 */
export default function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const styles = SIZE_STYLES[size];
  return (
    <div className={`flex items-center ${styles.gap} ${className}`}>
      <img
        src="/logo-mark.png"
        alt="مدير الورشة — Workshop Manager"
        className={`${styles.box} bg-black object-cover shadow-md shrink-0`}
      />
      <div className="min-w-0 leading-tight">
        <div className={`${styles.title} font-black tracking-tight text-foreground`}>مدير الورشة</div>
        <div
          dir="ltr"
          className={`${styles.sub} block italic font-light tracking-[0.22em] uppercase text-muted-foreground text-left`}
        >
          Workshop Manager
        </div>
      </div>
    </div>
  );
}
