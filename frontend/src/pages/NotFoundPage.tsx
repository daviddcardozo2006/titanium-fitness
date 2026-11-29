import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
    <p className="text-5xl font-bold text-slate-300">404</p>
    <p className="text-slate-600">La página que buscás no existe.</p>
    <Link to="/" className="btn-primary">
      Volver al inicio
    </Link>
  </div>
);
