// Genereert docs/RELEASENOTES.md uit release.js. Gebruik: node scripts/release-notes.mjs
import {writeFileSync} from 'node:fs';
import {RELEASES} from '../release.js';
export function releaseNotes(){
 let out='# Release notes\n\n> Automatisch gegenereerd uit `release.js` door `node scripts/release-notes.mjs`. Historische versies blijven staan. Zie [VERSIEBEHEER.md](VERSIEBEHEER.md) voor het versieschema en het releasebewijs.\n';
 for(const r of RELEASES){
  out+=`\n## ${r.version} · ${r.date} · ${r.channel} · ${r.soort}\n\n**Voor medewerkers**\n\n${r.medewerkers.map(x=>'- '+x).join('\n')}\n\n**Technisch**\n\n${r.technisch.map(x=>'- '+x).join('\n')}\n\n**Databasemigraties:** ${r.migrations.length?r.migrations.map(x=>'`'+x+'`').join(', '):'geen'}\n\n**Bekende beperkingen**\n\n${r.beperkingen.map(x=>'- '+x).join('\n')}\n`;
 }
 return out;
}
if(import.meta.url===`file://${process.argv[1]}`){writeFileSync(new URL('../docs/RELEASENOTES.md',import.meta.url),releaseNotes());console.log('docs/RELEASENOTES.md bijgewerkt');}
