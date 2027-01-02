/** Other people's marks in our own thin line, used only to name them. */
const Mark = ({ className, children }: { className?: string; children: React.ReactNode }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
type P = { className?: string };
export const Chrome = (p: P) => <Mark {...p}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" /><path d="M21.170 8H12M3.950 6.060L8.540 14M10.880 21.940L15.460 14" /></Mark>;
