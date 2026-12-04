export default function Bar({ value, tone }) {
  return (
    <div className="h-1.5 rounded-full bg-line overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: Math.round(value * 100) + '%', background: tone || 'var(--accent)' }}
      />
    </div>
  );
}
