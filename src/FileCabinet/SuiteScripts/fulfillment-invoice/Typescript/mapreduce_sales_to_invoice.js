/**
 * mapreduce_sales_to_invoice.ts
 * @NScriptName  mapreduce_sales_to_invoice
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["require", "exports", "N/log", "N/runtime", "N/https", "../utils/transformar_a_texto", "../Repository/querys", "../utils/validar_lotes"], function (require, exports, log, runtime, https, transformar_a_texto_1, querys_1, validar_lotes_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getInputData = getInputData;
    exports.map = map;
    exports.reduce = reduce;
    exports.summarize = summarize;
    function getInputData() {
        const param = runtime.getCurrentScript().getParameter({ name: 'custscript_sales' });
        let lista = [];
        if (typeof param === "string") {
            lista = JSON.parse(param);
        }
        return lista;
    }
    /*
    export function map(context) {
       
        let exito = true
        let fase = "EPA"
        try {
      
            const elemento = Number(context.value);
    
            if (isNaN(elemento)) {
                log.error("Valor inválido recibido en map", context.value);
                return;
            }
    
            log.debug("Procesando Sales Order", elemento);
    
            const objt = buscarRecord(elemento);
    
    
            const item = objt.articulo;
            const location = objt.location;
            const cantidad = objt.cantidad;
            const ocpi = objt.ocpi;
            const ov = objt.ov
    
            const lotes = buscarLoteSearch(item, location);
    
            if (lotes.length === 0) {
                log.debug("Sin lotes para OCPI", ocpi);
                let excepcion = "No existen lotes válidos"
         
                exito = false
           
           writeResponseEpa(context,exito,ocpi,ov,elemento, fase,objt,excepcion, null)
    
                return;
            }
    
            const loteElegido = escogerLote(lotes, cantidad);
    
            if (loteElegido == null) {
                log.debug("No hay lote suficiente para OCPI", ocpi);
                let excepcion = "No existen lotes suficientes para completar la EPA"
               exito = false
           
               writeResponseEpa(context,exito,ocpi,ov,elemento, fase,objt,excepcion,null)
                return;
            }
    
            log.debug("Lote elegido", loteElegido);
    
            const responseFulfillment = transformarRecordFulfillment(elemento, loteElegido, location);
            const idFulfillment = responseFulfillment.id
            const tranid = responseFulfillment.tranid
            if (idFulfillment !== 0) {
              
                exito = true
                writeResponseEpa(context,true,ocpi,ov,elemento, fase,objt,null,tranid)
                log.debug("OCPI transformada con éxito", ocpi);
                return
            } else {
           
    
               exito = false
          
               writeResponseEpa(context,exito,ocpi,ov,elemento, fase,objt,responseFulfillment.error, tranid)
               log.debug("OCPI NO transformada", ocpi);
               return
                
            }
     
            
           
        } catch (error) {
            log.error("Error en map()", error);
            
            exito = false
    
            writeResponseEpa(context,exito ,null,null,context.value, fase,null,error,null)
        }
    }
    
    
    */
    function map(context) {
        let exito = true;
        let fase = "EPA";
        try {
            const elemento = Number(context.value);
            if (isNaN(elemento)) {
                log.error("Valor inválido recibido en map", context.value);
                return;
            }
            log.debug("Procesando Sales Order", elemento);
            const objt = (0, querys_1.buscarRecordList)(elemento);
            //const item = objt.articulo;
            //const location = objt.location;
            //const cantidad = objt.cantidad;
            const lines = objt.lines;
            log.debug("lineas", lines);
            const ocpi = objt.ocpi;
            const ov = objt.ov;
            const lotes = (0, querys_1.buscarLoteSearchSql)(lines);
            if (lotes.some(e => e.length === 0)) {
                log.debug("Sin lotes para OCPI", ocpi);
                let excepcion = "No existen lotes válidos";
                exito = false;
                writeResponseEpa(context, exito, ocpi, ov, elemento, fase, objt, excepcion, null);
                return;
            }
            /*
             if (lotes.length === 0) {
                 log.debug("Sin lotes para OCPI", ocpi);
                 let excepcion = "No existen lotes válidos"
          
                 exito = false
            
            writeResponseEpa(context,exito,ocpi,ov,elemento, fase,objt,excepcion, null)
     
                 return;
             }
                 */
            const loteElegido = (0, validar_lotes_1.escogerLoteBinList)(lotes, lines);
            if (loteElegido.some(l => l.length === 0)) {
                log.debug("No hay lote suficiente para OCPI", ocpi);
                let excepcion = "No existen lotes suficientes para completar la EPA";
                exito = false;
                writeResponseEpa(context, exito, ocpi, ov, elemento, fase, objt, excepcion, null);
                return;
            }
            /*
            if (loteElegido == null) {
                log.debug("No hay lote suficiente para OCPI", ocpi);
                let excepcion = "No existen lotes suficientes para completar la EPA"
               exito = false
           
               writeResponseEpa(context,exito,ocpi,ov,elemento, fase,objt,excepcion,null)
                return;
            }
            */
            log.debug("Lote elegido", loteElegido);
            const responseFulfillment = (0, validar_lotes_1.transformarRecordFulfillmentBinList)(elemento, loteElegido, lines);
            const idFulfillment = responseFulfillment.id;
            const tranid = responseFulfillment.tranid;
            if (idFulfillment !== 0) {
                exito = true;
                writeResponseEpa(context, true, ocpi, ov, elemento, fase, objt, null, tranid);
                log.debug("OCPI transformada con éxito", ocpi);
                return;
            }
            else {
                exito = false;
                writeResponseEpa(context, exito, ocpi, ov, elemento, fase, objt, responseFulfillment.error, tranid);
                log.debug("OCPI NO transformada", ocpi);
                return;
            }
        }
        catch (error) {
            log.error("Error en map()", error);
            exito = false;
            writeResponseEpa(context, exito, null, null, context.value, fase, null, error, null);
        }
    }
    function reduce(context) {
        let fase = "facturacion";
        if (context.key == "EPA_no_generada") {
            log.debug("Procesando otra key distinta de EPA_generada", context.key);
            const values = context.values;
            values.forEach(valStr => {
                const val = JSON.parse(valStr);
                log.debug("Valor de EPA_no_generada", val);
                const exito = val.exito;
                const ocpi = val.ocpi;
                const ov = val.ov;
                const elemento = val.elemento;
                const fase = val.fase;
                const objt = val.recordCompleto;
                const excepcion = val.excepcion;
                writeResponseEpa(context, exito, ocpi, ov, elemento, fase, objt, excepcion, null);
            });
            return;
        }
        else {
            const values = context.values;
            values.forEach(valStr => {
                const val = JSON.parse(valStr);
                const createdFrom = Number(val.elemento);
                const ocpi = val.ocpi;
                const ov = val.ov;
                const objt = val.recordCompleto;
                const tranid = val.tranid;
                if (isNaN(createdFrom)) {
                    log.error("Elemento inválido", val.elemento);
                    return;
                }
                let tranStatuses = (0, querys_1.averiguarStatus)(createdFrom);
                if (tranStatuses[0].value == 'pendingBilling') {
                    let respuesta = (0, validar_lotes_1.transformToInvoice)(createdFrom); //let respuesta = transformToInvoice(createdFrom) 
                    let excepcion = respuesta.excepcion;
                    let certificada = respuesta;
                    let status = respuesta.status;
                    let facturaId = respuesta.tranid;
                    let tranIdCombinado = tranid + "-" + facturaId;
                    if (certificada && status) {
                        writeResponseFa(context, "FACTURADA", ocpi, ov, createdFrom, fase, objt, excepcion, tranIdCombinado);
                    }
                    else if (!certificada && status) {
                        writeResponseFa(context, "FACTURADA_NO_TIMBRADA", ocpi, ov, createdFrom, fase, objt, excepcion, tranIdCombinado);
                    }
                    else if (!certificada && !status) {
                        writeResponseFa(context, "NO_FACTURADA", ocpi, ov, createdFrom, fase, objt, excepcion, tranIdCombinado);
                    }
                }
            });
        }
    }
    function writeResponseEpa(context, exito, ocpi, ov, elemento, fase, objt, excepcion, tranid) {
        log.debug("estatus", exito);
        context.write({
            key: exito ? "EPA_generada" : "EPA_no_generada",
            value: {
                ocpi: ocpi,
                ov: ov,
                elemento: elemento,
                fase: fase,
                excepcion: excepcion,
                recordCompleto: objt,
                tranid: tranid
            }
        });
    }
    function writeResponseFa(context, estadoFactura, ocpi, ov, elemento, fase, objt, excepcion, tranid) {
        let key;
        switch (estadoFactura) {
            case "FACTURADA":
                key = "con_factura";
                break;
            case "FACTURADA_NO_TIMBRADA":
                key = "con_factura_no_timbrada";
                break;
            case "NO_FACTURADA":
            default:
                key = "sin_factura";
                break;
        }
        context.write({
            key: key,
            value: {
                ocpi: ocpi,
                ov: ov,
                elemento: elemento,
                fase: fase,
                excepcion: excepcion,
                recordCompleto: objt,
                tranid: tranid
            }
        });
    }
    function summarize(summary) {
        const resultados = {
            EPA_generada: [],
            EPA_no_generada: [],
            con_factura: [],
            con_factura_no_timbrada: [],
            sin_factura: []
        };
        summary.output.iterator().each((key, value) => {
            const obj = JSON.parse(value);
            resultados[key].push(obj);
            return true;
        });
        log.debug("Resumen final:", resultados);
        let mensaje = (0, transformar_a_texto_1.formatearOrdenesWhatsApp)(resultados);
        log.debug("Respuesta", mensaje);
        var response = https.requestRestlet({
            scriptId: 'customscript5800',
            deploymentId: 'customdeploy1',
            method: https.Method.POST,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ mensaje: mensaje })
        });
        log.debug("response", response);
    }
});
/*


export function summarize(summary) {
    // Inicializamos objetos para MAP
    const resultadosMap = {
        EPA_generada: [],
        EPA_no_generada: []
    };

    // Iteramos todos los outputs del script
    summary.output.iterator().each((key, value) => {
        // Solo capturamos las keys que corresponden a MAP
        if (key === "EPA_generada" || key === "EPA_no_generada") {
            const obj = JSON.parse(value);
            resultadosMap[key].push(obj);
        }
        return true;
    });

    // Imprimimos solo lo que salió de MAP
    log.debug("Resumen solo de MAP:", resultadosMap);

    // Opcional: si quieres hacer algo con los outputs de reduce,
    // puedes procesarlos en otra variable separada
}
*/
//customscript5695
