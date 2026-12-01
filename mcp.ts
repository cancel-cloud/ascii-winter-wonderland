import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHash, timingSafeEqual, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { createAttractions } from './attractions.js';
import type { Settings, SettingsDocument } from './src/settings.js';
import type { WinterEvent, AsciiPortrait } from './src/event-types.js';
const object=(properties:Record<string,unknown>,required:string[]=[])=>({type:'object',properties,required,additionalProperties:false});
const number=(min:number,max:number,description:string)=>({type:'number',minimum:min,maximum:max,description});
const attractionProperties={skaterCount:{type:'integer',minimum:1,maximum:25},trainEnabled:{type:'boolean'},trainMinutes:{type:'integer',minimum:1,maximum:240},villagersEnabled:{type:'boolean'},villagersMinutes:{type:'integer',minimum:1,maximum:240},yetiEnabled:{type:'boolean'},yetiMinutes:{type:'integer',minimum:1,maximum:240},giftsEnabled:{type:'boolean'},fireworksEnabled:{type:'boolean'},scheduleTimezone:{type:'string',description:'IANA timezone for real-world schedules, e.g. Europe/Berlin'}};
const tool=(name:string,description:string,inputSchema:unknown,readOnlyHint=false,idempotentHint=false)=>({name,description,inputSchema,annotations:{readOnlyHint,idempotentHint,destructiveHint:!readOnlyHint,openWorldHint:false}});
export const winterTools=[
 tool('get_winter_state','Read saved winter settings in percentages and active temporary events.',object({}),true,true),
 tool('set_winter_settings','Set only supplied preferences; saved atomically to this installation. Percentages use 30/100/200, not fractions. Moon dark keeps an unlit disk; off removes it. House lights affect windows, their pools and lake reflections, independently of Christmas lights.',object({...attractionProperties,snowPercent:number(0,200,'Snowfall'),brightnessPercent:number(15,120,'Display brightness'),christmasLightsPercent:number(0,200,'Festive lights'),animationPercent:number(0,100,'Animation speed; zero freezes movement'),houseLightsPercent:number(0,100,'House lighting'),moon:{type:'string',enum:['lit','dark','off']},scene:{type:'string',enum:['alpine','christmas','overlook']},timeOfDay:{anyOf:[{type:'number',minimum:0,maximum:24},{type:'string',pattern:'^(local|([01][0-9]|2[0-3]):[0-5][0-9])$'}],description:'local, HH:MM, or a numeric hour 0–24'}}),false,true),
 tool('skate_on_lake','Temporarily add one to twenty-five ASCII skaters on the frozen lake. Requires the overlook scene; never changes the scene automatically.',object({durationSeconds:number(10,120,'Default 45 seconds'),count:{type:'integer',minimum:1,maximum:25}})),
 tool('santa_flyby','Santa crosses the sky once or twice, even outside the automatic seasonal schedule.',object({passes:{type:'integer',minimum:1,maximum:2}})),
 tool('fly_ascii_portrait','Fly the locally configured colored ASCII portrait through the sky. No uploads or external image fetching; requires a local portrait file.',object({durationSeconds:number(10,60,'Default 25 seconds')})),
 tool('sky_banner','Fly a short printable ASCII message through the sky.',object({text:{type:'string',minLength:1,maxLength:48,pattern:'^[ -~]+$'},durationSeconds:number(10,60,'Default 25 seconds')},['text'])),
 tool('trigger_winter_attraction','Run a train, Santa gift delivery, snowman builders, Yeti sighting or fireworks now. Manual triggers work even if their automatic schedule is disabled.',object({attraction:{type:'string',enum:['train','gift','villagers','yeti','fireworks']},grand:{type:'boolean'},variant:{type:'integer',minimum:0,maximum:4,description:'Optional firework style: peony, willow, chrysanthemum, rings, crown'}},['attraction'])),
 tool('clear_winter_events','Stop all temporary effects without changing saved preferences.',object({}),false,true),
];
type Host={read:()=>SettingsDocument;update:(patch:Partial<Settings>)=>Promise<SettingsDocument>; attractions:Awaited<ReturnType<typeof createAttractions>>};
function strictArgs(value:unknown,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Arguments must be an object.');for(const key of Object.keys(value))if(!keys.includes(key))throw Error(`Unknown argument: ${key}`);return value as Record<string,unknown>;}
function bounded(value:unknown,min:number,max:number,label:string,integer=false){if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max||integer&&!Number.isInteger(value))throw Error(`${label} must be ${integer?'an integer':'a number'} from ${min} to ${max}.`);return value;}
export async function createWinterMcp(host:Host){
 const enabled=process.env.WINTER_MCP_ENABLED==='true';
 const token=enabled?(process.env.WINTER_MCP_TOKEN||(process.env.WINTER_MCP_TOKEN_FILE?await readFile(process.env.WINTER_MCP_TOKEN_FILE,'utf8'):'')).trim():'';
 if(enabled&&token.length<32)throw Error('Enabled MCP requires a token of at least 32 characters.');
 const tokenHash=createHash('sha256').update(token).digest();
 const hosts=new Set((process.env.WINTER_MCP_HOSTS||'localhost,127.0.0.1,[::1]').split(',').map(s=>s.trim().toLowerCase()));
 let portrait:AsciiPortrait|undefined;
 if(enabled&&process.env.WINTER_PORTRAIT_FILE){
  const raw=await readFile(process.env.WINTER_PORTRAIT_FILE,'utf8');if(raw.length>100_000)throw Error('Local portrait file is too large.');
  const p=JSON.parse(raw) as AsciiPortrait;
  if(!Array.isArray(p.lines)||p.lines.length<1||p.lines.length>36||!Array.isArray(p.colors)||p.colors.length!==p.lines.length||p.lines.some((s,j)=>typeof s!=='string'||s.length>72||!/^[ -~]*$/.test(s)||!Array.isArray(p.colors[j])||p.colors[j].length!==s.length||p.colors[j].some(c=>!/^#[0-9a-f]{6}$/i.test(c))))throw Error('Invalid local ASCII portrait.');
  portrait=p;
 }
 const active=host.attractions.events;
 const state=()=>{const doc=host.read(),s=doc.settings;return {revision:doc.revision,settings:{snowPercent:s.snow*100,brightnessPercent:s.brightness,christmasLightsPercent:s.christmasLights*100,animationPercent:s.motion*100,houseLightsPercent:s.houseLights*100,moon:s.moon,scene:s.scene,timeOfDay:s.clock,...Object.fromEntries(Object.keys(attractionProperties).map(key=>[key,s[key as keyof Settings]]))},events:active().map(({portrait,...e})=>e),portraitAvailable:!!portrait}};
 const publish=(kind:WinterEvent['kind'],durationSeconds:number,extra:Partial<WinterEvent>={})=>{const event=host.attractions.publish(kind,durationSeconds,extra);return {event:{...event,portrait:undefined},message:'Scheduled on connected displays.'}};
 async function invoke(name:string,input:unknown){
  const definition=winterTools.find(t=>t.name===name);if(!definition)throw Error(`Unknown tool: ${name}`);
  const schema=definition.inputSchema as ReturnType<typeof object>,args=strictArgs(input??{},Object.keys(schema.properties));
  if(name==='get_winter_state')return state();
  if(name==='clear_winter_events'){host.attractions.clear();return {cleared:true};}
  if(name==='set_winter_settings'){
   if(!Object.keys(args).length)throw Error('Supply at least one setting.');
   const patch:Partial<Settings>={};
   const percentages={snowPercent:['snow',0,200,100],brightnessPercent:['brightness',15,120,1],christmasLightsPercent:['christmasLights',0,200,100],animationPercent:['motion',0,100,100],houseLightsPercent:['houseLights',0,100,100]} as const;
   for(const [key,[field,min,max,divisor]]of Object.entries(percentages))if(key in args)Object.assign(patch,{[field]:bounded(args[key],min,max,key)/divisor});
   if('moon'in args){if(typeof args.moon!=='string'||!['lit','dark','off'].includes(args.moon))throw Error('Moon must be lit, dark or off.');patch.moon=args.moon as Settings['moon'];}
   if('scene'in args){if(typeof args.scene!=='string'||!['alpine','christmas','overlook'].includes(args.scene))throw Error('Unknown scenery.');patch.scene=args.scene as Settings['scene'];}
   if('timeOfDay'in args){const t=args.timeOfDay;if(t==='local')patch.clock='local';else if(typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)){const [h,m]=t.split(':').map(Number);patch.clock=String(h+m/60);}else patch.clock=String(bounded(t,0,24,'timeOfDay'));}
   for(const key of Object.keys(attractionProperties))if(key in args)Object.assign(patch,{[key]:args[key]});
   await host.update(patch);return state();
  }
  if(name==='trigger_winter_attraction'){if(typeof args.attraction!=='string'||!['train','gift','villagers','yeti','fireworks'].includes(args.attraction))throw Error('Unknown attraction.');if('grand' in args&&typeof args.grand!=='boolean')throw Error('grand must be boolean.');const variant='variant'in args?bounded(args.variant,0,4,'variant',true):undefined;return {event:host.attractions.trigger(args.attraction as 'train',args.grand===true,variant)};}
  if(name==='skate_on_lake'){if(host.read().settings.scene!=='overlook')throw Error('Choose overlook scenery first; other scenes do not have this frozen lake.');return publish('skater',bounded(args.durationSeconds??45,10,120,'durationSeconds'),{count:bounded(args.count??host.read().settings.skaterCount,1,25,'count',true)});}
  if(name==='santa_flyby'){const passes=bounded(args.passes??1,1,2,'passes',true);return host.read().settings.giftsEnabled&&passes===1?publish('gift',923):publish('santa',passes*17,{passes});}
  const duration=bounded(args.durationSeconds??25,10,60,'durationSeconds');
  if(name==='fly_ascii_portrait'){if(!portrait)throw Error('No local portrait configured. Mount an ASCII portrait and set WINTER_PORTRAIT_FILE.');return publish('portrait',duration,{portrait});}
  if(typeof args.text!=='string'||args.text.length<1||args.text.length>48||!/^[ -~]+$/.test(args.text))throw Error('Banner text must contain 1–48 printable ASCII characters.');
  return publish('banner',duration,{text:args.text});
 }
 function respond(res:ServerResponse,status:number,value?:unknown){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(value===undefined?undefined:JSON.stringify(value));}
 const allowBrowserRequest=(req:IncomingMessage)=>{try{return hosts.has(new URL(`http://${req.headers.host}`).hostname.toLowerCase())&&(!req.headers.origin||req.headers.origin===`http://${req.headers.host}`||req.headers.origin===`https://${req.headers.host}`);}catch{return false;}};
 return {enabled, connectionToken:()=>token, allowBrowserRequest, info:()=>({enabled,endpoint:enabled?'/mcp':undefined,portraitAvailable:!!portrait}),events:()=>({serverNow:Date.now(),settingsRevision:host.read().revision,events:host.attractions.view()}),
 async handle(req:IncomingMessage,res:ServerResponse){
  if(!enabled){respond(res,404,{error:'MCP is not enabled.'});return;}
  let requestHost:URL;try{requestHost=new URL(`http://${req.headers.host}`);}catch{respond(res,403,{error:'Invalid host.'});return;}
  if(!hosts.has(requestHost.hostname.toLowerCase())){respond(res,403,{error:'Host not allowed.'});return;}
  if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`){respond(res,403,{error:'Origin not allowed.'});return;}
  const auth=req.headers.authorization||'',given=auth.startsWith('Bearer ')?auth.slice(7):'';
  if(!timingSafeEqual(createHash('sha256').update(given).digest(),tokenHash)){res.setHeader('WWW-Authenticate','Bearer realm="winter-local"');respond(res,401,{error:'MCP token required.'});return;}
  if(req.method!=='POST'){res.setHeader('Allow','POST');respond(res,405,{error:'Use POST for this stateless MCP endpoint.'});return;}
  if(!req.headers['content-type']?.startsWith('application/json')){respond(res,415,{error:'Use application/json.'});return;}
  if(!req.headers.accept?.includes('application/json')||!req.headers.accept.includes('text/event-stream')){respond(res,406,{error:'Accept application/json and text/event-stream.'});return;}
  if(req.headers['mcp-protocol-version']&&!['2025-03-26','2025-06-18','2025-11-25'].includes(String(req.headers['mcp-protocol-version']))){respond(res,400,{error:'Unsupported protocol version. Negotiate using initialize.'});return;}
  let message:any;try{let size=0;const chunks:Buffer[]=[];for await(const chunk of req){size+=chunk.length;if(size>16_384){respond(res,413,{error:'MCP request too large.'});return;}chunks.push(chunk);}message=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{respond(res,400,{jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}});return;}
  const fail=(code:number,text:string)=>respond(res,200,{jsonrpc:'2.0',id:message?.id??null,error:{code,message:text}});
  if(!message||Array.isArray(message)||message.jsonrpc!=='2.0'||typeof message.method!=='string'||('id'in message&&typeof message.id!=='string'&&typeof message.id!=='number')){fail(-32600,'Invalid request');return;}
  if(!('id'in message)){if(message.method.startsWith('notifications/'))respond(res,202);else respond(res,400,{error:'A request ID is required.'});return;}
  let result:unknown;
  if(message.method==='initialize'){const requested=message.params?.protocolVersion;result={protocolVersion:['2025-03-26','2025-06-18','2025-11-25'].includes(requested)?requested:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'winter-wonderland-local',version:'1.3.0'},instructions:'Control this private winter display. Settings persist; event effects expire. Use percentages such as 30, 100, 200. No external network or file access tools are exposed.'};}
  else if(message.method==='ping')result={};
  else if(message.method==='tools/list')result={tools:winterTools};
  else if(message.method==='tools/call'){
   if(typeof message.params?.name!=='string'){fail(-32602,'Tool name required');return;}
   try{const data=await invoke(message.params.name,message.params.arguments);result={content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data,isError:false};}catch(error){result={content:[{type:'text',text:(error as Error).message}],isError:true};}
  }else{fail(-32601,'Method not found');return;}
  respond(res,200,{jsonrpc:'2.0',id:message.id,result});
 }};
}
