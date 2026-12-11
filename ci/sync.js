// Brings the language files up to date with the strings of a Sabaki checkout
// that has its dependencies installed:
//
//   npm run sync -- ../Sabaki
//
// New strings are added to every language as `null`, strings Sabaki no longer
// uses are marked `/* unused */`, and the statistics in index.json and the
// README follow. The version becomes `<Sabaki version>-0` if Sabaki has moved
// on. Nothing is committed.

const {spawnSync} = require('child_process')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const sabaki = path.resolve(process.argv[2] || '.')
const windows = process.platform === 'win32'

function run(command, args, cwd) {
  let result = spawnSync(windows ? `${command}.cmd` : command, args, {
    cwd,
    shell: windows,
    stdio: ['ignore', 'pipe', 'inherit'],
  })

  if (result.status !== 0) {
    console.error(`\`${command} ${args.join(' ')}\` failed in ${cwd}`)
    process.exit(1)
  }

  return result.stdout.toString()
}

let sabakiPackage

try {
  sabakiPackage = require(path.join(sabaki, 'package.json'))
} catch (err) {}

if (sabakiPackage == null || sabakiPackage.name !== 'sabaki') {
  console.error('Usage: npm run sync -- <path to a Sabaki checkout>')
  process.exit(1)
}

// Let Sabaki extract its strings

run('npm', ['run', 'i18n'], sabaki)

for (let name of ['en.i18n.js', 'template.i18n.js']) {
  fs.copyFileSync(path.join(sabaki, 'i18n', name), path.join(root, 'src', name))
}

// Update the translations

let index = require('../index.json')
let filenames = Object.keys(index)
  .filter((locale) => locale !== 'en')
  .map((locale) => path.join(root, 'src', `${locale}.i18n.js`))

run(
  'npx',
  [
    'dolm',
    'update',
    path.join(sabaki, 'i18n', 'template.i18n.js'),
    ...filenames,
  ],
  sabaki,
)

for (let locale in index) {
  let filename = path.join(root, 'src', `${locale}.i18n.js`)

  index[locale].stats = JSON.parse(
    run('npx', ['dolm', 'stats', filename], sabaki),
  )
}

fs.writeFileSync(
  path.join(root, 'index.json'),
  JSON.stringify(index, null, '  ') + '\n',
)

// Follow Sabaki's version

let pkg = require('../package.json')

if (!pkg.version.startsWith(`${sabakiPackage.version}-`)) {
  // npm rather than writing package.json, so that the lockfile follows
  run(
    'npm',
    ['version', `${sabakiPackage.version}-0`, '--no-git-tag-version'],
    root,
  )
}

run('npm', ['run', 'update-readme'], root)
run('npm', ['run', 'format'], root)
