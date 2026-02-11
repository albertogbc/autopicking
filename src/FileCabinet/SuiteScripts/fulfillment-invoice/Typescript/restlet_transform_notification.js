/**
 * restlet_sales_to_invoice.ts
 * @NScriptName  sales_to_invoice
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["require", "exports", "N/log", "N/https"], function (require, exports, log, https) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.post = post;
    function post(request) {
        try {
            let data = request || {};
            var mensaje = data.mensaje;
            var destinatario = "120363423382626769@g.us";
            //     120363419373493806@g.us
            log.debug("Datos recibidos", data);
            var body = JSON.stringify({
                "to": destinatario,
                "body": mensaje
            });
            var response = https.post({
                url: 'https://gate.whapi.cloud/messages/text',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer 62XGZWD5RvNwe5uaMwjX0eVNllIPG1CC'
                },
                body: body
            });
            log.debug("body", body);
            log.debug("Respuesta servidor externo", response);
            return {
                success: true,
                message: "Notificación enviada",
                status: response.code
            };
        }
        catch (e) {
            log.error("Error en Restlet", e);
            return {
                success: false,
                message: e.message
            };
        }
    }
});
