// Regression check for players who leave the new assistance controls untouched.
// Run from the 4.5 repository root after npm ci, with the 4.4 source available.
// baseline=$(mktemp -d)
// git archive 113d043 src | tar -x -C "$baseline"
// node scripts/compare45.cjs "$baseline"
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { buildSync } = require('esbuild')

function simulation(root) {
  const { outputFiles } = buildSync({
    stdin: {
      contents: `
        export {createGame,stats,tick} from "./src/sim";
        export {upgradeSave,startCompany,defaultMode} from "./src/campaign";
        export {legacyFounder} from "./src/expansion";
        export {exportSave,parseSave} from "./src/saves";
        export {delegate,commission,chronicle} from "./src/council";
        export {draftFor,applyBrand,quoteBrand} from "./src/brand";
        export {applyOrder,quote as towerQuote} from "./src/tower";
        export {openInstitute,staffInstitute} from "./src/research";
        export {keynote,quote as quoteKeynote,account,write,platforms} from "./src/network";
        export {appKeys,programs} from "./src/venture/platform";
        export {startApp,invest,expansion} from "./src/venture";
        export {build,quote as deviceQuote} from "./src/devices";
        export {kinds,specs} from "./src/devices/load";
        export {standard} from "./src/devices/parts";
      `,
      resolveDir: root,
      loader: 'ts',
    },
    nodePaths: [resolve('node_modules')],
    platform: 'node',
    format: 'cjs',
    bundle: true,
    write: false,
  })
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', outputFiles[0].text)(mod, mod.exports, require)
  return mod.exports
}

assert.ok(process.argv[2], 'Provide a local 4.4 source directory')
const previous = simulation(resolve(process.argv[2]))
const current = simulation(process.cwd())

// Use the previous release's own commands and original save writer.
function empire(api) {
  const game = api.upgradeSave(api.createGame())
  game.cash = 2e12
  game.users = { free: 9e8, pro: 99e6, ultra: 1e6 }
  game.training = null
  game.models[0].name = 'GPT-6'
  game.research = ['fp8', 'int4', 'speculative']
  const accepted = result => assert.equal(result, undefined)
  const design = {...api.draftFor(game), name:'Test Company', primary:'#ef1432', online:true}
  accepted(api.applyBrand(game, design, api.quoteBrand(game, design).cost))
  const building = {kind:'build', height:10}
  const metrics = api.stats(game)
  accepted(api.applyOrder(game, metrics, building, api.towerQuote(game, metrics, building).fee))
  for (const network of api.platforms) {
    accepted(api.account(game, network, 'company', 'company', 'Hello'))
    accepted(api.write(game, network, 'company', 'Hello world', 'city'))
  }
  accepted(api.account(game, 'Pulse', 'ceo', 'ceo', 'my bio'))
  for (const kind of api.kinds) {
    const parts = {...api.standard(game), material:2, cpu:2, battery:2, disk:2, memory:2, screen:2, camera:2, charge:2}
    const device = {kind, name:kind, price:api.specs[kind].price, local:false, model:game.liveId, parts}
    accepted(api.build(game, device, 1e6, api.deviceQuote(game, device, 1e6).cost))
  }
  for (const id of api.appKeys) {
    if (id !== 'store') accepted(api.startApp(game, id, id, api.programs[id][4]))
  }
  accepted(api.invest(game, 'assembly', api.expansion(game, 'assembly').cost))
  accepted(api.openInstitute(game))
  accepted(api.staffInstitute(game, 'research', 10))
  accepted(api.staffInstitute(game, 'safety', 10))
  accepted(api.delegate(game, {power:true, tech:true, limit:250000, reserve:500000}))
  accepted(api.commission(game, 0))
  accepted(api.commission(game, 1))
  const event = {title:'Hello world', target:'device-car', price:20, venue:3, host:2, theme:1, production:2, press:2, demo:true}
  accepted(api.keynote(game, event, api.quoteKeynote(event)))
  api.chronicle(game)
  game.cash = 2e12
  return game
}

function nextMonth(api, save) {
  return api.parseSave(api.exportSave({...save, state:api.tick(save.state, 30)}))
}

function verify(name, state) {
  const archive = previous.exportSave({state, speed:5, audio:false})
  assert.equal(JSON.parse(archive).writer, '4.4.0')
  let reference = previous.parseSave(archive)
  let upgraded = current.parseSave(archive)
  assert.ok(reference && upgraded)
  assert.deepStrictEqual(reference, upgraded)
  assert.equal(upgraded.state.guidance, undefined)
  assert.equal(JSON.parse(current.exportSave(upgraded)).writer, '4.5.0')
  for (let month = 1; month <= 12; month++) {
    reference = nextMonth(previous, reference)
    upgraded = nextMonth(current, upgraded)
    assert.ok(reference && upgraded)
    assert.deepStrictEqual(upgraded, reference)
  }
  console.log(name, '12 monthly resumptions identical after 360 days', Buffer.byteLength(archive), 'initial bytes')
}

verify('4.4 $2T empire', empire(previous))
for (const mode of ['career', 'endless', 'sandbox', 'challenge']) {
  verify('4.4 ' + mode, previous.startCompany(previous.legacyFounder, {...previous.defaultMode, mode}))
}
