export default function StatCard({ label, value, detail }) {
  return (
    <article className="card stat-card">
      <p className="card-label">{label}</p>
      <h3>{value}</h3>
      <p className="card-detail">{detail}</p>
    </article>
  );
}
