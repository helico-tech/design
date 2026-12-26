declare module 'virtual:designs' {
  export interface DesignSource {
    id: string;
    /** A part is missing while its file does not exist, which only the dev server accepts. */
    tokens?: () => Promise<unknown>;
    styles?: () => Promise<unknown>;
    definition?: () => Promise<Record<string, unknown>>;
  }
  export const designSources: readonly DesignSource[];
}
