import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { pagosApi } from './pagos.api';
import type { SocioOption } from './pagos.types';

interface SocioSelectorProps {
  value: string;
  onChange: (socioId: string) => void;
  id?: string;
  /** Socio preseleccionado (por ejemplo, desde /pagos/nuevo?socio_id=19). */
  inicial?: SocioOption;
}

const DEBOUNCE_MS = 300;

/**
 * Busca socios por nombre o DNI en GET /socios. También acepta el N.º de socio escrito a mano
 * (solo dígitos; el backend valida que exista). Cualquier otro texto no selecciona a nadie.
 */
export const SocioSelector = ({ value, onChange, id, inicial }: SocioSelectorProps) => {
  const [text, setText] = useState(inicial ? etiqueta(inicial) : value);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const socios = useQuery({
    queryKey: ['pagos', 'socios', search],
    queryFn: () => pagosApi.buscarSocios(search),
    enabled: search.length >= 2,
    retry: false,
  });
  const opciones = socios.data?.data ?? (inicial ? [inicial] : []);

  const handleChange = (raw: string) => {
    setText(raw);
    const elegido = opciones.find((s) => etiqueta(s) === raw);
    const numero = raw.trim();
    onChange(elegido ? elegido.id : /^\d+$/.test(numero) ? numero : '');
  };

  return (
    <>
      <input
        id={id}
        list="socios-opciones"
        className="input"
        value={text}
        onChange={(event) => handleChange(event.target.value)}
        placeholder="Nombre, DNI o N.º de socio"
        autoComplete="off"
      />
      <datalist id="socios-opciones">
        {opciones.map((socio) => (
          <option key={socio.id} value={etiqueta(socio)} />
        ))}
      </datalist>
      <p className="mt-1 text-xs text-slate-500">
        {value && opciones.length === 0 ? `Se cobrará al socio N.º ${value}` : 'Elegí un socio de la lista o escribí su número.'}
      </p>
    </>
  );
};

const etiqueta = (socio: { id: string; nombre: string; apellido?: string; dni: string }): string =>
  `${[socio.nombre, socio.apellido].filter(Boolean).join(' ')} · DNI ${socio.dni} · N.º ${socio.id}`;
