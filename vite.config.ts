import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    AutoImport({ imports: ['vue', 'pinia'], dts: 'src/auto-imports.d.ts' }),
    Components({ dirs: ['src/views'], dts: 'src/components.d.ts' }),
  ],
  base: './',
})
