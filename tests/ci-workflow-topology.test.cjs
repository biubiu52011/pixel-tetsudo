'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=n=>fs.readFileSync('.github/workflows/'+n+'.yml','utf8');
const ci=read('ci'),cd=read('cd-pages'),snapshot=read('runinfo-snapshot');
test('CI 独立验证和 PR 不拥有部署能力',()=>{
 assert.match(ci,/workflow_call:/);assert.match(ci,/pull_request:/);
 assert.doesNotMatch(ci,/(?:pages|id-token|contents): write|actions\/deploy-pages/);
});
test('Pages 发布依赖全部统一 CI 并保持 main 和串行门禁',()=>{
 assert.match(cd,/uses: \.\/\.github\/workflows\/ci\.yml/);
 assert.match(cd,/deploy:\n    needs: ci/);
 assert.match(cd,/github\.ref == 'refs\/heads\/main'/);
 assert.match(cd,/group: pages\n      cancel-in-progress: false/);
 assert.match(cd,/Verify current main before deployment/);
 assert.match(cd,/Verify public runtime resources against deployed commit/);
 assert.doesNotMatch(cd,/pull_request:|workflow_run:/);
});
test('浏览器检查同一次构建产物，56项视觉场景不可跳过',()=>{
 assert.match(ci,/browser:\n    name:[^\n]+\n    needs: build/);
 assert.match(ci,/uses: actions\/upload-pages-artifact@v3/);
 assert.match(ci,/uses: actions\/download-artifact@v4\n        with:\n          name: github-pages/);
 assert.match(ci,/Enforce 56 mounted SVG visual scenarios/);
 assert.match(ci,/exit "\$audit_status"/);
 assert.doesNotMatch(ci.slice(ci.indexOf('  browser:\n')),/continue-on-error|Build offline Pages artifact/);
});
test('运行情报机器人仍然只通过完整发布入口更新 Pages',()=>{
 assert.match(snapshot,/if: \$\{\{ steps\.publish\.outputs\.updated == 'true' \}\}/);
 assert.match(snapshot,/gh workflow run cd-pages\.yml --ref main/);
});
