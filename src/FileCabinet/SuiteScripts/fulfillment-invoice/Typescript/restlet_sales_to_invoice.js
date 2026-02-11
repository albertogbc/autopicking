/**
 * restlet_sales_to_invoice.ts
 * @NScriptName  sales_to_invoice
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["require", "exports", "N/log", "N/task"], function (require, exports, log, task) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.post = post;
    function post(request) {
        log.debug("prueba", request.ventas);
        let ventas = request.ventas;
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
        return ({
            "Satus": 200,
            "Mensaje": "Recibido"
        });
    }
});
//customscript5694
//
