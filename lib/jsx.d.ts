import type { App } from 'obsidian';
import type { DatacoreLocalApi } from '@blacksmithgu/datacore';

// JSX types for DataCore components (Preact-compatible)
declare global {
  namespace JSX {
    interface IntrinsicElements {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [elemName: string]: any;
    }
  }

  const dc: DatacoreLocalApi;
  const app: App & {
    internalPlugins: {
      plugins: Record<
        string,
        { instance: { openGlobalSearch: (query: string) => void } }
      >;
    };
  };
}

declare module '*.svg' {
  const content: string;
  export default content;
}

export {};
