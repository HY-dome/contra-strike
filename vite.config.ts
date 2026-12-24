import path from 'path'
import { defineConfig } from '@lark-apaas/coding-preset-vite-react'

export default defineConfig({
  define: {
    // standalone 构建（GitHub Pages）下路由换成 HashRouter，basename 需退回 "/"
    'process.env.MIAODA_STANDALONE': JSON.stringify(
      process.env.MIAODA_BUILD_TARGET === 'standalone' ? '1' : '0',
    ),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(__dirname, 'shared'),
    },
  },
})
