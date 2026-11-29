import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '../../components/common/PageHeader';
import type { ApiError } from '../../types/api.types';
import { SocioForm } from './SocioForm';
import { toPayload, type SocioFormValues } from './socioForm.schema';
import { nombreCompleto, sociosApi } from './socios.api';

export const SocioFormPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const onSubmit = async (values: SocioFormValues) => {
    try {
      const { msg, data } = await sociosApi.create(toPayload(values, undefined));
      await queryClient.invalidateQueries({ queryKey: ['socios'] });
      toast.success(`${msg}: ${nombreCompleto(data)}. Cobrale la primera cuota para habilitar el ingreso.`);
      navigate(`/socios/${data.id}`);
    } catch (error) {
      toast.error((error as ApiError).msg);
    }
  };

  return (
    <>
      <PageHeader
        title="Nuevo socio"
        description="El socio queda sin cuota vigente hasta que se registre su primer pago."
        backTo={{ to: '/socios', label: 'Volver a socios' }}
      />
      <section className="card">
        <SocioForm submitLabel="Dar de alta" onSubmit={onSubmit} />
      </section>
    </>
  );
};
