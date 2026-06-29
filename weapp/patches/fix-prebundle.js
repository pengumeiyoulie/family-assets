const fs = require('fs')
const path = require('path')

const file = path.join(__dirname, '..', 'node_modules', '@tarojs', 'webpack5-prebundle', 'dist', 'utils', 'webpack.js')
let content = fs.readFileSync(file, 'utf-8')
content = content.replace(
  `const { ConcatSource } = webpack_1.sources;`,
  `const { ConcatSource } = require('webpack').sources || {};`
)
fs.writeFileSync(file, content)
console.log('Patched:', file)
