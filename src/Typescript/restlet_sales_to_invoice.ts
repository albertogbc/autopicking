/**
 * restlet_sales_to_invoice.ts
 * @NScriptName  sales_to_invoice
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */

import log    = require('N/log');
import task = require('N/task')

export function post(request) {

    log.debug("prueba", request.ventas)
    let ventas = request.ventas
    

    const mapReduceTask = task.create({
                taskType: task.TaskType.MAP_REDUCE
            });
    mapReduceTask.scriptId = 'customscript5796';
    mapReduceTask.deploymentId = 'customdeploy1';

    mapReduceTask.params = {
    custscript_sales: ventas
    };


    const taskId = mapReduceTask.submit();
    log.debug("Map/Reduce lanzado con taskId", taskId);
    return({
        "Satus": 200,
        "Mensaje": "Recibido"
    })
}

//customscript5694
//