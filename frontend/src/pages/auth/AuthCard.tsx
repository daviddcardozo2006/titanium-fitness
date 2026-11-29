import { Dumbbell } from 'lucide-react';
import type { ReactNode } from 'react';

export const AuthCard = ({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) => (
  <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-10">
    <div className="w-full max-w-md">
      <div className="mb-6 flex items-center justify-center gap-2 text-2xl font-bold text-white">
        <Dumbbell className="h-7 w-7 text-orange-500" /> Titanium Fitness
      </div>
      <div className="card space-y-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  </div>
);
