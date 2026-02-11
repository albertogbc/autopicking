export interface LoteObj {
    location: number;
    expirationdate: string;
    item: number;
    id: number;
    totalquantityonhand: number;
    //binnumber: { value: string; text: string, quantityonhand: number, }[]
  
}

export interface LoteObj1 {
    location: number;
    expirationdate: string;
    item: number;
    id: number;
    totalquantityonhand: number;
    binnumber: { value: string, quantityonhand: number }[]
  
}


/*
export interface LoteObj {
    location: number;
    expirationdate: string;
    item: number;
    id: number;
    totalquantityonhand: number;

  
}
*/