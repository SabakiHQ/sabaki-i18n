// Releases of this package are numbered `<Sabaki version>-<n>`. This moves on
// to the next n; `npm run sync` starts a new Sabaki version at 0.

const {spawnSync} = require('child_process')
const pkg = require('../package.json')

let [sabakiVersion, n] = pkg.version.split('-')

if (!/^\d+$/.test(n || '')) {
  console.error(`Don't know how to bump ${pkg.version}`)
  process.exit(1)
}

let result = spawnSync(
  process.platform === 'win32' ? 'npm.cmd' : 'npm',
  ['version', `${sabakiVersion}-${+n + 1}`],
  {stdio: 'inherit', shell: process.platform === 'win32'},
)

process.exit(result.status == null ? 1 : result.status)
