export default {
  root: '../mobile',

  build: {
    outDir: 'build/web'
  },

  preview: {
    host: '0.0.0.0',
    port: 8090,
    strictPort: true,

    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
};