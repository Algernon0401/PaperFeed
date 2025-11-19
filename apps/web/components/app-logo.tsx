import Link from 'next/link';
import { cn } from '@kit/ui/utils';
import LogoH15BAlmond from './Almond-logo';

type LogoImageProps = {
  className?: string;
};

function LogoImage({ className }: LogoImageProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 text-slate-900 dark:text-white',
        className,
      )}
    >
      <LogoH15BAlmond />
    </div>
  );
}

export function AppLogo({
  href,
  label,
  className,
}: {
  href?: string | null;
  className?: string;
  label?: string;
}) {
  if (href === null) {
    return <LogoImage className={className} />;
  }

  return (
    <Link aria-label={label ?? 'Home Page'} href={href ?? '/'} prefetch={true}>
      <LogoImage className={className} />
    </Link>
  );
}
