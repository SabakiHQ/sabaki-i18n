const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const languages = require('..')

// Sabaki evaluates a language file as an expression, which is stricter than
// require(): a trailing semicolon is enough for the file not to load, and the
// whole language falls back to English without a word.
function load(filename) {
  return Function(`
    "use strict"

    let exports = {}
    let module = {exports}

    ;(() => (${fs.readFileSync(filename, 'utf8')}))()

    return module.exports
  `)()
}

test('the index lists every language file', () => {
  let files = fs
    .readdirSync(path.join(__dirname, '../src'))
    .filter((name) => name.endsWith('.i18n.js') && name !== 'template.i18n.js')
    .map((name) => name.replace(/\.i18n\.js$/, ''))

  assert.deepEqual(Object.keys(languages).sort(), files.sort())
})

for (let [locale, {filename}] of Object.entries(languages)) {
  test(`${locale} loads and fills in its placeholders`, () => {
    let strings = load(filename)

    for (let [context, entries] of Object.entries(strings)) {
      for (let [key, value] of Object.entries(entries)) {
        if (value == null) continue

        let parameters = [...key.matchAll(/\$\{(\w+)\}/g)].map(
          (match) => match[1],
        )
        let translation =
          typeof value === 'function'
            ? value(Object.fromEntries(parameters.map((name) => [name, name])))
            : value

        assert.equal(typeof translation, 'string', `${context}: ${key}`)

        // Quotes where backticks were meant show the placeholder to the user.
        assert.ok(
          !translation.includes('${'),
          `${context}: ${key} gives ${JSON.stringify(translation)}`,
        )
      }
    }
  })
}
