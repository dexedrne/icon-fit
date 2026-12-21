// Run with: node --test test/export-race.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const script = html.match(/<script>([\s\S]*)<\/script>/)[1]
const png = name => ({ name, type: 'image/png', size: 1 })

// Runs the page script against a minimal DOM. Each decode waits until the test settles it.
function load() {
  const saved = []
  const decodes = new Map()
  const noop = () => {}
  const makeCanvas = () => {
    let drawn
    const context = {
      translate: noop, rotate: noop, beginPath: noop, roundRect: noop, fill: noop, fillRect: noop,
      drawImage(image) { drawn = image },
    }
    return { width: 512, height: 512, getContext: () => context, toDataURL: () => drawn.name ?? 'demo' }
  }
  const buttons = []
  const previews = [makeCanvas(), makeCanvas(), makeCanvas()]
  const elements = {
    file: { files: [] },
    error: { textContent: '' },
    scale: { value: '85' },
    color: { value: '#36245e' },
    percent: {},
    downloads: { append: button => buttons.push(button) },
  }
  const document = {
    getElementById: id => elements[id],
    querySelectorAll: selector => selector === 'canvas' ? previews : buttons,
    createElement(tag) {
      if (tag === 'canvas') return makeCanvas()
      if (tag === 'a') return { click() { saved.push(this.href) } }
      return { disabled: false }
    },
  }
  const createImageBitmap = file => new Promise((resolve, reject) => decodes.set(file, {
    resolve: () => resolve({ name: file.name, width: 100, height: 50, close: noop }),
    reject: () => reject(new Error('corrupt')),
  }))
  vm.runInNewContext(script, { document, createImageBitmap })
  return {
    saved, buttons, scale: elements.scale,
    error: () => elements.error.textContent,
    decode: file => decodes.get(file),
    pick(file) {
      elements.file.files = file ? [file] : []
      return elements.file.onchange({ target: elements.file })
    },
    // A browser does not deliver taps to a disabled button.
    tapExports: () => buttons.forEach(button => button.disabled || button.onclick()),
  }
}

test('does not export the old artwork while the newest pick is decoding', async () => {
  const page = load()
  const a = png('a'), b = png('b')

  const first = page.pick(a)
  page.tapExports()
  assert.deepEqual(page.saved, [])

  const second = page.pick(b)
  page.decode(a).resolve()
  await first
  page.tapExports()
  assert.deepEqual(page.saved, [], 'a superseded decode must not re-enable exports')

  page.decode(b).resolve()
  await second
  page.tapExports()
  assert.deepEqual(page.saved, ['b', 'b', 'b'])
})

test('exports the last good artwork again after an invalid or cleared pick', async () => {
  const page = load()
  const good = png('good'), corrupt = png('corrupt'), pending = png('pending')
  const expectGood = () => {
    page.saved.length = 0
    page.tapExports()
    assert.deepEqual(page.saved, ['good', 'good', 'good'])
  }

  const loaded = page.pick(good)
  page.decode(good).resolve()
  await loaded

  await page.pick({ name: 'notes', type: 'text/plain', size: 1 })
  assert.match(page.error(), /Choose a valid/)
  expectGood()

  const failed = page.pick(corrupt)
  page.decode(corrupt).reject()
  await failed
  assert.match(page.error(), /Choose a valid/)
  expectGood()

  const abandoned = page.pick(pending)
  await page.pick()
  expectGood()
  page.decode(pending).resolve()
  await abandoned
  expectGood()
})

test('scale announces percent and every download identifies its PNG size', () => {
  const {scale, buttons} = load()
  scale.value = '115'
  scale.oninput()
  assert.equal(scale.ariaValueText, '115%')
  assert.equal(buttons.length, 3)
  for (const button of buttons) {
    assert.equal(button.ariaLabel, 'Download ' + parseInt(button.textContent, 10) + ' px square PNG')
  }
})
