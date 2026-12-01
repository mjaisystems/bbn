/**
 * Highlights all matched search tokens inside any text string safely.
 */
export default function HighlightedText({ text, tokens = [] }) {
  const source = String(text || '');
  if (!source || !tokens.length) return <>{source}</>;

  const escaped = tokens
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (!escaped.length) return <>{source}</>;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = source.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = tokens.some(
          (t) => part.toLowerCase() === t.toLowerCase()
        );
        return isMatch ? (
          <mark key={idx} className="highlight-match">
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        );
      })}
    </>
  );
}
