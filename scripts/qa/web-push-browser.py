"""Run from repository root with Python Playwright, Node 24 and PB_CHROMIUM.
A synthetic account exercises the actual Worker. No requests leave this process pair.
"""
import base64
import json
import os
import subprocess
from playwright.sync_api import sync_playwright, expect

SERVER = """
import {app} from './tests/helpers/app.mjs';
import {generateVapidKeys} from '@mmmike/web-push/vapid';
import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline';
const a=await app();
const {publicKey,privateKey}=await generateVapidKeys();
Object.assign(a.env,{VAPID_PUBLIC_KEY:publicKey,VAPID_PRIVATE_KEY:privateKey});
const subscription={endpoint:'https://updates.push.services.mozilla.com/wpush/v2/fixture',keys:{auth:randomBytes(16).toString('base64url'),p256dh:(await generateVapidKeys()).publicKey}};
let calls=0;
globalThis.fetch=async(url,options)=>{
 if(url!==subscription.endpoint||options.method!=='POST')throw Error('Network disabled');
 calls++;
 return new Response(null,{status:201});
};
console.log(JSON.stringify(subscription));
for await(const line of createInterface({input:process.stdin})){
 const q=JSON.parse(line);
 const res=await a.request(q.path,{method:q.method,cookie:a.cookies.operator,headers:q.embedded?{'X-PB-Embedded':'1'}:{},raw:q.data||undefined,...(q.data?{json:JSON.parse(q.data)}:{})});
 console.log(JSON.stringify({status:res.status,content_type:res.headers.get('content-type'),body:Buffer.from(await res.arrayBuffer()).toString('base64'),calls}));
}
await a.close();
"""
ORIGIN = 'https://planning.test'
def check(browser,width):
    errors=[]
    with subprocess.Popen(['node','--input-type=module','-e',SERVER],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as server:
        subscription=json.loads(server.stdout.readline())
        attempted=[]
        def local(route):
            req=route.request
            if not req.url.startswith(ORIGIN+'/'):
                return route.abort()
            server.stdin.write(json.dumps(dict(path=req.url[len(ORIGIN):],method=req.method,
                        embedded=req.headers.get('x-pb-embedded')=='1',data=req.post_data))+'\n')
            server.stdin.flush()
            response=json.loads(server.stdout.readline())
            attempted.append(response.pop('calls'))
            response['body']=base64.b64decode(response['body'])
            route.fulfill(**response)
        ctx=browser.new_context(viewport={'width':width,'height':900},is_mobile=width<600,has_touch=width<600,service_workers='block')
        try:
            ctx.route('**/*',local)
            page=ctx.new_page()
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.set_default_timeout(7500)
            page.add_init_script("""(()=>{
             let permission='default',sub=null;window.requests=0;
             Object.defineProperty(window,'Notification',{value:{get permission(){return permission},requestPermission:async()=>{requests++;return permission='granted'}}});
             const mock="""+json.dumps(subscription)+""";
             const reg={active:true,pushManager:{getSubscription:async()=>sub,subscribe:async options=>{
               if(!options.userVisibleOnly||options.applicationServerKey.length!==65)throw Error('Push options');
               return sub={...mock,options,toJSON:()=>mock,unsubscribe:async()=>{sub=null;return true}};
             }}};
             Object.defineProperty(navigator,'serviceWorker',{value:{getRegistration:async()=>reg,register:async()=>reg,ready:Promise.resolve(reg),addEventListener(){}}});
            })()""")
            page.goto(ORIGIN+'/notifications')
            on=page.locator('#pb-push-on')
            expect(on).to_be_visible()
            assert page.evaluate('window.requests')==0
            expect(page.locator('#pb-native-panel')).to_be_hidden()
            if page.locator('dialog.pq-dialog[open]').count():
                page.keyboard.press('Escape')
            page.get_by_text('Pushmeldingen op Android',exact=True).click()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            on.click()
            expect(page.locator('#pb-push-registration')).to_have_text('Actief')
            assert page.evaluate('window.requests')==1
            page.locator('#pb-push-test').click()
            expect(page.locator('#pb-push-status')).to_contain_text('Apparaatontvangst nog niet bevestigd')
            expect(page.locator('#pb-push-off')).to_be_enabled(timeout=18000)
            page.locator('#pb-push-off').click()
            expect(on).to_be_visible()
            expect(page.locator('#pb-push-registration')).to_have_text('Niet ingeschakeld')
            assert max(attempted)==1 and not errors,errors
            print(width,'permission after click, registration, one simulated send, no receipt, opt-out')
        finally:
            ctx.close()
            server.stdin.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for width in [390,1440]:
        check(browser,width)
    browser.close()
