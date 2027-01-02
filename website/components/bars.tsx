/** One number per row, always on a scale from 0 to 100. */
export const Bars = ({ rows, label }: { rows: { name: string; percent: number }[]; label: string }) => (
  <table className="bars w-full border-separate border-spacing-y-2.5 text-[15px]">
    <caption className="sr-only">{label}</caption>
    <thead className="sr-only"><tr><th>Name</th><th>Bar</th><th>Percent right</th></tr></thead>
    <tbody>
      {rows.map(r => (
        <tr key={r.name} title={`${r.name}: ${r.percent.toFixed(1)} of 100 right`} className="group">
          <th scope="row" className="w-[38%] pr-4 text-left font-normal sm:w-[30%]">{r.name}</th>
          <td aria-hidden="true"><span className="block h-3 rounded-r-[4px] bg-muted"><span className="block h-3 rounded-r-[4px] bg-answer transition-opacity group-hover:opacity-80" style={{ width: `${r.percent}%` }} /></span></td>
          <td className="w-16 pl-3 text-right">{r.percent.toFixed(1)}%</td>
        </tr>
      ))}
    </tbody>
  </table>
);
