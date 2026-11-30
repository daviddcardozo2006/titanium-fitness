# DER - Titanium Fitness (Prototipo V1.1)

Modelo de datos del prototipo. Hoy los datos viven en memoria (`backend/src/mocks/`); en la entrega final cada tabla pasa a ser un modelo de Sequelize sobre PostgreSQL.

- `estado` y `dias_para_vencer` del socio no son columnas: se calculan al leer con `calcularEstadoSocio`.
- `socio_nombre`, `socio_dni` y `plan_nombre` en pagos y asistencias son copias históricas, para que el registro no cambie si después se edita el socio o el plan.
- `registrado_por` y `created_by` hoy guardan el nombre del profesor (Fer, Lauti o Ale); en la entrega final son FK a `usuarios`.

```mermaid
erDiagram
    direction LR
    PLANES ||--o{ SOCIOS : "es el plan actual de"
    PLANES ||--o{ PAGOS : "se cobra en"
    SOCIOS ||--o{ PAGOS : "realiza"
    SOCIOS ||--o{ ASISTENCIAS : "registra ingresos"
    SOCIOS |o--o| USUARIOS : "cuenta del portal (rol SOCIO)"
    USUARIOS ||--o{ SOCIOS : "da de alta (created_by)"
    USUARIOS ||--o{ PAGOS : "cobra (registrado_por)"
    USUARIOS ||--o{ ASISTENCIAS : "valida ingreso (registrado_por)"

    USUARIOS {
        string id PK
        string nombre "Fer, Lauti, Ale o el socio"
        string email UK
        string password_hash "nunca se expone (DTO)"
        enum rol "ADMIN | STAFF | SOCIO"
        string socio_id FK "nullable, solo rol SOCIO"
        datetime created_at
    }

    PLANES {
        string id PK
        string nombre "Pase Libre Mensual, 3 por semana, Diario, Trimestral"
        string descripcion
        decimal precio
        int duracion_dias "30 | 30 | 1 | 90"
        boolean activo
        datetime created_at
    }

    SOCIOS {
        string id PK
        string dni UK "7 u 8 digitos"
        string nombre
        string apellido
        string email "nullable"
        string telefono "nullable"
        boolean apto_medico_vigente
        date fecha_vencimiento "ultimo dia con cuota vigente"
        string plan_actual FK "planes.id"
        boolean activo "false = baja logica (INACTIVO)"
        string created_by FK "usuarios (staff)"
        datetime created_at
        datetime updated_at
    }

    PAGOS {
        string id PK
        string numero_comprobante UK "TF-AAAA-NNNN"
        string socio_id FK "socios.id"
        string socio_nombre "copia historica"
        string socio_dni "copia historica"
        string plan_id FK "planes.id"
        string plan_nombre "copia historica"
        decimal monto "mayor a 0"
        enum metodo_pago "EFECTIVO | TRANSFERENCIA | MERCADO_PAGO"
        datetime fecha_pago
        date periodo_desde
        date periodo_hasta "nuevo vencimiento del socio"
        string registrado_por FK "usuarios (staff)"
        enum turno "MANANA | TARDE | NOCHE"
        boolean anulado "anulacion logica"
        string motivo_anulacion "nullable"
        datetime created_at
    }

    ASISTENCIAS {
        string id PK
        string socio_id FK "socios.id"
        string socio_nombre "copia historica"
        string socio_dni "copia historica"
        datetime fecha_hora_ingreso
        enum estado_cuota_al_ingresar "HABILITADO | EN_GRACIA | DENEGADO"
        enum metodo_validacion "DNI | QR"
        string registrado_por FK "usuarios (staff)"
        string observacion "nullable: motivo, Anti-Passback"
        datetime created_at
    }
```

Versión en imagen: [DER-TitaniumFitness.png](DER-TitaniumFitness.png)
