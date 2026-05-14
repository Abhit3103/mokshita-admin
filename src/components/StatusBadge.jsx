// Reusable status badge that maps order status → CSS class
const STATUS_MAP = {
  received:  { cls: 'badge-received',  label: 'Received' },
  shipped:   { cls: 'badge-shipped',   label: 'Shipped' },
  delivered: { cls: 'badge-delivered', label: 'Delivered' },
  cancelled: { cls: 'badge-cancelled', label: 'Cancelled' },
};

export default function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || { cls: 'badge-received', label: status };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}
