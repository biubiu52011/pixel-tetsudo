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

test('API 审计统一但 Edge 仅手动且始终只读',()=>{
 const api=read('audit-api');
 assert.match(api,/push:[\s\S]*workflow_dispatch:/);
 assert.match(api,/contents: read/);
 assert.doesNotMatch(api,/(?:contents|pages|id-token): write/);
 assert.match(api,/edge\) edge=true ;;/);
 assert.match(api,/if: needs\.select\.outputs\.edge == 'true'/);
 assert.match(api,/network\) network=true ;;/);
 assert.match(api,/contract\) contract=true ;;/);
 assert.match(api,/node tools\/audit-api-network-coverage\.cjs/);
 assert.match(api,/node tools\/audit-production-api-contract\.cjs/);
 assert.match(api,/node tools\/audit-edge-deployment-drift\.cjs/);
});
test('GTFS 仅明确选择一种 main 暂存模式并保留 OIDC 身份边界',()=>{
 const gtfs=read('tokyo-gtfs-sync');
 assert.match(gtfs,/workflow_dispatch:/);
 assert.doesNotMatch(gtfs,/^  (?:push|schedule|pull_request|workflow_call):/m);
 assert.match(gtfs,/default: select/);
 assert.match(gtfs,/Only main may stage GTFS/);
 assert.match(gtfs,/Select an explicit staging mode/);
 assert.match(gtfs,/group: tokyo-gtfs-manual-import/);
 assert.match(gtfs,/stage:[\s\S]*?if: inputs\.mode == 'credential-stage'/);
 assert.match(gtfs,/import:[\s\S]*?if: inputs\.mode == 'oidc-import'/);
 assert.equal((gtfs.match(/id-token: write/g)||[]).length,1);
 assert.doesNotMatch(gtfs.slice(0,gtfs.indexOf('  import:\n')),/id-token: write/);
 assert.doesNotMatch(gtfs.slice(gtfs.indexOf('  import:\n')),/SUPABASE_DB_URL/);
 assert.match(gtfs,/sha256sum --check/);
 const edge=fs.readFileSync('supabase/functions/tokyo-gtfs-sync/index.ts','utf8');
 assert.match(edge,/\.github\/workflows\/tokyo-gtfs-sync\.yml@refs\/heads\/main/);
});

test('基础生成与脚本指纹仅由预检执行，浏览器保留实际启动和全部测量',()=>{
 const preflight=ci.slice(ci.indexOf('  preflight:\n'),ci.indexOf('  gallery:\n'));
 for(const cmd of ['node data/core/generate-all.js --check','node scripts/sync-page-scripts.cjs --check']){
  assert.ok(preflight.includes(cmd));
  assert.equal(ci.split(cmd).length-1,1);
 }
 const browser=ci.slice(ci.indexOf('  browser:\n'));
 assert.match(browser,/npm install --no-save --no-package-lock playwright@1\.57\.0/);
 assert.match(browser,/npx playwright install --only-shell chromium/);
 assert.match(browser,/chromium\.launch\(\{headless:true\}\)/);
 assert.match(browser,/npx playwright install-deps chromium/);
 assert.match(browser,/Enforce 56 mounted SVG visual scenarios/);
 const audit=fs.readFileSync('scripts/audit-static-annotations-browser.cjs','utf8');
 assert.match(audit,/chromium\.launch\(\{headless:true\}\)/);
 assert.doesNotMatch(audit,/\b(?:channel|executablePath)\s*:/);
});
test('被替代的提交不能发布，成功状态区分未发布与资源回读成功',()=>{
 assert.match(cd,/Superseded commit; Pages was not deployed/);
 assert.match(cd,/Pages 未发布（提交已被替代）/);
 assert.match(cd,/Pages 发布及资源回读成功/);
 assert.match(cd,/group: pages\n      cancel-in-progress: false/);
 assert.equal((cd.match(/if: steps\.head\.outputs\.current == 'true'/g)||[]).length,3);
 assert.match(cd,/cmp -s "\$file" "\$temp"/);
});
