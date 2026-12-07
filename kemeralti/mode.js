// Deneyim modu: 'kesif' (varsayılan, baskısız gezinti) ya da 'oyun' (görevler, kaos, polis).
export const MODE = { exp: localStorage.getItem('km-mode') !== 'oyun' && !/[?&]oyun/.test(location.search) };
export function setMode(exp) { MODE.exp = exp; localStorage.setItem('km-mode', exp ? 'kesif' : 'oyun'); }
