/** Ponte com o Android (nativo/Leitor.java). Só existe dentro do app instalado. */
export interface Ponte { vozes(): Promise<{ abrindo?: boolean; erro?: string; lista: { id: string; nome: string; lingua: string; rede: boolean }[] }>; falar(o: { id: number; texto: string; ritmo: number; voz: string }): Promise<void>; parar(): Promise<void>; instalarVoz(): Promise<void>; cheia(o: { v: boolean }): Promise<void>; acesa(o: { v: boolean }): Promise<void> }
const C = (window as unknown as { Capacitor?: { isNativePlatform?(): boolean; Plugins?: { Leitor?: Ponte } } }).Capacitor;
export const android: Ponte | null = (C?.isNativePlatform?.() && C.Plugins?.Leitor) || null;
