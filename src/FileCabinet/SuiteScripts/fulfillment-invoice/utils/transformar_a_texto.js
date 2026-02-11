define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatearOrdenesWhatsApp = formatearOrdenesWhatsApp;
    function formatearOrdenesWhatsApp(data) {
        let lines = [];
        if (data.con_factura.length > 0) {
            lines.push("*Órdenes con factura timbrada:*");
            lines.push(data.con_factura
                .map(i => `• ${i.ov} -  ${i.tranid}`)
                .join("\n"));
            lines.push("");
        }
        if (data.EPA_no_generada.length > 0) {
            lines.push("*Órdenes sin EPA :*");
            lines.push(data.EPA_no_generada
                .map(i => `• ${i.ov}`)
                .join("\n"));
            lines.push("");
        }
        if (data.sin_factura.length > 0) {
            lines.push("*Órdenes sin factura:*");
            lines.push(data.sin_factura
                .map(i => `• ${i.ov} -  ${i.tranid}`)
                .join("\n"));
            lines.push("");
        }
        if (data.con_factura_no_timbrada.length > 0) {
            lines.push("*Órdenes con factura no timbrada:*");
            lines.push(data.con_factura_no_timbrada
                .map(i => `• ${i.ov} - TRANID ${i.tranid}`)
                .join("\n"));
            lines.push("");
        }
        return lines.join("\n");
    }
});
