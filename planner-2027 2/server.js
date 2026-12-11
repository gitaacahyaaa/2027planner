const express=require('express'),crypto=require('crypto'),bcrypt=require('bcryptjs'),multer=require('multer'),fs=require('fs'),path=require('path');
const db=require('./db'),seed=require('./seed'),{RESOURCES,MODULES}=require('./modules');
const PROD=process.env.NODE_ENV==='production',PORT=process.env.PORT||3000,BASE=process.env.BASE_URL||`http://localhost:${PORT}`;
const UPLOADS=path.resolve(process.env.UPLOAD_DIR||'uploads');
const RES=Object.fromEntries(RESOURCES.map(r=>[r.id,r])),DATE=/^\d{4}-\d{2}-\d{2}$/;
const app=express();if(PROD)app.set('trust proxy',1);
app.use((q,s,n)=>{s.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"});n()});
app.use(express.json({limit:'1mb'}));
const bad=(m,c=400)=>Object.assign(new Error(m),{status:c});
const w=fn=>(q,s,n)=>Promise.resolve(fn(q,s,n)).catch(n);
const h=t=>crypto.createHash('sha256').update(t).digest('hex');
const cookies=q=>Object.fromEntries((q.headers.cookie||'').split(';').map(c=>c.trim().split('=')).filter(a=>a[0]).map(([k,...v])=>[k,decodeURIComponent(v.join('='))]));
const DUMMY=bcrypt.hashSync('dummy-password',11);
const hits=new Map();
const limit=(q,s,n)=>{const t=Date.now(),a=(hits.get(q.ip)||[]).filter(x=>t-x<9e5);if(a.length>=30)return n(bad('Terlalu banyak percobaan, coba lagi nanti',429));a.push(t);hits.set(q.ip,a);n()};

// ---------- sesi ----------
function startSession(res,uid){const t=crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(h(t),uid,Date.now()+30*864e5);
  res.setHeader('Set-Cookie',`sid=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30*86400}${PROD?'; Secure':''}`)}
const auth=(q,s,n)=>{const t=cookies(q).sid;const r=t&&db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').get(h(t),Date.now());
  if(!r)return n(bad('Belum login',401));q.uid=r.user_id;q.sh=h(t);n()};
const checkPw=p=>{if(typeof p!=='string'||p.length<8||p.length>200)throw bad('Password minimal 8 karakter')};

// ---------- autentikasi ----------
app.post('/api/auth/register',limit,w(async(q,s)=>{
  const e=String(q.body.email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(e)||e.length>200)throw bad('Email tidak valid');checkPw(q.body.password);
  if(db.prepare('SELECT 1 FROM users WHERE email=?').get(e))throw bad('Email sudah terdaftar',409);
  const hs=await bcrypt.hash(q.body.password,11);
  const id=db.transaction(()=>{const i=db.prepare('INSERT INTO users(email,password_hash) VALUES(?,?)').run(e,hs).lastInsertRowid;
    db.prepare('INSERT INTO profiles(user_id,name) VALUES(?,?)').run(i,String(q.body.name||'').slice(0,100));return i})();
  startSession(s,id);s.json({ok:true})}));
app.post('/api/auth/login',limit,w(async(q,s)=>{
  const u=db.prepare('SELECT * FROM users WHERE email=?').get(String(q.body.email||'').trim().toLowerCase());
  const ok=await bcrypt.compare(String(q.body.password||''),u?u.password_hash:DUMMY);
  if(!u||!ok)throw bad('Email atau password salah',401);startSession(s,u.id);s.json({ok:true})}));
// Demo: akun sementara berisi data sampel, dihapus otomatis setelah 24 jam
app.post('/api/auth/demo',limit,(q,s)=>{
  const id=db.transaction(()=>{const i=db.prepare("INSERT INTO users(email,password_hash,is_demo) VALUES(?,?,1)").run(`demo-${crypto.randomBytes(6).toString('hex')}@demo.local`,'!demo').lastInsertRowid;
    db.prepare('INSERT INTO profiles(user_id,name) VALUES(?,?)').run(i,'Tamu Demo');seed(i);return i})();
  startSession(s,id);s.json({ok:true})});
function cleanDemo(){try{for(const u of db.prepare("SELECT id FROM users WHERE is_demo=1 AND created_at<datetime('now','-1 day')").all()){
  fs.rmSync(path.join(UPLOADS,String(u.id)),{recursive:true,force:true});db.prepare('DELETE FROM users WHERE id=?').run(u.id)}}catch(e){console.error(e)}}
cleanDemo();setInterval(cleanDemo,36e5).unref();
app.post('/api/auth/logout',(q,s)=>{const t=cookies(q).sid;if(t)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(h(t));
  s.setHeader('Set-Cookie','sid=; HttpOnly; Path=/; Max-Age=0');s.json({ok:true})});
app.post('/api/auth/forgot',limit,(q,s)=>{
  const u=db.prepare('SELECT id FROM users WHERE email=?').get(String(q.body.email||'').trim().toLowerCase());let link;
  if(u){const t=crypto.randomBytes(32).toString('hex');db.prepare('DELETE FROM reset_tokens WHERE user_id=?').run(u.id);
    db.prepare('INSERT INTO reset_tokens VALUES(?,?,?)').run(h(t),u.id,Date.now()+36e5);link=`${BASE}/?reset=${t}`;
    console.log('[RESET PASSWORD] kirim link ini via email (belum ada SMTP):',link)}
  s.json({ok:true,message:'Jika email terdaftar, link reset telah dibuat.',devLink:PROD?undefined:link})});
app.post('/api/auth/reset',limit,w(async(q,s)=>{checkPw(q.body.password);
  const t=db.prepare('SELECT * FROM reset_tokens WHERE token_hash=? AND expires_at>?').get(h(String(q.body.token||'')),Date.now());
  if(!t)throw bad('Link reset tidak valid atau kedaluwarsa');
  const hs=await bcrypt.hash(q.body.password,11);
  db.transaction(()=>{db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hs,t.user_id);
    db.prepare('DELETE FROM reset_tokens WHERE user_id=?').run(t.user_id);db.prepare('DELETE FROM sessions WHERE user_id=?').run(t.user_id)})();
  s.json({ok:true})}));
app.get('/api/meta',(q,s)=>s.json({modules:MODULES,resources:RESOURCES}));

// ---------- profil ----------
app.get('/api/me',auth,(q,s)=>s.json(db.prepare('SELECT u.email,u.is_demo,p.name,p.bio,p.birthday FROM users u LEFT JOIN profiles p ON p.user_id=u.id WHERE u.id=?').get(q.uid)));
app.put('/api/me',auth,(q,s)=>{const b=q.body,bd=b.birthday||null;if(bd&&!DATE.test(bd))throw bad('Tanggal lahir tidak valid');
  db.prepare('UPDATE profiles SET name=?,bio=?,birthday=? WHERE user_id=?').run(String(b.name||'').slice(0,100),String(b.bio||'').slice(0,1000),bd,q.uid);s.json({ok:true})});
app.post('/api/me/password',auth,w(async(q,s)=>{if(db.prepare('SELECT is_demo FROM users WHERE id=?').get(q.uid).is_demo)throw bad('Tidak tersedia di mode demo',403);checkPw(q.body.password);
  const u=db.prepare('SELECT password_hash FROM users WHERE id=?').get(q.uid);
  if(!await bcrypt.compare(String(q.body.current||''),u.password_hash))throw bad('Password saat ini salah');
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(await bcrypt.hash(q.body.password,11),q.uid);
  db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').run(q.uid,q.sh);s.json({ok:true})}));

// ---------- CRUD generik (semua modul) ----------
const getRes=id=>RES[id]||(()=>{throw bad('Resource tidak ditemukan',404)})();
function clean(r,body,uid){
  const o={};
  for(const f of r.fields){let v=body[f.n];
    if(f.t==='bool'){o[f.n]=v?1:0;continue}
    if(v===undefined||v===null||v===''){
      if(f.req)throw bad(`${f.l} wajib diisi`);
      o[f.n]=f.t==='select'?(f.d??f.o[0]):f.t==='number'&&f.d!==undefined?f.d:null;continue}
    switch(f.t){
      case 'text':case 'textarea':case 'url':v=String(v).trim();
        if(v.length>(f.t==='textarea'?10000:500))throw bad(`${f.l} terlalu panjang`);
        if(f.t==='url'&&!/^https?:\/\//i.test(v))throw bad(`${f.l} harus diawali http:// atau https://`);break;
      case 'number':v=Number(v);if(!Number.isFinite(v))throw bad(`${f.l} harus angka`);
        if(f.min!==undefined&&v<f.min)throw bad(`${f.l} minimal ${f.min}`);if(f.max!==undefined&&v>f.max)throw bad(`${f.l} maksimal ${f.max}`);break;
      case 'date':if(!DATE.test(v)||isNaN(Date.parse(v)))throw bad(`${f.l} tidak valid`);break;
      case 'time':if(!/^\d{2}:\d{2}$/.test(v))throw bad(`${f.l} tidak valid`);break;
      case 'select':if(!f.o.includes(v))throw bad(`${f.l} tidak valid`);break;
      case 'ref':case 'image':v=Number(v);
        if(!db.prepare(`SELECT 1 FROM ${f.t==='ref'?f.ref:'uploaded_images'} WHERE id=? AND user_id=?`).get(v,uid))throw bad(`${f.l} tidak valid`);break;
    }
    o[f.n]=v}
  return o}
app.get('/api/r/:res',auth,(q,s)=>{const r=getRes(q.params.res),p=[q.uid];let sql=`SELECT * FROM ${r.id} WHERE user_id=?`;
  const tf=r.fields.filter(f=>f.t==='text'||f.t==='textarea');
  if(q.query.q&&tf.length){sql+=' AND ('+tf.map(f=>`${f.n} LIKE ?`).join(' OR ')+')';tf.forEach(()=>p.push(`%${q.query.q}%`))}
  for(const f of r.fields)if(['select','ref','bool'].includes(f.t)&&q.query[f.n]!==undefined&&q.query[f.n]!==''){sql+=` AND ${f.n}=?`;p.push(q.query[f.n])}
  if(r.dateField){if(DATE.test(q.query.from||'')){sql+=` AND ${r.dateField}>=?`;p.push(q.query.from)}if(DATE.test(q.query.to||'')){sql+=` AND ${r.dateField}<=?`;p.push(q.query.to)}}
  const sf=r.fields.some(f=>f.n===q.query.sort)?q.query.sort:(r.sort||'id');
  sql+=` ORDER BY ${sf} ${q.query.dir==='desc'?'DESC':'ASC'}, id DESC LIMIT 5000`;s.json(db.prepare(sql).all(...p))});
app.post('/api/r/:res',auth,(q,s)=>{const r=getRes(q.params.res),o=clean(r,q.body,q.uid),k=Object.keys(o);
  try{const id=db.prepare(`INSERT INTO ${r.id}(user_id,${k}) VALUES(?,${k.map(()=>'?')})`).run(q.uid,...k.map(x=>o[x])).lastInsertRowid;
    s.json(db.prepare(`SELECT * FROM ${r.id} WHERE id=?`).get(id))}
  catch(e){if(/UNIQUE/.test(e.message))throw bad('Data sudah ada',409);throw e}});
app.put('/api/r/:res/:id',auth,(q,s)=>{const r=getRes(q.params.res),o=clean(r,q.body,q.uid),k=Object.keys(o);
  const n=db.prepare(`UPDATE ${r.id} SET ${k.map(x=>x+'=?')},updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?`).run(...k.map(x=>o[x]),q.params.id,q.uid).changes;
  if(!n)throw bad('Data tidak ditemukan',404);s.json(db.prepare(`SELECT * FROM ${r.id} WHERE id=?`).get(q.params.id))});
app.delete('/api/r/:res/:id',auth,(q,s)=>{const r=getRes(q.params.res),row=db.prepare(`SELECT * FROM ${r.id} WHERE id=? AND user_id=?`).get(q.params.id,q.uid);
  if(!row)throw bad('Data tidak ditemukan',404);db.prepare(`DELETE FROM ${r.id} WHERE id=?`).run(row.id);
  for(const f of r.fields)if(f.t==='image'&&row[f.n])dropImage(row[f.n],q.uid);s.json({ok:true})});
app.post('/api/habits/:id/toggle',auth,(q,s)=>{const d=q.body.date;if(!DATE.test(d||''))throw bad('Tanggal tidak valid');
  if(!db.prepare('SELECT 1 FROM habits WHERE id=? AND user_id=?').get(q.params.id,q.uid))throw bad('Habit tidak ditemukan',404);
  const e=db.prepare('SELECT id FROM habit_logs WHERE habit_id=? AND log_date=? AND user_id=?').get(q.params.id,d,q.uid);
  if(e)db.prepare('DELETE FROM habit_logs WHERE id=?').run(e.id);else db.prepare('INSERT INTO habit_logs(user_id,habit_id,log_date) VALUES(?,?,?)').run(q.uid,q.params.id,d);
  s.json({done:!e})});

// ---------- upload foto ----------
const EXT={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','image/gif':'.gif'};
const up=multer({limits:{fileSize:8*1024*1024},fileFilter:(q,f,cb)=>EXT[f.mimetype]?cb(null,true):cb(bad('Hanya JPG, PNG, WEBP, GIF')),
  storage:multer.diskStorage({destination:(q,f,cb)=>{const d=path.join(UPLOADS,String(q.uid));fs.mkdirSync(d,{recursive:true});cb(null,d)},
    filename:(q,f,cb)=>cb(null,crypto.randomBytes(16).toString('hex')+EXT[f.mimetype])})});
app.post('/api/upload',auth,up.single('file'),(q,s)=>{if(!q.file)throw bad('File tidak ada');
  const id=db.prepare('INSERT INTO uploaded_images(user_id,path,mime,original_name) VALUES(?,?,?,?)').run(q.uid,q.file.path,q.file.mimetype,q.file.originalname.slice(0,200)).lastInsertRowid;s.json({id})});
app.get('/api/files/:id',auth,(q,s)=>{const i=db.prepare('SELECT * FROM uploaded_images WHERE id=? AND user_id=?').get(q.params.id,q.uid);
  if(!i||!fs.existsSync(i.path))throw bad('File tidak ditemukan',404);s.set('Cache-Control','private, max-age=3600');s.type(i.mime).sendFile(path.resolve(i.path))});
function dropImage(id,uid){const i=db.prepare('SELECT * FROM uploaded_images WHERE id=? AND user_id=?').get(id,uid);
  if(i){db.prepare('DELETE FROM uploaded_images WHERE id=?').run(id);fs.unlink(i.path,()=>{})}}

// ---------- dashboard ----------
app.get('/api/dashboard',auth,(q,s)=>{const u=q.uid,t=String(q.query.today);if(!DATE.test(t))throw bad('today tidak valid');
  const all=(sql,...p)=>db.prepare(sql).all(...p);
  s.json({
    today:all(`SELECT * FROM tasks WHERE user_id=? AND due_date=? ORDER BY status='Done',priority`,u,t),
    upcoming:all("SELECT * FROM events WHERE user_id=? AND event_date>=? AND event_date<=date(?, '+14 day') ORDER BY event_date,start_time LIMIT 8",u,t,t),
    goals:db.prepare('SELECT COUNT(*) total,COALESCE(SUM(completed),0) done,COALESCE(AVG(progress),0) avg FROM goals WHERE user_id=?').get(u),
    habits:all('SELECT h.id,h.name,EXISTS(SELECT 1 FROM habit_logs l WHERE l.habit_id=h.id AND l.log_date=?) done FROM habits h WHERE h.user_id=?',t,u),
    counts:Object.fromEntries(RESOURCES.filter(r=>!r.hidden).map(r=>[r.label,db.prepare(`SELECT COUNT(*) c FROM ${r.id} WHERE user_id=?`).get(u).c]))})});

app.use(express.static(path.join(__dirname,'public')));
app.use('/api',(q,s,n)=>n(bad('Endpoint tidak ditemukan',404)));
app.use((e,q,s,n)=>{if(e.code==='LIMIT_FILE_SIZE')e=bad('Ukuran file maksimal 8 MB');
  if(!e.status)console.error(e);s.status(e.status||500).json({error:e.status?e.message:'Terjadi kesalahan server'})});
app.listen(PORT,()=>console.log(`2027 Planner berjalan di ${BASE}`));
