const crypto=require('node:crypto');
const COOKIE='pc_session';
function equal(a,b){const h=x=>crypto.createHash('sha256').update(String(x)).digest();return crypto.timingSafeEqual(h(a),h(b));}
function configured(){return !!(process.env.PC_USER&&process.env.PC_PASSWORD&&process.env.PC_SESSION_SECRET&&process.env.PC_SESSION_SECRET.length>=32)}
function sign(v){return crypto.createHmac('sha256',process.env.PC_SESSION_SECRET).update(v).digest('base64url')}
function issue(){const v=Buffer.from(JSON.stringify({u:process.env.PC_USER,exp:Date.now()+8*3600000,nonce:crypto.randomBytes(16).toString('hex')})).toString('base64url');return v+'.'+sign(v)}
function valid(req){if(!configured())return false;try{const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);if(!token)return false;const [v,s,...rest]=token.split('.');if(!v||!s||rest.length||!equal(s,sign(v)))return false;const p=JSON.parse(Buffer.from(v,'base64url'));return p.exp>Date.now()&&equal(p.u,process.env.PC_USER)}catch{return false}}
function cookie(v,maxAge){return `${COOKIE}=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`}
function noCache(res){res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('X-Content-Type-Options','nosniff')}
module.exports={equal,configured,issue,valid,cookie,noCache};
