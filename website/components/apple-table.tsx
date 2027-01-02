import { Check, Minus } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { features, typed } from '@/lib/apple';

const wrap = 'whitespace-normal py-2.5 align-top text-[15px]';
export const Typed = () => (
  <Table>
    <TableHeader><TableRow><TableHead>Question</TableHead><TableHead>Inkulator</TableHead><TableHead>Apple Math Notes</TableHead></TableRow></TableHeader>
    <TableBody>{typed.map(r => <TableRow key={r.q}><TableCell className={wrap}>{r.q}</TableCell><TableCell className={wrap}>{r.ours}</TableCell><TableCell className={wrap + (r.apple ? '' : ' text-muted-foreground')}>{r.apple ?? 'No answer'}</TableCell></TableRow>)}</TableBody>
  </Table>
);
const Cell = ({ children }: { children: string }) => {
  const yes = children.startsWith('Yes'), no = children === 'No' || children.startsWith('No ') || children.startsWith('Not ');
  return <span className={'flex gap-2 ' + (no ? 'text-muted-foreground' : '')}>{yes ? <Check className="mt-1 size-4 shrink-0 text-answer" aria-hidden="true" /> : no ? <Minus className="mt-1 size-4 shrink-0" aria-hidden="true" /> : null}{children}</span>;
};
export const Features = () => (
  <Table>
    <TableHeader><TableRow><TableHead className="w-[36%]"> </TableHead><TableHead>Inkulator</TableHead><TableHead>Apple Math Notes</TableHead></TableRow></TableHeader>
    <TableBody>{features.map(r => <TableRow key={r.what}><TableCell className={wrap}>{r.what}</TableCell><TableCell className={wrap}><Cell>{r.ours}</Cell></TableCell><TableCell className={wrap}><Cell>{r.apple}</Cell></TableCell></TableRow>)}</TableBody>
  </Table>
);
