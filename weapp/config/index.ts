import { defineConfig } from '@tarojs/cli'

export default defineConfig({
  projectName: 'family-assets',
  date: '2026-06-15',
  designWidth: 750,
  deviceRatio: {
    640: 2.34 / 2,
    750: 1,
    828: 1.81 / 2,
  },
  sourceRoot: 'src',
  outputRoot: 'dist',
  plugins: ['@tarojs/plugin-framework-react'],
  copy: {
    patterns: [
      { from: 'src/assets/', to: 'assets/' },
    ],
  },
  framework: 'react',
  compiler: {
    type: 'vite',
  },
  mini: {
    postcss: {
      pxtransform: {
        enable: true,
        config: {},
      },
    },
  },
})
