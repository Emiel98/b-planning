export async function readMobileShortcuts(db,owner,available) {
 const allowed=new Set(available);
 const sanitize=value=>{let keys;try{keys=JSON.parse(value);}catch{keys=[];}return Array.isArray(keys)?[...new Set(keys)].filter(k=>typeof k==='string'&&allowed.has(k)).slice(0,4):[];};
 let row=await db.prepare('SELECT shortcuts FROM pb_mobile_navigation WHERE owner=?').bind(owner).first();
 if(!row)return null;
 const shortcuts=sanitize(row.shortcuts),serialized=JSON.stringify(shortcuts);
 if(serialized!==row.shortcuts){
  // Persist rights revocation across devices without overwriting a concurrent save.
  const updated=await db.prepare('UPDATE pb_mobile_navigation SET shortcuts=? WHERE owner=? AND shortcuts=?').bind(serialized,owner,row.shortcuts).run();
  if(!updated.meta?.changes){row=await db.prepare('SELECT shortcuts FROM pb_mobile_navigation WHERE owner=?').bind(owner).first();return row?sanitize(row.shortcuts):null;}
 }
 return shortcuts;
}
