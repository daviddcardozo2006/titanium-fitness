import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { pagosApi } from './pagos.api';

interface SocioSelectorProps {
  value: string;
  onChange: (socioId: string) => void;
  id?: string;
}

const DEBOUNCE_MS = 300;

/**
 * Busca socios por nombre o DNI en GET /socios. Mientras ese módulo no devuelva resultados,
 * se puede escribir el N.º de socio directamente: el backend valida que exista.
 */
export const SocioSelector = ({ value, onChange, id }: SocioSelectorProps) => {
  const [text, setText] = useState(value);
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
  const opciones = socios.data?.data ?? [];

  const handleChange = (raw: string) => {
    setText(raw);
    const elegido = opciones.find((s) => etiqueta(s) === raw);
    onChange(elegido ? elegido.id : raw.trim());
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
