/** Other people's marks in our own thin line, used only to name them. */
const Mark = ({ className, children }: { className?: string; children: React.ReactNode }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
type P = { className?: string };
export const Chrome = (p: P) => <Mark {...p}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" /><path d="M21.170 8H12M3.950 6.060L8.540 14M10.880 21.940L15.460 14" /></Mark>;
export const Github = (p: P) => <Mark {...p}><path d="M15 22v-4a4.800 4.800 0 0 0-1-3.500c3 0 6-2 6-5.500.080-1.250-.27-2.480-1-3.500.28-1.150.28-2.350 0-3.500 0 0-1 0-3 1.500-2.640-.5-5.360-.5-8 0C6 2 5 2 5 2c-.3 1.150-.3 2.350 0 3.500A5.400 5.400 0 0 0 4 9c0 3.500 3 5.500 6 5.500-.39.49-.68 1.050-.85 1.650S8.930 17.380 9 18v4" /><path d="M9 18c-4.510 2-5-2-7-2" /></Mark>;
