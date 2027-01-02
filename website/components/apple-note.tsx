import Link from 'next/link';
import { Features } from '@/components/apple-table';

export const Apple = () => (
  <>
    <Features />
    <p className="mt-5 max-w-[72ch] text-sm text-muted-foreground">Our Apple test was typed on a Mac (macOS 26.6.2, January 2027). We have not measured handwriting on an iPad yet, so we make no claim about who reads handwriting better. <Link className="text-foreground underline underline-offset-4" href="/benchmarks#apple">Details</Link></p>
  </>
);
