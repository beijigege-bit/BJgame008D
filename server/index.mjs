import {createServer} from 'node:http';import {Ledger} from './ledger.mjs';
const ledger=new Ledger(process.env.RIDER_DB||'rider.sqlite',Date.now,{adRefreshEnabled:process.env.RIDER_AD_REFRESH_ENABLED==='1',orderAdsEnabled:process.env.RIDER_ORDER_ADS_ENABLED==='1'}),port=Number(process.env.PORT||8080);
const origin=process.env.RIDER_DEV_ORIGIN||'';
const json=(req,res,status,value)=>{const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store'};if(origin&&req.headers.origin===origin)headers['access-control-allow-origin']=origin;res.writeHead(status,headers);res.end(JSON.stringify(value))};
async function body(req){let chunks=[],len=0;for await(const c of req){len+=c.length;if(len>16384)throw Error('body too large');chunks.push(c)}return JSON.parse(Buffer.concat(chunks).toString()||'{}')}
createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),token=String(req.headers.authorization||'').replace(/^Bearer /,'');
 if(req.method==='OPTIONS'&&origin&&req.headers.origin===origin){res.writeHead(204,{'access-control-allow-origin':origin,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Authorization, Content-Type'});return res.end()}
 if(u.pathname==='/api/status'&&req.method==='GET')return json(req,res,200,{ok:true,mode:'local development'});
 if(u.pathname==='/api/session'&&req.method==='POST')return json(req,res,201,ledger.create());
 if(u.pathname==='/api/ledger'&&req.method==='GET')return json(req,res,200,ledger.snapshot(token));
 if(u.pathname==='/api/dispatch'&&req.method==='POST')return json(req,res,200,ledger.dispatch(token,await body(req)));
 if(u.pathname==='/api/settle'&&req.method==='POST')return json(req,res,200,ledger.settle(token,await body(req)));
 return json(req,res,404,{error:'unknown API'});
 }catch(e){json(req,res,e.message==='unauthorized'?401:400,{error:e.message})}}).listen(port,'127.0.0.1',()=>console.log('Rider development API: http://127.0.0.1:'+port));
