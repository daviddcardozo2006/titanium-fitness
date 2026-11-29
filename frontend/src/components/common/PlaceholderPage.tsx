import { Construction } from 'lucide-react';
import { PageHeader } from './PageHeader';

/** Pantalla provisoria montada en el router hasta que cada integrante implemente su feature. */
export const PlaceholderPage = ({ title, owner }: { title: string; owner: string }) => (
  <>
    <PageHeader title={title} />
    <div className="card flex flex-col items-center gap-2 py-12 text-center text-slate-500">
      <Construction className="h-8 w-8" />
      <p>Pantalla en desarrollo ({owner}).</p>
    </div>
  </>
);
