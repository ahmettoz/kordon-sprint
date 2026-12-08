// Tek mod: keşif + körfezi temizleme. Eski oyun modu yalnızca test için (?oyun).
export const MODE = { exp: !/[?&]oyun/.test(location.search) };
export function setMode() {}
