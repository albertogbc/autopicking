define(["require", "exports", "N/log", "N/record", "N/https", "N/url"], function (require, exports, log, record, https, url) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.escogerLote = escogerLote;
    exports.escogerLoteList = escogerLoteList;
    exports.escogerLoteBinList = escogerLoteBinList;
    exports.transformarRecordFulfillment = transformarRecordFulfillment;
    exports.transformarRecordFulfillmentList = transformarRecordFulfillmentList;
    exports.transformarRecordFulfillmentBinList = transformarRecordFulfillmentBinList;
    exports.transformToInvoice = transformToInvoice;
    exports.certifyInvoice = certifyInvoice;
    function escogerLote(lista, quantity) {
        const lotesValidos = lista.filter(e => e.expirationdate && e.totalquantityonhand > 0);
        if (lotesValidos.length === 0) {
            log.debug("escogerLote", "No hay lotes válidos");
            return null;
        }
        const lotesOrdenados = lotesValidos.sort((a, b) => parseDate(a.expirationdate).getTime() - parseDate(b.expirationdate).getTime());
        let cantidadRestante = quantity;
        const resultado = [];
        for (const lote of lotesOrdenados) {
            if (cantidadRestante <= 0)
                break;
            const cantidadAUsar = Math.min(lote.totalquantityonhand, cantidadRestante);
            resultado.push({
                id: lote.id,
                cantidad: cantidadAUsar
            });
            cantidadRestante -= cantidadAUsar;
        }
        if (cantidadRestante > 0) {
            log.debug("escogerLote", "No hay stock suficiente entre los lotes disponibles");
            return null;
        }
        log.debug("Lotes elegidos", JSON.stringify(resultado));
        return resultado;
    }
    function escogerLoteList(listaLotes, lines) {
        const lotesSeleccionados = [];
        for (let i = 0; i < listaLotes.length; i++) {
            const lista = listaLotes[i];
            const quantity = lines[i].quantityEsperada;
            const lotesValidos = lista.filter(e => e.expirationdate && e.totalquantityonhand > 0);
            if (lotesValidos.length === 0) {
                log.debug("escogerLote", "No hay lotes válidos");
                return null;
            }
            const lotesOrdenados = lotesValidos.sort((a, b) => parseDate(a.expirationdate).getTime() - parseDate(b.expirationdate).getTime());
            let cantidadRestante = quantity;
            const resultado = [];
            for (const lote of lotesOrdenados) {
                if (cantidadRestante <= 0)
                    break;
                const cantidadAUsar = Math.min(lote.totalquantityonhand, cantidadRestante);
                resultado.push({
                    id: lote.id,
                    cantidad: cantidadAUsar
                });
                cantidadRestante -= cantidadAUsar;
            }
            /*
        
            if (cantidadRestante > 0) {
                
                log.debug("escogerLote", "No hay stock suficiente entre los lotes disponibles");
                return null
            }
            */
            log.debug("Lotes elegidos", JSON.stringify(resultado));
            lotesSeleccionados.push(resultado);
        }
        return lotesSeleccionados;
    }
    function escogerLoteBinList(listaLotes, lines) {
        const lotesSeleccionados = [];
        for (let i = 0; i < listaLotes.length; i++) {
            const lista = listaLotes[i];
            const quantity = lines[i].quantityEsperada;
            const lotesValidos = lista.filter(e => e.expirationdate && e.totalquantityonhand > 0);
            if (lotesValidos.length === 0) {
                log.debug("escogerLote", "No hay lotes válidos");
                return null;
            }
            const lotesOrdenados = lotesValidos.sort((a, b) => parseDate(a.expirationdate).getTime() - parseDate(b.expirationdate).getTime());
            let cantidadRestante = quantity;
            const resultado = [];
            for (const lote of lotesOrdenados) {
                if (cantidadRestante <= 0)
                    break;
                const cantidadLoteAUsar = Math.min(lote.totalquantityonhand, cantidadRestante);
                let restanteLote = cantidadLoteAUsar;
                const binsOrdenados = [...lote.binnumber].sort((a, b) => a.quantityonhand - b.quantityonhand);
                log.debug("binsOrdenados", binsOrdenados);
                const binsSeleccionados = [];
                for (const bin of binsOrdenados) {
                    if (restanteLote <= 0)
                        break;
                    const qtyBin = Math.min(bin.quantityonhand, restanteLote);
                    binsSeleccionados.push({
                        id: Number(bin.value),
                        cantidad: qtyBin
                    });
                    restanteLote -= qtyBin;
                }
                if (restanteLote > 0) {
                    continue;
                }
                resultado.push({
                    id: lote.id,
                    cantidad: cantidadLoteAUsar,
                    binnumbers: binsSeleccionados
                });
                cantidadRestante -= cantidadLoteAUsar;
            }
            /*
            if (cantidadRestante > 0) {
                log.debug("escogerLote", "No hay stock suficiente");
                return null;
            }
            */
            log.debug("Lotes y bins seleccionados", JSON.stringify(resultado));
            lotesSeleccionados.push(resultado);
        }
        return lotesSeleccionados;
    }
    function parseDate(dateString) {
        const [day, month, year] = dateString.split('/').map(Number);
        return new Date(year, month - 1, day);
    }
    function transformarRecordFulfillment(recordId, listaLotes, location) {
        const custStatus = 7;
        const custEtiqueta = seleccionarLugarImpresion(location);
        try {
            var fulfillment = record.transform({
                fromType: record.Type.SALES_ORDER,
                fromId: recordId,
                toType: record.Type.ITEM_FULFILLMENT,
                isDynamic: true
            });
            fulfillment.selectLine({ sublistId: "item", line: 0 });
            fulfillment.setCurrentSublistValue({
                sublistId: "item",
                fieldId: "itemreceive",
                value: true
            });
            let cantidadTotal = listaLotes.reduce((acc, l) => acc + l.cantidad, 0);
            fulfillment.setCurrentSublistValue({
                sublistId: "item",
                fieldId: "quantity",
                value: cantidadTotal
            });
            let inv = fulfillment.getCurrentSublistSubrecord({
                sublistId: "item",
                fieldId: "inventorydetail"
            });
            for (let i = 0; i < listaLotes.length; i++) {
                let cantidadUnica = listaLotes[i].cantidad;
                let loteUnico = listaLotes[i].id;
                inv.selectNewLine({ sublistId: "inventoryassignment" });
                inv.setCurrentSublistValue({ sublistId: "inventoryassignment", fieldId: "issueinventorynumber", value: loteUnico });
                inv.setCurrentSublistValue({ sublistId: "inventoryassignment", fieldId: "quantity", value: cantidadUnica });
                inv.commitLine({ sublistId: "inventoryassignment" });
            }
            fulfillment.commitLine({ sublistId: "item" });
            fulfillment.setValue({ fieldId: 'shipstatus', value: 'C' });
            fulfillment.setValue({ fieldId: 'custbody_estatusentrega', value: custStatus });
            fulfillment.setValue({ fieldId: 'custbody_imprime_etiqueta', value: custEtiqueta });
            let id = fulfillment.save();
            log.debug("id", id);
            let tranid = obtenerTranidEpa(id);
            let informacion = {
                "error": null,
                "id": id,
                "tranid": tranid
            };
            return informacion;
        }
        catch (error) {
            log.error("error", error);
            let informacion = {
                "error": error,
                "id": 0,
                "tranid": null
            };
            return informacion;
        }
    }
    function transformarRecordFulfillmentList(recordId, listaLotes, lines) {
        const custStatus = 7;
        const loc = lines[0].itemIdLocation;
        //const custEtiqueta = seleccionarLugarImpresion(location)
        const custEtiqueta = seleccionarLugarImpresion(loc);
        try {
            var fulfillment = record.transform({
                fromType: record.Type.SALES_ORDER,
                fromId: recordId,
                toType: record.Type.ITEM_FULFILLMENT,
                isDynamic: true
            });
            //////////////
            for (let i = 0; i < listaLotes.length; i++) {
                let lin = listaLotes[i];
                let cantidadTotal = lin.reduce((acc, l) => acc + l.cantidad, 0);
                fulfillment.selectLine({ sublistId: "item", line: i });
                fulfillment.setCurrentSublistValue({
                    sublistId: "item",
                    fieldId: "itemreceive",
                    value: true
                });
                fulfillment.setCurrentSublistValue({
                    sublistId: "item",
                    fieldId: "quantity",
                    value: cantidadTotal
                });
                let inv = fulfillment.getCurrentSublistSubrecord({
                    sublistId: "item",
                    fieldId: "inventorydetail"
                });
                for (let e = 0; e < lin.length; e++) {
                    let cantidadUnica = lin[e].cantidad;
                    let loteUnico = lin[e].id;
                    inv.selectNewLine({ sublistId: "inventoryassignment" });
                    inv.setCurrentSublistValue({ sublistId: "inventoryassignment", fieldId: "issueinventorynumber", value: loteUnico });
                    inv.setCurrentSublistValue({ sublistId: "inventoryassignment", fieldId: "quantity", value: cantidadUnica });
                    //inv.setCurrentSublistValue({ sublistId: "inventoryassignment", fieldId: "binnumber", value: "binnumber" }) 
                    inv.commitLine({ sublistId: "inventoryassignment" });
                }
                fulfillment.commitLine({ sublistId: "item" });
            }
            fulfillment.setValue({ fieldId: 'shipstatus', value: 'C' });
            fulfillment.setValue({ fieldId: 'custbody_estatusentrega', value: custStatus });
            fulfillment.setValue({ fieldId: 'custbody_imprime_etiqueta', value: custEtiqueta });
            let id = fulfillment.save();
            log.debug("id", id);
            let tranid = obtenerTranidEpa(id);
            let informacion = {
                "error": null,
                "id": id,
                "tranid": tranid
            };
            return informacion;
        }
        catch (error) {
            log.error("error", error);
            let informacion = {
                "error": error,
                "id": 0,
                "tranid": null
            };
            return informacion;
        }
    }
    function transformarRecordFulfillmentBinList(recordId, listaLotes, lines) {
        const custStatus = 7;
        const loc = lines[0].itemIdLocation;
        //const custEtiqueta = seleccionarLugarImpresion(location)
        const custEtiqueta = seleccionarLugarImpresion(loc);
        try {
            var fulfillment = record.transform({
                fromType: record.Type.SALES_ORDER,
                fromId: recordId,
                toType: record.Type.ITEM_FULFILLMENT,
                isDynamic: true
            });
            //////////////
            for (let i = 0; i < listaLotes.length; i++) {
                let lin = listaLotes[i];
                let cantidadTotal = lin.reduce((acc, l) => acc + l.cantidad, 0);
                fulfillment.selectLine({ sublistId: "item", line: i });
                fulfillment.setCurrentSublistValue({
                    sublistId: "item",
                    fieldId: "itemreceive",
                    value: true
                });
                fulfillment.setCurrentSublistValue({
                    sublistId: "item",
                    fieldId: "quantity",
                    value: cantidadTotal
                });
                let inv = fulfillment.getCurrentSublistSubrecord({
                    sublistId: "item",
                    fieldId: "inventorydetail"
                });
                for (let e = 0; e < lin.length; e++) {
                    const lote = lin[e];
                    for (const bin of lote.binnumbers) {
                        inv.selectNewLine({ sublistId: "inventoryassignment" });
                        inv.setCurrentSublistValue({
                            sublistId: "inventoryassignment",
                            fieldId: "issueinventorynumber",
                            value: lote.id
                        });
                        inv.setCurrentSublistValue({
                            sublistId: "inventoryassignment",
                            fieldId: "binnumber",
                            value: bin.id
                        });
                        inv.setCurrentSublistValue({
                            sublistId: "inventoryassignment",
                            fieldId: "quantity",
                            value: bin.cantidad
                        });
                        inv.commitLine({ sublistId: "inventoryassignment" });
                    }
                }
                fulfillment.commitLine({ sublistId: "item" });
            }
            fulfillment.setValue({ fieldId: 'shipstatus', value: 'C' });
            fulfillment.setValue({ fieldId: 'custbody_estatusentrega', value: custStatus });
            fulfillment.setValue({ fieldId: 'custbody_imprime_etiqueta', value: custEtiqueta });
            let id = fulfillment.save();
            log.debug("id", id);
            let tranid = obtenerTranidEpa(id);
            let informacion = {
                "error": null,
                "id": id,
                "tranid": tranid
            };
            return informacion;
        }
        catch (error) {
            log.error("error", error);
            let informacion = {
                "error": error,
                "id": 0,
                "tranid": null
            };
            return informacion;
        }
    }
    function transformToInvoice(idOv) {
        try {
            const usageValue = 23;
            const termValue = 4;
            const invoice = record.transform({ fromType: 'salesorder', fromId: idOv, toType: 'invoice', isDynamic: false });
            invoice.setValue({ fieldId: 'custbody_mx_cfdi_usage', value: usageValue });
            invoice.setValue({ fieldId: 'custbody_mx_txn_sat_payment_term', value: termValue });
            const recId = invoice.save({ ignoreMandatoryFields: true });
            log.debug('Invoice creado', recId);
            let certifiedResponse = certifyInvoice(recId);
            let tranidFactura = obtenerTranidFactura(recId);
            if (certifiedResponse) {
                let response = {
                    "status": true,
                    "excepcion": null,
                    "certified": true,
                    "tranid": String(tranidFactura)
                };
                return response;
            }
            else {
                let response = {
                    "status": true,
                    "excepcion": "No se pudo timbrar la factura",
                    "certified": false,
                    "tranid": ""
                };
                return response;
            }
        }
        catch (e) {
            log.error('No se pudo crear el invoice', e);
            let response = {
                "status": false,
                "excepcion": e,
                "certified": false,
                "tranid": ""
            };
            return response;
        }
    }
    function certifyInvoice(invoiceId) {
        const scriptId = 'customscript_mx_plus_service_core_sl';
        const deploymentId = 'customdeploy_mx_plus_serv_core_des_sl';
        const urlScript = url.resolveScript({
            deploymentId,
            scriptId,
            params: {},
            returnExternalUrl: true
        });
        const headers = {
            'Content-Type': 'plain/text'
        };
        const response = https.post({
            url: urlScript,
            body: JSON.stringify({
                actionMode: 'stamp_invoice',
                recordId: invoiceId,
                recordType: record.Type.INVOICE
            }),
            headers
        });
        const parsedRes = JSON.parse(response.body);
        log.debug("Respuesta certificación", parsedRes);
        if (parsedRes.success === true) {
            execute_generatePDF(urlScript, invoiceId, headers);
            return true;
        }
        else {
            return false;
        }
    }
    const execute_generatePDF = (urlScript, id, headers) => {
        try {
            const response = https.post({
                url: urlScript,
                body: JSON.stringify({
                    actionMode: 'generate_pdf',
                    recordId: id,
                    recordType: record.Type.INVOICE
                }),
                headers
            });
            const parsedRes = JSON.parse(response.body);
            log.debug("Respuesta PDF", parsedRes);
        }
        catch (err) {
            console.error({ title: 'Error occurred in execute_generatePDF', details: err });
        }
    };
    function obtenerTranidEpa(id) {
        const loaded = record.load({
            type: record.Type.ITEM_FULFILLMENT,
            id: id
        });
        const tranid = loaded.getValue({ fieldId: 'tranid' });
        return tranid;
    }
    function obtenerTranidFactura(id) {
        const loaded = record.load({
            type: record.Type.INVOICE,
            id: id
        });
        const tranid = loaded.getValue({ fieldId: 'tranid' });
        return tranid;
    }
    function seleccionarLugarImpresion(ubicacion) {
        const idsGreco = [110, 109, 240, 246, 289, 107, 215, 217, 218, 106, 105];
        const idsValle = [287, 282, 271, 276, 228, 284, 286, 253, 216, 214, 248, 245, 114, 116, 244, 283];
        const ubicacionNum = Number(ubicacion);
        if (idsGreco.includes(ubicacionNum))
            return 1;
        if (idsValle.includes(ubicacionNum))
            return 2;
        return 2;
    }
});
///// usar la primera ubicacion 
////  no se hace la epa si no se cumplen todos los campos 
