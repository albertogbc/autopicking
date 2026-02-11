export interface LoteSeleccionado {
    id: number;
    cantidad: number;
}


export interface BinSeleccionado {
    id: number;    
    cantidad: number; 
}

export interface LoteSeleccionado1 {
    id: number;                  
    cantidad: number;            
    binnumbers: BinSeleccionado[];
}
