// Renders the lightweight lesson format (## headings, ### subheadings, "- " lists, **bold**).
const bold = (text) => text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((part, i) => {
  if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
  if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
  return part;
});

export default function RichText({ text = '' }) {
  const blocks = [];
  let list = null;
  String(text).split('\n').forEach((raw, i) => {
    const line = raw.trim();
    const listMatch = line.match(/^(-|\d+\.)\s+(.*)/);
    if (listMatch) {
      if (!list) { list = { ordered: listMatch[1] !== '-', items: [] }; blocks.push(list); }
      list.items.push(listMatch[2]);
      return;
    }
    list = null;
    if (!line) return;
    if (line.startsWith('### ')) blocks.push(<h3 key={i}>{line.slice(4)}</h3>);
    else if (line.startsWith('## ')) blocks.push(<h2 key={i}>{line.slice(3)}</h2>);
    else blocks.push(<p key={i}>{bold(line)}</p>);
  });
  return (
    <div className="rich">
      {blocks.map((b, i) => (b.items ? (b.ordered ? <ol key={`l${i}`}>{b.items.map((t, j) => <li key={j}>{bold(t)}</li>)}</ol> : <ul key={`l${i}`}>{b.items.map((t, j) => <li key={j}>{bold(t)}</li>)}</ul>) : b))}
    </div>
  );
}
