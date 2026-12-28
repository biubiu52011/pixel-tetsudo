'use strict';
// 保留原专项命令，断言统一由山形线回归维护。
process.chdir(require('node:path').resolve(__dirname, '..'));
require('../tests/yamagata-2611-mixed-vehicle-index.test.cjs');
