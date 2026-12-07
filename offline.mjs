import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync('public/'+name,'utf8')
const image=name=>'data:image/svg+xml;base64,'+Buffer.from(read(name)).toString('base64')
const js=read('engine.js').replaceAll('export ','')+'\n'+read('app.js').replace(/^import .*$/m,'').replace(/^const caps=.*$/m,'const caps={}').replaceAll('/sample.csv','data:text/csv;base64,'+Buffer.from(read('sample.csv')).toString('base64')).replace('Read demo label','Show demo label')
const html=read('index.html').replace('<link rel="stylesheet" href="/style.css">',()=>'<style>'+read('style.css')+'</style>').replaceAll('/mark.svg',image('mark.svg')).replace('/power.svg',image('power.svg')).replace('<script type="module" src="/app.js"></script>',()=>'<script>(async()=>{'+js+'\n})()</script>')
new Function(html.split('<script>')[1].split('</script>')[0])
writeFileSync('Holdline-Demo.html',html)
