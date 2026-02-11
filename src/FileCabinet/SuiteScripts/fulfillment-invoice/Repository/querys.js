define(["require", "exports", "N/query", "N/record", "N/log", "N/search"], function (require, exports, query, record, log, search) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.buscarLote = buscarLote;
    exports.buscarLoteSearchSql = buscarLoteSearchSql;
    exports.buscarLoteSearch = buscarLoteSearch;
    exports.buscarLoteSearchList = buscarLoteSearchList;
    exports.buscarRecord = buscarRecord;
    exports.buscarRecordList = buscarRecordList;
    exports.averiguarStatus = averiguarStatus;
    function buscarLote(idItem, idLocation) {
        let results = query.runSuiteQL({
            query: "SELECT ib.location, in.expirationdate, ib.item, ib.inventorynumber,  ib.totalquantityonhand, ib.binnumber, in.expirationdate from  inventorybalance ib inner join inventorynumber in on ib.inventorynumber = in.id where ib.item = ? and ib.quantityonhand > 0 and ib.location = ?",
            //query: "Select  inl.location, inv.expirationdate, inv.item, inv.id,it.totalquantityonhand  from inventoryNumber inv inner join item it on it.id = inv.item  inner join inventoryNumberLocation inl on inl.inventorynumber = inv.id where it.id  = ? and inl.location = ?",
            params: [idItem, idLocation]
        });
        let resultsObj = results.results;
        let lista = [];
        if (resultsObj.length > 0) {
            lista = resultsObj.map(row => ({
                location: Number(row.values[0]),
                expirationdate: row.values[1],
                item: Number(row.values[2]),
                id: Number(row.values[3]),
                totalquantityonhand: Number(row.values[4]),
                // binnumber: Number(row.values[5])    ///////////////////////////// -> quitar y la coma de arriba
            }));
        }
        return lista;
    }
    function buscarLoteSearchSql(lines) {
        const listaLotesCompleta = [];
        for (const line of lines) {
            const lotesMap = {};
            log.debug("itemid", line.itemId);
            log.debug("location", line.itemIdLocation);
            const results = query.runSuiteQL({
                query: "SELECT ib.location, in.expirationdate, ib.item, ib.inventorynumber,ib.binnumber, ib.quantityonhand FROM inventorybalance ib INNER JOIN inventorynumber in ON ib.inventorynumber = in.id WHERE ib.item = ? AND ib.quantityonhand > 0 AND ib.location = ?",
                params: [line.itemId, line.itemIdLocation]
            });
            const resultsObj = results.results;
            log.debug("resultado query", resultsObj);
            if (resultsObj.length > 0) {
                for (const row of resultsObj) {
                    const lotId = String(row.values[3]);
                    const binId = String(row.values[4]);
                    const binQty = Number(row.values[5]);
                    const expiration = row.values[1];
                    const location = Number(row.values[0]);
                    const item = Number(row.values[2]);
                    if (!lotesMap[lotId]) {
                        lotesMap[lotId] = {
                            id: Number(lotId),
                            item,
                            location,
                            expirationdate: expiration,
                            totalquantityonhand: 0,
                            binnumber: []
                        };
                    }
                    lotesMap[lotId].binnumber.push({
                        value: binId,
                        quantityonhand: binQty
                    });
                    lotesMap[lotId].totalquantityonhand += binQty;
                }
            }
            listaLotesCompleta.push(Object.values(lotesMap));
        }
        log.debug("Lista completa de lotes", listaLotesCompleta);
        return listaLotesCompleta;
    }
    function buscarLoteSearch(idItem, idLocation) {
        const lotes = [];
        const searchLotes = search.create({
            type: "inventorynumber",
            filters: [
                ["item", "anyof", idItem],
                "AND",
                ["location", "anyof", idLocation],
                "AND",
                ["quantityonhand", "greaterthan", 0]
            ],
            columns: [
                "inventorynumber",
                "expirationdate",
                "quantityonhand",
                "quantityavailable",
                "item",
                "location"
            ]
        });
        searchLotes.run().each(result => {
            const lote = {
                id: Number(result.id),
                expirationdate: result.getValue("expirationdate"),
                totalquantityonhand: Number(result.getValue("quantityonhand")),
                item: Number(result.getValue("item")),
                location: Number(result.getValue("location")),
                //   binnumber : "a" as any     ///////////////////////////// -> quitar y la coma de arriba
            };
            lotes.push(lote);
            log.debug("Lote encontrado", lote);
            return true;
        });
        if (lotes.length === 0) {
            log.debug("buscarLoteSearch", "No se encontraron lotes");
            return [];
        }
        return lotes;
    }
    function buscarLoteSearchList(lines) {
        const listaLotesCompleta = [];
        for (let i = 0; i < lines.length; i++) {
            const lotes = [];
            const line = lines[i];
            const searchLotes = search.create({
                type: "inventorynumber",
                filters: [
                    ["item", "anyof", line.itemId],
                    "AND",
                    ["location", "anyof", line.itemIdLocation],
                    "AND",
                    ["quantityonhand", "greaterthan", 0]
                ],
                columns: [
                    "inventorynumber",
                    "expirationdate",
                    "quantityonhand",
                    "quantityavailable",
                    "item",
                    "location"
                ]
            });
            searchLotes.run().each(result => {
                const lote = {
                    id: Number(result.id),
                    expirationdate: result.getValue("expirationdate"),
                    totalquantityonhand: Number(result.getValue("quantityonhand")),
                    item: Number(result.getValue("item")),
                    location: Number(result.getValue("location")),
                    // binnumber : "a" as any      ///////////////////////////// -> quitar y la coma de arriba
                };
                lotes.push(lote);
                return true;
            });
            listaLotesCompleta.push(lotes);
            log.debug("Lista de lotes", listaLotesCompleta);
            //if (lotes.length === 0) {
            //  log.debug("buscarLoteSearch", "No se encontraron lotes");
            // return [];
            //}
        }
        return listaLotesCompleta;
    }
    /*
    export function buscarLoteSearchListPrueba(lines: LineInput[] ): LoteObj[][] {
        const listaLotesCompleta: LoteObj[][]= []
        for (let i = 0; i < lines.length; i++) {
            const lotes: LoteObj[] = [];
        const line = lines[i]
        const expiration = search.createColumn({
            name: 'expirationdate',
            join: 'inventorynumber',
            label: 'expirationdate'
        })
        const  inventoryN = search.createColumn({
            name: 'inventorynumber',
            join: 'inventorynumber',
            label: 'inventorynumber'
        })
        const quantityonhand = search.createColumn({
            name: 'quantityonhand',
            join: 'inventorynumber',
            label: 'quantityonhand'
        })
    
        const available  = search.createColumn({
            name: 'quantityavailable',
            join: 'inventorynumber',
            label : 'quantityavailable'
        })
    
        const itemC = search.createColumn({
            name: 'item',
            join: 'inventorynumber',
            label: 'item'
        })
        const loca = search.createColumn({
            name: 'location',
            join: 'inventorynumber',
            label : 'location'
        })
    
    
        const idLot = search.createColumn({
            name: 'internalid',
            join: 'inventorynumber',
            label: 'idLot'
        })
        const searchLotes = search.create({
            type: record.Type.INVENTORY_DETAIL,
            filters: [
                ["item", "anyof", line.itemId],
                "AND",
                ["location", "anyof", line.itemIdLocation],
                "AND",
                ["quantity", "greaterthan", 0]
            ],
            columns: [
                "binnumber",
                "quantity",
                'externalid',
                expiration  ,
                 inventoryN,
                quantityonhand,
                available ,
                itemC,
                loca,
                idLot
    
            ]
           
        });
    
        searchLotes.run().each(result => {
            log.debug(result.getText('binnumber') as string ,result.getValue('quantity'))
           const lote: LoteObj = {
    
        id: Number(result.getValue(idLot)),
    
        expirationdate: result.getValue(expiration) as string,
    
        totalquantityonhand: Number(result.getValue(quantityonhand)),
    
        item: Number(result.getValue(itemC)),
    
        location: Number(result.getValue(loca)),
    
        binnumber: result.getValue('lotquantityavailable') as any
    };
    
            lotes.push(lote);
    
           
            return true;
        });
    
    
            listaLotesCompleta.push(lotes)
             log.debug("Lista de lotes", listaLotesCompleta);
    
    
        //if (lotes.length === 0) {
          //  log.debug("buscarLoteSearch", "No se encontraron lotes");
           // return [];
        //}
    
            
        }
        
        return listaLotesCompleta;
    }
    */
    function buscarRecord(idItem) {
        const salesOrder = record.load({
            type: record.Type.SALES_ORDER,
            id: idItem
        });
        const entityId = salesOrder.getValue('entity');
        const otherrefnum = salesOrder.getValue('otherrefnum');
        const salesOrderNumber = salesOrder.getValue('tranid');
        const firstItemId = salesOrder.getSublistValue({
            sublistId: 'item',
            fieldId: 'item',
            line: 0
        });
        const firstItemIdLocation = salesOrder.getSublistValue({
            sublistId: 'item',
            fieldId: 'location',
            line: 0
        });
        const quantityEsperada = salesOrder.getSublistValue({
            sublistId: 'item',
            fieldId: 'quantity',
            line: 0
        });
        let recordObj = {
            "articulo": firstItemId,
            "location": firstItemIdLocation,
            "cliente": entityId,
            "cantidad": quantityEsperada,
            "ocpi": otherrefnum,
            "ov": salesOrderNumber
        };
        log.debug("sales", recordObj);
        return recordObj;
    }
    function buscarRecordList(idItem) {
        let listaLineas = [];
        const salesOrder = record.load({
            type: record.Type.SALES_ORDER,
            id: idItem
        });
        const entityId = salesOrder.getValue('entity');
        const otherrefnum = salesOrder.getValue('otherrefnum');
        const salesOrderNumber = salesOrder.getValue('tranid');
        const lineas = salesOrder.getLineCount({
            sublistId: 'item'
        });
        for (let i = 0; i < lineas; i++) {
            const itemId = salesOrder.getSublistValue({
                sublistId: 'item',
                fieldId: 'item',
                line: i
            });
            const itemIdLocation = salesOrder.getSublistValue({
                sublistId: 'item',
                fieldId: 'location',
                line: i
            });
            const quantityEsperada = salesOrder.getSublistValue({
                sublistId: 'item',
                fieldId: 'quantity',
                line: i
            });
            let linea = {
                "itemId": itemId,
                "itemIdLocation": itemIdLocation,
                "quantityEsperada": quantityEsperada
            };
            listaLineas.push(linea);
        }
        let recordObj = {
            "lines": listaLineas,
            // "articulo": firstItemId,
            //"location": firstItemIdLocation,
            "cliente": entityId,
            //"cantidad": quantityEsperada,
            "ocpi": otherrefnum,
            "ov": salesOrderNumber
        };
        log.debug("sales", recordObj);
        return recordObj;
    }
    function averiguarStatus(idOv) {
        const parentValues = search.lookupFields({ type: 'transaction', id: idOv, columns: ['status'] });
        const tranStatuses = parentValues.status || [];
        return tranStatuses;
    }
});
