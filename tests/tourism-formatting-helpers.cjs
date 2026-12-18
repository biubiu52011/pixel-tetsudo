// 历史事实审计保持原文，只允许专项审计列明的可逆格式迁移。
const assert = require('node:assert/strict');
const phase2 = require('../data/audits/tourism-parenthetical-notes-phase2-20261218.json');
const langs = ['ja','zh','en','ko'];
function splitReviewedTerminalNote(text) {
  const match = text.match(/^([^（(）)]+?)\s*[（(]([^（(）)]+)[）)]\s*$/u);
  assert.ok(match, '必须是单个完整末尾括号：' + text);
  return match[1] + '\n' + match[2];
}
function afterPhase2Formatting(previous, field) {
  const entry = phase2.records.find(r => r.name === previous.name && r.field === field);
  assert.ok(entry, previous.name + ' ' + field + ' 未列入格式迁移');
  assert.equal(typeof previous[field], entry.fieldShape);
  const source = entry.fieldShape === 'object' ? entry.source : entry.source.ja;
  assert.deepEqual(previous[field], source);
  assert.deepEqual(previous[field+'_i18n'], entry.source);
  const after = Object.fromEntries(langs.map(l => [l, splitReviewedTerminalNote(entry.source[l])]));
  assert.deepEqual(after, entry.after);
  return {...previous, [field]:entry.fieldShape === 'object' ? after : after.ja, [field+'_i18n']:after};
}
module.exports = { phase2, langs, splitReviewedTerminalNote, afterPhase2Formatting };
