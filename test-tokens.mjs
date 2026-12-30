import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const tokens=JSON.parse(readFileSync('design-tokens.json','utf8'))
const rules=[...readFileSync('tokens.css','utf8').matchAll(/--(\w+):\s*([^;]+);/g)]
assert.deepEqual(Object.fromEntries(rules.map(([,name,value])=>[name,value])),tokens)
assert.equal(rules.length,Object.keys(tokens).length)
for(const file of ['orbit.svg','bloom.svg'])assert.match(readFileSync(file,'utf8'),/^<svg /)
console.log('Workshop CSS matches the reviewed Figma token snapshot.')
