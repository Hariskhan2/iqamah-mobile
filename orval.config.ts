import { defineConfig } from 'orval';

export default defineConfig({
  iqamah: {
    input: './openapi/openapi.json',
    output: {
      mode: 'tags-split',
      target: './src/api/generated/iqamah.ts',
      schemas: './src/api/generated/model',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: {
          path: './src/api/mutator.ts',
          name: 'apiFetch',
        },
      },
    },
  },
});
