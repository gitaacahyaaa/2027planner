// Sumber tunggal definisi modul & tabel. Tabel DB, API CRUD, validasi, dan form UI semuanya dibaca dari sini.
// Tambah field = tambah satu baris di sini (hapus file data/planner.db atau ALTER TABLE manual jika DB sudah ada).
const T=(n,l,x={})=>({n,t:'text',l,...x}),A=(n,l,x={})=>({n,t:'textarea',l,...x}),D=(n,l,x={})=>({n,t:'date',l,...x}),
TM=(n,l)=>({n,t:'time',l}),N=(n,l,x={})=>({n,t:'number',l,...x}),B=(n,l)=>({n,t:'bool',l}),U=(n,l)=>({n,t:'url',l}),
S=(n,l,o,x={})=>({n,t:'select',l,o,...x}),R=(n,l,ref,x={})=>({n,t:'ref',l,ref,...x}),I=(n,l)=>({n,t:'image',l});
const PRI=['High','Medium','Low'];

// Urutan penting: tabel induk sebelum tabel anak. Field pertama = judul yang tampil di dropdown.
const RESOURCES=[
 // 02 Calendar
 {id:'events',label:'Event',sort:'event_date',cols:['title','event_date','start_time','category','important'],fields:[T('title','Judul',{req:1}),D('event_date','Tanggal',{req:1}),TM('start_time','Mulai'),TM('end_time','Selesai'),T('category','Kategori',{sug:['Personal','Kuliah','Kerja','Keluarga','Penting']}),N('reminder_minutes','Reminder (menit sebelum mulai)',{min:0}),B('important','Tanggal penting'),A('description','Deskripsi')]},
 // 03 To-Do
 {id:'tasks',label:'Tugas',sort:'due_date',done:['status','Done'],cols:['title','scope','priority','status','due_date','checklist'],fields:[T('title','Judul',{req:1}),S('scope','Jenis',['Daily','Weekly','Monthly','Custom']),T('category','Kategori',{sug:['Personal','Study','Work','Health','Finance']}),S('priority','Prioritas',PRI,{d:'Medium'}),S('status','Status',['Todo','In Progress','Done']),D('due_date','Due date'),A('checklist','Checklist (satu item per baris, awali "x " jika selesai)'),A('notes','Catatan')]},
 // 04 Goals
 {id:'goals',label:'Goals',sort:'target_date',done:['completed',1],cols:['title','period','category','target_date','progress','completed'],fields:[T('title','Judul',{req:1}),S('period','Periode',['Annual','Monthly']),T('category','Kategori',{sug:['Personal','Academic','Career','Financial']}),A('description','Deskripsi target'),D('target_date','Deadline'),N('progress','Progress (%)',{min:0,max:100,d:0}),B('completed','Selesai')]},
 {id:'vision_board',label:'Vision Board',cols:['image','title','caption'],fields:[T('title','Judul',{req:1}),I('image_id','Gambar'),A('caption','Caption'),R('goal_id','Terkait goal','goals')]},
 // 05 Habit
 {id:'habits',label:'Daftar Habit',cols:['name','description'],fields:[T('name','Nama habit',{req:1}),T('description','Deskripsi')]},
 {id:'habit_logs',hidden:1,unique:'habit_id,log_date',fields:[R('habit_id','Habit','habits',{req:1}),D('log_date','Tanggal',{req:1})]},
 // 06 Money
 {id:'transactions',label:'Transaksi',sort:'tx_date',dir:'desc',cols:['tx_date','type','category','amount','description'],fields:[S('type','Jenis',['Income','Expense']),N('amount','Jumlah (Rp)',{req:1,min:0}),T('category','Kategori',{sug:['Gaji','Makan','Transport','Belanja','Tagihan','Hiburan','Tabungan']}),D('tx_date','Tanggal',{req:1}),T('description','Keterangan')]},
 {id:'savings_goals',label:'Target Tabungan',fields:[T('name','Nama target',{req:1}),N('target_amount','Target (Rp)',{req:1,min:0}),D('deadline','Deadline'),A('notes','Catatan')]},
 {id:'savings_entries',label:'Setoran Tabungan',sort:'entry_date',dir:'desc',fields:[R('goal_id','Target','savings_goals',{req:1}),N('amount','Jumlah (Rp)',{req:1}),D('entry_date','Tanggal',{req:1}),T('note','Catatan')]},
 {id:'wishlist_items',label:'Wishlist Budget',done:['status','Bought'],fields:[T('name','Barang',{req:1}),N('budget','Budget (Rp)',{min:0}),S('priority','Prioritas',PRI,{d:'Medium'}),S('status','Status',['Wanted','Bought']),U('url','Link')]},
 // 07 Study
 {id:'semesters',label:'Semester',fields:[T('name','Nama semester',{req:1}),D('start_date','Mulai'),D('end_date','Selesai')]},
 {id:'courses',label:'Mata Kuliah',fields:[T('name','Mata kuliah',{req:1}),T('code','Kode'),R('semester_id','Semester','semesters'),T('lecturer','Dosen'),T('schedule','Jadwal (mis. Senin 08:00-10:00)'),T('room','Ruang'),N('credits','SKS',{min:0})]},
 {id:'assignments',label:'Tugas Kuliah',sort:'due_date',done:['status','Submitted'],fields:[T('title','Judul',{req:1}),R('course_id','Mata kuliah','courses'),D('due_date','Deadline'),S('status','Status',['Todo','In Progress','Submitted']),A('notes','Catatan')]},
 {id:'exams',label:'Jadwal Ujian',sort:'exam_date',fields:[T('title','Ujian',{req:1}),R('course_id','Mata kuliah','courses'),D('exam_date','Tanggal',{req:1}),TM('exam_time','Jam'),T('location','Lokasi'),A('notes','Catatan')]},
 {id:'grades',label:'Nilai',fields:[T('item','Komponen (UTS, Quiz…)',{req:1}),R('course_id','Mata kuliah','courses',{req:1}),N('score','Nilai',{req:1,min:0}),N('max_score','Nilai maks',{min:1,d:100}),N('weight','Bobot (%)',{min:0,max:100})]},
 {id:'study_sessions',label:'Sesi Belajar',sort:'session_date',dir:'desc',fields:[T('topic','Topik',{req:1}),R('course_id','Mata kuliah','courses'),D('session_date','Tanggal',{req:1}),N('minutes','Durasi (menit)',{req:1,min:1})]},
 {id:'study_notes',label:'Catatan Belajar',fields:[T('title','Judul',{req:1}),R('course_id','Mata kuliah','courses'),A('content','Isi catatan')]},
 // 08 Projects
 {id:'projects',label:'Proyek',sort:'deadline',fields:[T('name','Nama proyek',{req:1}),A('description','Deskripsi'),T('category','Kategori',{sug:['Personal','Kuliah','Kerja','Bisnis','Hobi']}),D('deadline','Deadline'),S('status','Status',['Planning','Active','On Hold','Completed'])]},
 {id:'project_tasks',label:'Kanban',view:'kanban',done:['status','Done'],fields:[T('title','Tugas',{req:1}),R('project_id','Proyek','projects',{req:1}),S('status','Status',['To Do','Doing','Done']),S('priority','Prioritas',PRI,{d:'Medium'}),D('due_date','Due date')]},
 {id:'project_notes',label:'Catatan Proyek',fields:[T('title','Judul',{req:1}),R('project_id','Proyek','projects',{req:1}),A('content','Isi')]},
 // 09 Journal
 {id:'journal_entries',label:'Jurnal',sort:'entry_date',dir:'desc',cols:['entry_date','title','category','mood'],fields:[D('entry_date','Tanggal',{req:1}),T('title','Judul'),T('category','Kategori',{sug:['Harian','Refleksi','Gratitude','Free writing']}),S('mood','Mood',['😄 Senang','🙂 Baik','😐 Biasa','😔 Sedih','😡 Marah']),A('content','Tulisan bebas'),A('gratitude','Gratitude (hal yang disyukuri)'),A('reflection','Refleksi hari ini')]},
 // 10 Bucket list
 {id:'bucket_lists',label:'Daftar Bucket List',fields:[T('name','Nama daftar',{req:1}),T('description','Deskripsi')]},
 {id:'bucket_items',label:'Bucket Items',done:['completed',1],cols:['title','type','list_id','completed','completed_date'],fields:[T('title','Aktivitas / impian',{req:1}),R('list_id','Daftar','bucket_lists'),S('type','Jenis',['Travel','Skill','Try','Experience','Other']),B('completed','Selesai'),D('completed_date','Tanggal selesai'),A('notes','Catatan')]},
 // 11 Collections
 {id:'collection_items',label:'Koleksi',cols:['title','type','creator','status','rating'],fields:[T('title','Judul',{req:1}),S('type','Jenis',['Book','Movie','Series','Music','Wishlist','Inspiration']),T('creator','Penulis / Sutradara / Artis'),S('status','Status',['Planned','In Progress','Done']),N('rating','Rating (0-5)',{min:0,max:5}),U('url','Link'),A('description','Deskripsi')]},
 // 12 Memories
 {id:'memories',label:'Kenangan',sort:'memory_date',dir:'desc',cols:['image','memory_date','title','achievement'],fields:[T('title','Judul momen',{req:1}),D('memory_date','Tanggal',{req:1}),A('caption','Caption'),B('achievement','Pencapaian pribadi'),I('image_id','Foto')]},
];
for(const r of RESOURCES){
  r.title||=r.fields[0].n;
  r.cols||=r.fields.filter(f=>f.t!=='textarea').slice(0,6).map(f=>f.n);
  r.dateField=r.fields.find(f=>f.t==='date')?.n;
}
// special: tab tambahan khusus (view custom di public/app.js)
const MODULES=[
 {id:'calendar',label:'📅 Calendar',special:['_calendar','Kalender'],res:['events']},
 {id:'todo',label:'✅ To-Do List',res:['tasks']},
 {id:'goals',label:'🎯 2027 Goals',res:['goals','vision_board']},
 {id:'habits',label:'🔁 Habit Tracker',special:['_habits','Tracker'],res:['habits']},
 {id:'money',label:'💰 Money Tracker',special:['_money','Ringkasan'],res:['transactions','savings_goals','savings_entries','wishlist_items']},
 {id:'study',label:'📚 Study Planner',res:['semesters','courses','assignments','exams','grades','study_sessions','study_notes']},
 {id:'projects',label:'🗂️ My Projects',res:['project_tasks','projects','project_notes']},
 {id:'journal',label:'📓 Journal',res:['journal_entries']},
 {id:'bucket',label:'🪣 Bucket List',res:['bucket_items','bucket_lists']},
 {id:'collections',label:'🎬 Collections',res:['collection_items']},
 {id:'memories',label:'📸 Memories',res:['memories']},
];
module.exports={RESOURCES,MODULES};
