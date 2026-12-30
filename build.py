import subprocess
js=subprocess.check_output(['npx','esbuild','src/game.js','--bundle','--minify','--format=iife'],text=True)
h=open('src/page.html').read().replace('/*GAME*/',js.replace('</script','<\\/script'))
open('index.html','w').write(h)
