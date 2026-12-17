// Reapply these files after cap sync so a fresh CI runner and a reused project
// both build the same offline app from the pinned Capacitor 6 template.
import { copyFileSync, globSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'

const main = 'android/app/src/main'
const res = main + '/res'
const copy = (name, destination) => copyFileSync('native/' + name, destination + '/' + name)

copy('MainActivity.java', main + '/java/com/computefrontier/tycoon/advanced')
copy('AriaVoice.java', main + '/java/com/computefrontier/tycoon/advanced')
copy('CompanyStore.java', main + '/java/com/computefrontier/tycoon/advanced')
copy('AndroidManifest.xml', main)
copy('styles.xml', res + '/values')
copy('data_extraction_rules.xml', res + '/xml')
copy('frontier.xml', res + '/drawable')
copy('ic_launcher.xml', res + '/mipmap-anydpi-v26')
copyFileSync('native/ic_launcher.xml', res + '/mipmap-anydpi-v26/ic_launcher_round.xml')
writeFileSync(res + '/values/ic_launcher_background.xml',
  '<resources><color name="ic_launcher_background">#10181d</color></resources>\n')

// API 26+ uses adaptive vector icons. Exclude all stock Capacitor artwork.
for (const pattern of ['drawable*/splash.png', 'mipmap-*/ic_launcher*.png',
  'drawable/ic_launcher_background.xml', 'drawable-v24/ic_launcher_foreground.xml']) {
  for (const path of globSync(res + '/' + pattern)) unlinkSync(path)
}

const vars = 'android/variables.gradle'
const sdk = readFileSync(vars, 'utf8')
  .replace(/minSdkVersion = \d+/, 'minSdkVersion = 26')
  .replace(/compileSdkVersion = \d+/, 'compileSdkVersion = 34')
  .replace(/targetSdkVersion = \d+/, 'targetSdkVersion = 34')
writeFileSync(vars, sdk)

// Skip the sources and documentation in the larger Gradle "all" distribution.
const wrapper = 'android/gradle/wrapper/gradle-wrapper.properties'
const properties = readFileSync(wrapper, 'utf8')
if (!/gradle-8\.2\.1-(all|bin)\.zip/.test(properties)) {
  throw new Error('Update the Gradle checksum when upgrading Capacitor')
}
writeFileSync(wrapper, properties
  .replace('-all.zip', '-bin.zip')
  .replace(/networkTimeout=\d+/, 'networkTimeout=120000')
  .replace(/^distributionSha256Sum=.*\n?/m, '')
  .trimEnd() + '\ndistributionSha256Sum=03ec176d388f2aa99defcadc3ac6adf8dd2bce5145a129659537c0874dea5ad1\n')

// Use a separate package so a copy of v3.0 signed on another runner can stay
// installed while the player transfers progress to Advanced.
const {version} = JSON.parse(readFileSync('package.json', 'utf8'))
if (!/^\d{1,5}\.\d{1,2}\.\d{1,2}$/.test(version)) {
  throw new Error('Android releases require major.minor.patch with minor and patch below 100')
}
const [major, minor, patch] = version.split('.').map(Number)
const code = major * 10000 + minor * 100 + patch
const appBuild = 'android/app/build.gradle'
writeFileSync(appBuild, readFileSync(appBuild, 'utf8')
  .replace(/versionCode \d+/, `versionCode ${code}`)
  .replace(/versionName "[^"]+"/, `versionName "${version}"`))

// One stable owner-controlled signing identity for production upgrades. CI
// still produces a separate side-by-side development app without these keys.
const base = readFileSync(appBuild,'utf8').split('// CF signing configuration')[0].trimEnd()
writeFileSync(appBuild,base+`
// CF signing configuration
android {
    buildTypes {
        debug { applicationIdSuffix ".debug" }
    }
    if (System.getenv('CF_KEYSTORE') && System.getenv('CF_PASSWORD')) {
        signingConfigs {
            frontier {
                storeFile file(System.getenv('CF_KEYSTORE'))
                storeType 'PKCS12'
                storePassword System.getenv('CF_PASSWORD')
                keyAlias 'frontier'
                keyPassword System.getenv('CF_PASSWORD')
            }
        }
        buildTypes.release.signingConfig = signingConfigs.frontier
    }
}
`)
