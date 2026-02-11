type Item = {
  ocpi: string;
  ov: string;
  elemento: number;
  fase: string;
  excepcion?: string;
  recordCompleto: any;
  tranid: number | null;
};

type Ordenes = {
  EPA_generada?: Item[];
  EPA_no_generada: Item[];
  con_factura: Item[];
  con_factura_no_timbrada: Item[];
  sin_factura: Item[];
};

export function formatearOrdenesWhatsApp(data: Ordenes): string {
  let lines: string[] = [];

  if (data.con_factura.length > 0) {
    lines.push("*Órdenes con factura timbrada:*");
    lines.push(
      data.con_factura
        .map(i => `• ${i.ov} -  ${i.tranid}`)
        .join("\n")
    );
    lines.push("");
  }

  if (data.EPA_no_generada.length > 0) {
    lines.push("*Órdenes sin EPA :*");
    lines.push(
      data.EPA_no_generada
        .map(i => `• ${i.ov}`)
        .join("\n")
    );
    lines.push("");
  }

  if (data.sin_factura.length > 0) {
    lines.push("*Órdenes sin factura:*");
    lines.push(
      data.sin_factura
        .map(i => `• ${i.ov} -  ${i.tranid}`)
        .join("\n")
    );
    lines.push("");
  }


  if (data.con_factura_no_timbrada.length > 0) {
    lines.push("*Órdenes con factura no timbrada:*");
    lines.push(
      data.con_factura_no_timbrada
        .map(i => `• ${i.ov} - TRANID ${i.tranid}`)
        .join("\n")
    );
    lines.push("");
  }

  return lines.join("\n");
}