import Image from 'next/image';

/** One of our own 3D pictures, lit for day and for night. */
export const Art = ({ name, cut, w, h, className = '', sizes, first }: { name: string; cut?: boolean; w: number; h: number; className?: string; sizes: string; first?: boolean }) => <>{['light', 'dark'].map(t => <Image key={t} src={`/art/${name}-${t}${cut ? '-cut' : ''}.webp`} width={w} height={h} sizes={sizes} alt="" loading={first ? 'eager' : 'lazy'} className={`pointer-events-none select-none ${t === 'dark' ? 'hidden dark:block' : 'dark:hidden'} ${className}`} />)}</>;
