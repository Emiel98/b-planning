// Eén plek voor het aanmaken van Miniflare-instanties in tests en QA.
// Miniflare 5 heeft een volledig ander optiemodel (workers[].config in wrangler-vorm). Bij een
// toekomstige upgrade hoeft alleen deze functie de bestaande opties om te zetten (zie TS-06).
import {Miniflare} from 'miniflare';
export function createMiniflare(options){return new Miniflare(options);}
