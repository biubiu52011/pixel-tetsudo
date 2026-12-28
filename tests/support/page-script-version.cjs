'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');

// 独立复核 Pages 使用的 Git blob 指纹，兼容 Windows 的文本换行。
module.exports = function pageScriptVersion(file) {
  const bytes = Buffer.from(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
  return crypto.createHash('sha1').update('blob ' + bytes.length + '\0')
    .update(bytes).digest('hex').slice(0, 12);
};
