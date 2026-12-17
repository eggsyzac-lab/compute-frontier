import type { Plugin } from 'vite'

// Phaser 3.90's VisibilityHandler installs a document listener per Game and
// assigns global focus handlers, but never detaches them on destroy. The lab
// is re-enterable, so bind exactly those three listeners to the Game lifetime.
// Keep the upstream package intact. Fail loudly if its hook changes on upgrade.
export function scopeVisibility(source:string) {
  const start=source.indexOf('document.addEventListener(hiddenVar, onChange, false);')
  const end=source.indexOf('//  Automatically give the window focus',start)
  if(start<0 || end<0 || end-start>700 || !source.slice(start,end).includes('window.onfocus = function'))
    throw new Error('Phaser VisibilityHandler changed. Review the lab cleanup plugin.')
  return source.slice(0,start)+`document.addEventListener(hiddenVar, onChange, false);
    }
    var blurLab = function () { eventEmitter.emit(Events.BLUR); };
    var focusLab = function () { eventEmitter.emit(Events.FOCUS); };
    window.addEventListener('blur', blurLab);
    window.addEventListener('focus', focusLab);
    eventEmitter.once(Events.DESTROY, function () {
        if (hiddenVar) document.removeEventListener(hiddenVar, onChange, false);
        window.removeEventListener('blur', blurLab);
        window.removeEventListener('focus', focusLab);
    });
    `+source.slice(end)
}

const modules = ['/phaser/dist/phaser.js','/phaser/dist/phaser.esm.js','/phaser/src/core/VisibilityHandler.js']

export function phaserVisibility():Plugin {
  return {
    name:'phaser-lab-lifetime',
    enforce:'pre',
    // Vite prebundles CommonJS dependencies separately in development.
    config(){
      return {optimizeDeps:{esbuildOptions:{plugins:[{
        name:'phaser-lab-lifetime',
        setup(build) {
          build.onLoad({filter:/[/\\]phaser[/\\]dist[/\\]phaser(\.esm)?\.js$/},async args=>{
            const {readFile}=await import('node:fs/promises')
            return {contents:scopeVisibility(await readFile(args.path,'utf8')),loader:'js'}
          })
        }
      }]}}}
    },
    transform(code,id) {
      if (id.charCodeAt(0)===0) return
      if (modules.some(name=>id.endsWith(name))) return {code:scopeVisibility(code),map:null}
    }
  }
}
