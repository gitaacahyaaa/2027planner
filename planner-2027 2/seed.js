// Data sampel untuk akun DEMO saja (sementara, dihapus otomatis). Akun asli tidak pernah diisi dummy data.
const db=require('./db');
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const off=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)},y=(m,d)=>`2027-${pad(m)}-${pad(d)}`;
module.exports=function seed(uid){
  const ins=(t,o)=>{const k=Object.keys(o);return db.prepare(`INSERT INTO ${t}(user_id,${k}) VALUES(?,${k.map(()=>'?')})`).run(uid,...k.map(x=>o[x])).lastInsertRowid};
  // To-do
  [['Belanja kebutuhan mingguan','Weekly','Personal','Medium','Todo',off(0),'x Daftar belanja\nCek promo\nBayar'],['Kerjakan laporan proyek','Daily','Work','High','In Progress',off(0),'x Outline\nDraft\nRevisi'],['Olahraga 30 menit','Daily','Health','Low','Done',off(0),null],
   ['Bayar tagihan internet','Monthly','Finance','High','Todo',off(3),null],['Rencana liburan 2027','Custom','Personal','Medium','Todo',y(1,10),null],['Review target kuartal 1','Monthly','Work','Medium','Todo',y(1,31),null]]
  .forEach(([title,scope,category,priority,status,due_date,checklist])=>ins('tasks',{title,scope,category,priority,status,due_date,checklist}));
  // Calendar
  [['Meeting tim',off(1),'09:00','10:00','Kerja',30,0],['Makan malam keluarga',off(4),'19:00','21:00','Keluarga',60,1],['Tahun Baru 2027',y(1,1),null,null,'Penting',null,1],['Presentasi proyek',y(1,12),'13:00','14:30','Kerja',15,0],['Ulang tahun sahabat',y(2,14),null,null,'Personal',null,1]]
  .forEach(([title,event_date,start_time,end_time,category,reminder_minutes,important])=>ins('events',{title,event_date,start_time,end_time,category,reminder_minutes,important}));
  // Goals
  [['Lulus semester dengan IPK 3.7','Annual','Academic','Fokus belajar konsisten',y(12,15),55,0],['Tabungan Rp 20 juta','Annual','Financial','Sisihkan 15% tiap bulan',y(12,31),35,0],['Baca 24 buku','Annual','Personal','2 buku per bulan',y(12,31),20,0],['Selesaikan sertifikasi online','Monthly','Career','Kursus 6 modul',y(3,31),100,1]]
  .forEach(([title,period,category,description,target_date,progress,completed])=>ins('goals',{title,period,category,description,target_date,progress,completed}));
  ins('vision_board',{title:'Tinggal di kota impian',caption:'Pindah dan mulai karier baru'});ins('vision_board',{title:'Hidup sehat',caption:'Lari 10K tahun ini'});
  // Habits
  const hs=['Minum 2 liter air','Olahraga','Baca 20 halaman','Meditasi 10 menit'].map((name,i)=>ins('habits',{name,description:['Tiap hari','3x seminggu','Sebelum tidur','Pagi hari'][i]}));
  const seen=new Set();hs.forEach((h,hi)=>{const days=[...Array(21)].map((_,i)=>off(-i)).concat([...Array(15)].map((_,i)=>y(1,i+1)));
    days.forEach((d,i)=>{if((i+hi)%4===3||seen.has(h+d))return;seen.add(h+d);ins('habit_logs',{habit_id:h,log_date:d})})});
  // Money
  [['Income',8000000,'Gaji',y(1,1),'Gaji Januari'],['Expense',1500000,'Makan',y(1,5),'Belanja & makan'],['Expense',450000,'Transport',y(1,8),'Bensin & ojek'],['Expense',350000,'Tagihan',y(1,10),'Internet & listrik'],['Expense',600000,'Hiburan',y(1,18),'Nonton & kopi'],['Income',500000,'Freelance',y(1,22),'Proyek desain'],
   ['Income',8000000,'Gaji',y(2,1),'Gaji Februari'],['Expense',1700000,'Makan',y(2,6),'Makan'],['Expense',900000,'Belanja',y(2,14),'Hadiah'],['Expense',400000,'Transport',y(2,20),'Transport'],['Income',8000000,'Gaji',y(3,1),'Gaji Maret'],['Expense',2100000,'Tagihan',y(3,7),'Kos & tagihan']]
  .forEach(([type,amount,category,tx_date,description])=>ins('transactions',{type,amount,category,tx_date,description}));
  const sg=ins('savings_goals',{name:'Dana darurat',target_amount:10000000,deadline:y(12,31)}),sg2=ins('savings_goals',{name:'Laptop baru',target_amount:15000000,deadline:y(8,1)});
  [[sg,1500000,y(1,2)],[sg,1500000,y(2,2)],[sg2,2000000,y(2,3)]].forEach(([goal_id,amount,entry_date])=>ins('savings_entries',{goal_id,amount,entry_date}));
  [['Headphone',1200000,'Medium','Wanted'],['Sepatu lari',900000,'Low','Bought'],['Kamera mirrorless',9000000,'High','Wanted']].forEach(([name,budget,priority,status])=>ins('wishlist_items',{name,budget,priority,status}));
  // Study
  const sem=ins('semesters',{name:'Semester Genap 2027',start_date:y(1,10),end_date:y(6,20)});
  const cs=[['Basis Data','CS201','Dr. Rina','Senin 08:00-10:00','Lab 2',3],['Statistika','MA210','Pak Budi','Rabu 10:00-12:00','R.301',3],['Pemrograman Web','CS230','Bu Sari','Jumat 13:00-15:00','Lab 1',3]].map(([name,code,lecturer,schedule,room,credits])=>ins('courses',{name,code,semester_id:sem,lecturer,schedule,room,credits}));
  [['Tugas ERD',cs[0],y(1,20),'In Progress'],['Latihan soal distribusi',cs[1],y(1,25),'Todo'],['Landing page',cs[2],y(2,5),'Submitted']].forEach(([title,course_id,due_date,status])=>ins('assignments',{title,course_id,due_date,status}));
  [['UTS Basis Data',cs[0],y(3,10),'09:00','Ruang A'],['UTS Statistika',cs[1],y(3,12),'10:00','Ruang B']].forEach(([title,course_id,exam_date,exam_time,location])=>ins('exams',{title,course_id,exam_date,exam_time,location}));
  [['Quiz 1',cs[0],85],['Tugas 1',cs[1],78],['Quiz 1',cs[2],92],['Quiz 2',cs[0],88]].forEach(([item,course_id,score])=>ins('grades',{item,course_id,score,max_score:100,weight:10}));
  [['Normalisasi',cs[0],off(-1),90],['Distribusi normal',cs[1],off(-3),60],['HTML & CSS',cs[2],off(-5),75]].forEach(([topic,course_id,session_date,minutes])=>ins('study_sessions',{topic,course_id,session_date,minutes}));
  ins('study_notes',{title:'Ringkasan normalisasi',course_id:cs[0],content:'1NF: atomik. 2NF: tanpa dependensi parsial. 3NF: tanpa dependensi transitif.'});
  // Projects
  const p1=ins('projects',{name:'Website portofolio',description:'Bangun portofolio pribadi',category:'Personal',deadline:y(3,1),status:'Active'}),p2=ins('projects',{name:'Belajar fotografi',description:'Latihan 1 foto per hari',category:'Hobi',deadline:y(6,30),status:'Planning'});
  [[p1,'Desain wireframe','Done','High'],[p1,'Bangun halaman utama','Doing','High'],[p1,'Tulis studi kasus','To Do','Medium'],[p1,'Deploy','To Do','Low'],[p2,'Beli lensa 50mm','To Do','Medium'],[p2,'Ikut kelas dasar','Doing','Medium']]
  .forEach(([project_id,title,status,priority])=>ins('project_tasks',{project_id,title,status,priority}));
  ins('project_notes',{project_id:p1,title:'Ide konten',content:'Tampilkan 3 proyek terbaik dengan proses kerja singkat.'});
  // Journal
  [[off(0),'Hari yang produktif','Harian','😄 Senang','Menyelesaikan banyak hal hari ini.','Keluarga sehat dan rumah nyaman.','Besok mulai lebih pagi.'],[off(-1),'Sedikit lelah','Refleksi','😐 Biasa','Banyak rapat, kurang istirahat.','Teman yang mendengarkan.','Perlu atur jadwal tidur.'],[y(1,1),'Awal tahun baru','Free writing','🙂 Baik','Menulis resolusi tahun ini.','Kesempatan baru.','Jalani pelan-pelan.']]
  .forEach(([entry_date,title,category,mood,content,gratitude,reflection])=>ins('journal_entries',{entry_date,title,category,mood,content,gratitude,reflection}));
  // Bucket list
  const bl=ins('bucket_lists',{name:'Impian 2027',description:'Hal-hal yang ingin dicoba tahun ini'});
  [['Naik gunung pertama kali','Experience',0,null],['Liburan ke Jepang','Travel',0,null],['Belajar bermain gitar','Skill',1,y(2,10)],['Coba kelas memasak','Try',0,null],['Menulis blog','Skill',0,null]]
  .forEach(([title,type,completed,completed_date])=>ins('bucket_items',{list_id:bl,title,type,completed,completed_date}));
  // Collections
  [['Atomic Habits','Book','James Clear','In Progress',5],['Laskar Pelangi','Book','Andrea Hirata','Done',4],['Interstellar','Movie','Christopher Nolan','Done',5],['Chilla Lo-fi Mix','Music','Various','Planned',null],['Inspirasi desain minimalis','Inspiration','Pinterest','Planned',null]]
  .forEach(([title,type,creator,status,rating])=>ins('collection_items',{title,type,creator,status,rating}));
  // Memories
  [['Tahun baru bersama keluarga',y(1,1),'Menyambut 2027 dengan penuh syukur.',0],['Sertifikasi selesai',y(1,28),'Akhirnya lulus kursus online!',1],['Piknik akhir pekan',y(2,8),'Hari santai di taman kota.',0],['Lari 5K pertama',y(2,22),'Finish tanpa berhenti.',1]]
  .forEach(([title,memory_date,caption,achievement])=>ins('memories',{title,memory_date,caption,achievement}));
};
