// Ploeg B Planning - Google Apps Script mail relay
// Script properties: GOOGLE_MAIL_SECRET (identical to Cloudflare secret).
// Deploy as Web app: execute as Me, access Anyone. No anonymous mail without HMAC.
function doGet() {
  return reply({ok:false,error:"Gebruik een ondertekend POST-verzoek"});
}
function reply(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) {
  var lock=LockService.getScriptLock(),locked=false;
  try {
    var props=PropertiesService.getScriptProperties(),secret=props.getProperty("GOOGLE_MAIL_SECRET");
    if(!secret||secret.length<32) return reply({ok:false,error:"Mailgeheim ontbreekt of is te kort"});
    var raw=e&&e.postData&&e.postData.contents;
    if(!raw||raw.length>10000000) return reply({ok:false,error:"Ongeldig verzoek"});
    var envelope=JSON.parse(raw);
    if(typeof envelope.data!=="string"||typeof envelope.signature!=="string")return reply({ok:false,error:"Ongeldig verzoek"});
    var mac=Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(envelope.data,secret,Utilities.Charset.UTF_8)).replace(/=+$/,"");
    var sig=envelope.signature,diff=mac.length^sig.length;
    for(var i=0;i<mac.length;i++)diff|=mac.charCodeAt(i)^(sig.charCodeAt(i)||0);
    if(diff)return reply({ok:false,error:"Authenticatie geweigerd"});
    var p=JSON.parse(envelope.data);
    if(typeof p.to!=="string"||!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(p.to)||p.to.length>254||typeof p.subject!=="string"||p.subject.length>200||typeof p.text!=="string"||p.text.length>100000||typeof p.key!=="string"||p.key.length>250||!p.key)return reply({ok:false,error:"Ongeldige mailgegevens"});
    var options={to:p.to,subject:p.subject,body:p.text,name:"Ploeg B Planning"};
    if(p.attachment){
      var a=p.attachment;
      if(typeof a.content!=="string"||a.content.length>8000000||typeof a.filename!=="string"||!/^[-a-zA-Z0-9_.]+\.pdf$/.test(a.filename))return reply({ok:false,error:"Ongeldige PDF-bijlage"});
      var bytes=Utilities.base64Decode(a.content);
      if(bytes.length<5||bytes[0]!==37||bytes[1]!==80||bytes[2]!==68||bytes[3]!==70||bytes[4]!==45)return reply({ok:false,error:"Geen geldige PDF"});
      options.attachments=[Utilities.newBlob(bytes,"application/pdf",a.filename)];
    }
    locked=lock.tryLock(15000);if(!locked)return reply({ok:false,error:"Mailservice bezet"});
    var id="mail_"+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,p.key)).replace(/=+$/,""),old=props.getProperty(id);
    if(old&&old.indexOf("sent:")===0)return reply({ok:true,duplicate:true});
    if(old)return reply({ok:false,error:"Eerdere poging onzeker; controleer verzonden mail"});
    if(MailApp.getRemainingDailyQuota()<1)return reply({ok:false,error:"Daglimiet van Google bereikt"});
    // Keep duplicate protection for 90 days, with no stored email content.
    var all=props.getProperties(),cutoff=Date.now()-90*86400000;
    Object.keys(all).forEach(function(k){if(k.indexOf("mail_")===0&&Number(all[k].split(":")[1])<cutoff)props.deleteProperty(k);});
    props.setProperty(id,"pending:"+Date.now());
    MailApp.sendEmail(options);
    props.setProperty(id,"sent:"+Date.now());
    return reply({ok:true});
  } catch(err) {return reply({ok:false,error:"Google kon verzending niet bevestigen. Controleer de Apps Script-uitvoeringen."});}
  finally{if(locked)lock.releaseLock();}
}
function authorizeMail() { return MailApp.getRemainingDailyQuota(); }
