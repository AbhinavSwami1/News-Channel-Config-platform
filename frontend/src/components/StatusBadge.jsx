export default function StatusBadge({ complete, label }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
      complete ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
    }`}>
      {label}
    </span>
  );
}
