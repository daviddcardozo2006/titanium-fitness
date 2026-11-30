export interface ExportColumn<T> {
  header: string;
  value: (row: T) => string | number | null | undefined;
}

export interface ExportRequest<T> {
  title: string;
  /** Sin extensión: cada estrategia agrega la suya y la fecha. */
  filename: string;
  columns: ExportColumn<T>[];
  rows: T[];
}

/** Strategy: cada formato de reporte implementa la misma interfaz. */
export interface ExportStrategy {
  id: string;
  label: string;
  export<T>(request: ExportRequest<T>): Promise<void>;
}

const today = (): string => new Date().toISOString().slice(0, 10);

const cell = (value: string | number | null | undefined): string | number => value ?? '';

/** jsPDF se carga recién al exportar para no agrandar la carga inicial. */
export const pdfStrategy: ExportStrategy = {
  id: 'pdf',
  label: 'PDF',
  async export({ title, filename, columns, rows }) {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });

    doc.setFontSize(14);
    doc.text(`Titanium Fitness · ${title}`, 14, 16);
    doc.setFontSize(9);
    doc.text(`Generado el ${new Date().toLocaleString('es-AR')} · ${rows.length} registros`, 14, 22);

    autoTable(doc, {
      startY: 27,
      head: [columns.map((column) => column.header)],
      body: rows.map((row) => columns.map((column) => cell(column.value(row)))),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [234, 88, 12] },
    });

    doc.save(`${filename}-${today()}.pdf`);
  },
};

export const xlsxStrategy: ExportStrategy = {
  id: 'xlsx',
  label: 'Excel',
  async export({ title, filename, columns, rows }) {
    const { default: writeXlsxFile } = await import('write-excel-file/browser');

    const header = columns.map((column) => ({ value: column.header, fontWeight: 'bold' as const }));
    const body = rows.map((row) =>
      columns.map((column) => {
        const value = column.value(row);
        return typeof value === 'number' ? { type: Number, value } : { type: String, value: String(value ?? '') };
      }),
    );

    await writeXlsxFile([header, ...body], { sheet: title.slice(0, 31) }).toFile(`${filename}-${today()}.xlsx`);
  },
};

export const EXPORT_STRATEGIES: ExportStrategy[] = [pdfStrategy, xlsxStrategy];
