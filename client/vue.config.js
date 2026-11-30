const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  configureWebpack: {
    devServer: {
      // Dev only: forward API calls to the Express server on :3000
      proxy: {
        '^/(users|posts|login|logout|profile)': {
          target: 'http://localhost:3000'
        }
      }
    }
  }
})
