import { Link } from "react-router-dom";

export default function FeatureCard({ title, description, to, actionLabel }) {
  return (
    <article className="card feature-card">
      <p className="card-label">Quick Access</p>
      <h3>{title}</h3>
      <p>{description}</p>
      <Link className="button button-primary" to={to}>
        {actionLabel}
      </Link>
    </article>
  );
}
