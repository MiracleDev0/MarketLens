import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-28 text-center">
      <p className="font-mono text-sm text-slate-500">Error 404</p>
      <h1 className="page-title mt-3">Page not found</h1>
      <p className="mt-3 text-slate-500">The page you're looking for doesn't exist or has moved.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-primary">Go home</Link>
        <Link to="/search" className="btn-secondary">Search companies</Link>
      </div>
    </div>
  );
}
