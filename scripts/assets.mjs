// Run after vite build. Enumerate shipped artwork, sound and font resources.
// CSS and TypeScript are source files, so procedural art is inventoried at source.
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
const paths=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?paths(join(dir,d.name)):[join(dir,d.name)])
const assets=[]
const original='DETECH project artwork. Distributed with Compute Frontier. No standalone reuse license.'
function add(file,source,license,purpose,changes){
 const bytes=readFileSync(file)
 assets.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),source,license,purpose,changes})
}
for(const f of paths('public').sort()){
 if(f.startsWith('public/sound/'))add(f,'scripts/music',original,'Adaptive instrumental score','Original synthesized stereo master encoded as Ogg Opus')
 else if(f.startsWith('public/academy/'))add(f,'Compute Frontier Academy',original,'Offline guide and training',f.includes('/46-')?'Captured in Advanced 4.6 with a disposable company':f.includes('/45-')?'Captured in Advanced 4.5 with disposable companies':f.endsWith('.png')?'Illustrated with screenshots of Advanced 4.2':f.endsWith('.webp')?'Captured in Advanced 4.4 with synthetic companies, compressed for offline reading':'Original reference, lessons and exercises')
 else if(f.startsWith('public/district/'))add(f,'scripts/art',original,'Directional industrial sprite atlas',f.includes('-low')?'Cycles render, reduced 50%, WebP':'Cycles render, WebP')
 else if(f.endsWith('advanced.png'))add(f,'Created for the game with OpenAI image generation',original,'Menu and public introduction','Unmodified original. UI text is separate.')
 else if(f.endsWith('mark.svg'))add(f,'DETECH Advanced identity',original,'Application mark','Isometric CF monogram shared with the launcher and title')
 else if(f.startsWith('public/licenses'))add(f,'Fontsource','SIL Open Font License 1.1','License notice','Unmodified')
 else throw Error('Missing provenance '+f)
}
for(const f of paths('dist/assets').filter(f=>f.endsWith('.woff2')).sort())add(f,'@fontsource-variable/'+(f.includes('inter-')?'inter':'space-grotesk'),'SIL OFL 1.1, see public/licenses','Latin user interface font','Packaged WOFF2')
add('src/business/atlas.ts','Natural Earth via QGIS','Public domain','Operating region map','Simplified and projected to SVG paths')
for(const f of ['src/brand/Mark.tsx','src/brand/Proof.tsx','src/tower/Architecture.tsx','src/council/Council.tsx','src/venture/Plant.tsx','src/game/telemetry.ts','src/social/Signal.tsx','src/aria/AriaFace.tsx','native/frontier.xml','native/ic_launcher.xml','src/logo.ts','src/ui/Title.tsx','src/campus/Desk.tsx','src/commissions/Illustration.tsx','src/campaign/Setup.tsx','src/game/people.ts','src/game/Facility.ts','src/game/equipment.ts','src/game/interiors.ts','src/game/plans.ts','src/game/site.ts','src/game/testBay.ts',...paths('src/district').filter(f=>f.endsWith('.ts')&&!f.endsWith('.test.ts'))]){
 if(existsSync(f))add(f,'Compute Frontier project sources',original,'Procedural or vector art source','Generated or rendered at runtime')
}
writeFileSync('docs/ASSETS.json',JSON.stringify(assets,null,2)+'\n')
console.log(assets.length+' source and distribution records')
