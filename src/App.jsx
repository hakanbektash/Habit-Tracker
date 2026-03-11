import { useState, useEffect, useCallback, useRef } from "react";

// ─── STORAGE ─────────────────────────────────────────────────────────────────
const KEYS = {
  habits:"tracker:habits", tasks:"tracker:tasks", completions:"tracker:completions",
  categories:"tracker:categories", notes:"tracker:notes", darkMode:"tracker:darkMode",
};
const load = async (key) => { try { const v=localStorage.getItem(key); return v?JSON.parse(v):null; } catch{return null;} };
const save = async (key,val) => { try{localStorage.setItem(key,JSON.stringify(val));}catch{} };

// ─── UTILS ───────────────────────────────────────────────────────────────────
const today = () => new Date().toISOString().slice(0,10);
const fmt = (d) => new Date(d+"T12:00:00").toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"});
const fmtShort = (d) => new Date(d+"T12:00:00").toLocaleDateString("tr-TR",{day:"numeric",month:"short"});
const addDays = (ds,n) => { const d=new Date(ds+"T12:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
const uid = () => Math.random().toString(36).slice(2,9);
const weekday = (d) => new Date(d+"T12:00:00").toLocaleDateString("tr-TR",{weekday:"short"});
const isoWeek = (d) => { const dt=new Date(d+"T12:00:00"); const day=dt.getDay()||7; dt.setDate(dt.getDate()+4-day); const y=dt.getFullYear(); const w1=new Date(y,0,4); return `${y}-W${String(Math.round(((dt-w1)/86400000+w1.getDay()+1)/7)).padStart(2,"0")}`; };

const BASE_CATEGORIES = ["Sağlık","Kariyer","Öğrenme","Kişisel","Diğer"];
const BASE_COLORS = {"Sağlık":"#22c55e","Kariyer":"#3b82f6","Öğrenme":"#f59e0b","Kişisel":"#ec4899","Diğer":"#94a3b8"};
const EXTRA_COLORS = ["#8b5cf6","#06b6d4","#f97316","#14b8a6","#e11d48","#84cc16","#6366f1"];
const catColor = (c,cc) => { if(BASE_COLORS[c])return BASE_COLORS[c]; if(cc){const x=cc.find(y=>y.name===c);if(x)return x.color;} return "#94a3b8"; };

// ─── ATATÜRK SÖZLERI ─────────────────────────────────────────────────────────
const QUOTES = [
  {text:"Hayatta en hakiki mürşit ilimdir.",src:"Atatürk"},
  {text:"Ne mutlu Türk'üm diyene.",src:"Atatürk"},
  {text:"Büyük işler küçük hesaplarla yapılmaz.",src:"Atatürk"},
  {text:"Bir millet sanattan ve sanatçıdan mahrumsa, tam bir hayata sahip olamaz.",src:"Atatürk"},
  {text:"Zafer, zafer benimdir diyebilenindir.",src:"Atatürk"},
  {text:"Çalışmak demek, boşuna yorulmak, terlemek değildir.",src:"Atatürk"},
  {text:"Hayat yolunda, yorgunluk söz konusu olmamalı.",src:"Atatürk"},
  {text:"Okumak neredeyse dua etmek kadar kutsaldır.",src:"Atatürk"},
  {text:"İnsanlara faydalı olmak esastır.",src:"Atatürk"},
  {text:"Medeniyet yolunda başarı, yenileşmeye bağlıdır.",src:"Atatürk"},
  {text:"Uyuyan ve miskin milletler mahvolmaya mahkumdur.",src:"Atatürk"},
  {text:"Beni görmek demek, mutlaka yüzümü görmek değildir.",src:"Atatürk"},
  {text:"Gençlik, istikbalin teminatıdır.",src:"Atatürk"},
  {text:"Bilgi ve şuur yoksa irade de yoktur.",src:"Atatürk"},
  {text:"Söz, düşüncenin ifadesidir.",src:"Atatürk"},
  {text:"Başarı için ilk şart, hedef koymaktır.",src:"Atatürk"},
  {text:"Düşman ne kadar güçlü olursa olsun, azim ve imanla yenilebilir.",src:"Atatürk"},
  {text:"Her fert kendini yalnız vatanın değil, bütün insanlığın iyiliğine adamalıdır.",src:"Atatürk"},
  {text:"Hakiki kurtuluş yalnızca erdem ve bilgide mümkündür.",src:"Atatürk"},
  {text:"Güzel şeyler düşünmek, güzel şeyler yapmak güzel bir hayatın temelidir.",src:"Atatürk"},
  {text:"Küçük hedefler insanı büyütemez.",src:"Marcus Aurelius"},
  {text:"Her gün kendini küçük ama anlamlı bir adım at.",src:"James Clear"},
  {text:"Disiplin özgürlüktür.",src:"Jocko Willink"},
  {text:"Büyük başarılar, küçük günlük adımların toplamıdır.",src:"Aristoteles"},
  {text:"Bugün yapabileceğini yarına bırakma.",src:"Benjamin Franklin"},
  {text:"Bir alışkanlığı kazanmanın en iyi zamanı dündü; ikinci en iyi zaman bugündür.",src:"Çin Atasözü"},
  {text:"Kendinle yarış, başkalarıyla değil.",src:"Marcus Aurelius"},
  {text:"Yavaş fakat kararlı ilerleyen, hızlı fakat istikrarsız olandan önce hedefe ulaşır.",src:"Aristoteles"},
];
const getDailyQuote = () => {
  const d = new Date();
  const idx = (d.getFullYear()*10000 + (d.getMonth()+1)*100 + d.getDate()) % QUOTES.length;
  return QUOTES[idx];
};

// ─── THEME ───────────────────────────────────────────────────────────────────
const LIGHT = {
  bg:"#fafaf9",surface:"#ffffff",border:"#e7e5e4",text:"#1c1917",textMuted:"#a8a29e",textFaint:"#c4bfbc",
  accent:"#1c1917",accentText:"#ffffff",rowBorder:"#f5f5f4",progressBg:"#f0efed",
  inputBorder:"#e7e5e4",navActive:"#1c1917",calHover:"#f5f5f4",
  modalBg:"rgba(28,25,23,0.3)",scrollThumb:"#d6d3d1",
};
const DARK = {
  bg:"#0f0e0d",surface:"#1a1917",border:"#2c2a28",text:"#e8e5e1",textMuted:"#6b6763",textFaint:"#45433f",
  accent:"#e8e5e1",accentText:"#0f0e0d",rowBorder:"#232120",progressBg:"#232120",
  inputBorder:"#2c2a28",navActive:"#e8e5e1",calHover:"#232120",
  modalBg:"rgba(0,0,0,0.55)",scrollThumb:"#3a3835",
};

// ─── ICONS ───────────────────────────────────────────────────────────────────
const Icon = ({name,size=16}) => {
  const p={fill:"none",stroke:"currentColor",strokeLinecap:"round",strokeLinejoin:"round"};
  const icons={
    check:     <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
    plus:      <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    trash:     <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>,
    calendar:  <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    repeat:    <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>,
    fire:      <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
    x:         <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    edit:      <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    note:      <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
    chevLeft:  <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
    chevRight: <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>,
    sun:       <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
    moon:      <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
    drag:      <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><circle cx="9" cy="5" r="1" fill="currentColor"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="19" r="1" fill="currentColor"/><circle cx="15" cy="5" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="19" r="1" fill="currentColor"/></svg>,
    download:  <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    upload:    <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
    warning:   <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    trophy:    <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><polyline points="8 21 12 17 16 21"/><line x1="12" y1="17" x2="12" y2="11"/><path d="M7 4H4v5c0 3.31 2.69 6 6 6h4c3.31 0 6-2.69 6-6V4h-3"/><path d="M7 4h10"/></svg>,
    chart:     <svg width={size} height={size} viewBox="0 0 24 24" {...p} strokeWidth="1.8"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  };
  return icons[name]||null;
};

// ─── ATATÜRK İMZASI ──────────────────────────────────────────────────────────
function AtaturkSignature({dark}) {
  const ink=dark?"rgba(210,200,185,0.6)":"rgba(28,25,23,0.22)";
  const inkB=dark?"rgba(210,200,185,0.8)":"rgba(28,25,23,0.35)";
  const lbl=dark?"rgba(210,200,185,0.28)":"rgba(28,25,23,0.18)";
  return (
    <div style={{position:"fixed",top:14,right:22,pointerEvents:"none",zIndex:49,userSelect:"none"}}>
      <div style={{fontSize:8,letterSpacing:"0.2em",color:lbl,textTransform:"uppercase",textAlign:"right",marginBottom:5,fontFamily:"'Georgia',serif",transition:"color 0.4s"}}>Mustafa Kemal Atatürk</div>
      <svg viewBox="0 0 280 72" width="210" height="54" style={{display:"block",overflow:"visible"}}>
        <path d="M8 68 C8 58 9 44 11 28 C12 17 14 10 15 7" stroke={inkB} strokeWidth="2.4" fill="none" strokeLinecap="round"/>
        <path d="M15 36 C22 30 32 24 44 18 C50 15 55 13 58 12" stroke={inkB} strokeWidth="2" fill="none" strokeLinecap="round"/>
        <path d="M17 40 C25 47 35 54 46 60 C51 63 56 65 60 66" stroke={inkB} strokeWidth="2" fill="none" strokeLinecap="round"/>
        <path d="M60 66 C65 62 72 56 76 50 C79 45 79 40 76 38 C73 36 68 38 66 42 C64 46 66 51 70 53 C75 55 82 52 88 46 C93 40 96 33 96 27" stroke={ink} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M96 27 C99 20 105 16 112 18 C117 20 118 27 115 33 C112 38 106 40 102 38 C98 35 99 29 104 26 C110 23 119 25 127 30 C134 35 138 43 140 50" stroke={ink} strokeWidth="1.65" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M140 50 C141 44 141 36 140 28 C140 22 139 17 139 14" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <path d="M139 50 C142 55 146 60 151 62 C157 64 163 60 166 53 C169 46 168 38 164 34 C161 30 156 30 153 34 C150 38 152 45 158 49 C164 53 172 50 178 43" stroke={ink} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M178 43 C181 36 183 26 182 18 C182 13 181 9 180 7" stroke={ink} strokeWidth="1.45" fill="none" strokeLinecap="round"/>
        <path d="M180 43 C183 50 187 57 192 60 C197 63 202 59 205 52 C207 46 206 38 202 35 C198 32 193 35 192 40 C191 45 194 51 200 53 C207 55 215 50 220 43 C224 36 225 27 222 21" stroke={ink} strokeWidth="1.55" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M222 21 C225 15 229 11 232 14 C235 17 233 25 229 31 C225 37 220 41 217 45 C213 50 212 56 215 62 C218 67 226 68 238 65 C249 62 260 55 270 47 C275 43 278 39 278 36" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M278 36 C279 31 278 27 275 30 C273 33 271 37 270 40" stroke={ink} strokeWidth="1.3" fill="none" strokeLinecap="round"/>
        <path d="M90 24 C96 22 102 21 108 22" stroke={ink} strokeWidth="1.35" fill="none" strokeLinecap="round"/>
        <path d="M173 20 C178 18 184 17 190 18" stroke={ink} strokeWidth="1.35" fill="none" strokeLinecap="round"/>
        <path d="M5 71 C40 69 85 68 130 69 C175 70 220 70 260 68 C268 67 274 66 278 64" stroke={ink} strokeWidth="1.0" fill="none" strokeLinecap="round"/>
        <circle cx="268" cy="57" r="1.8" fill={ink}/>
      </svg>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [view,setView]=useState("today");
  const [habits,setHabits]=useState([]);
  const [tasks,setTasks]=useState({});
  const [completions,setCompletions]=useState({});
  const [customCategories,setCustomCategories]=useState([]);
  const [notes,setNotes]=useState({});
  const [dark,setDark]=useState(false);
  const [loading,setLoading]=useState(true);
  const [selectedDate,setSelectedDate]=useState(today());
  const [analyticsView,setAnalyticsView]=useState("weekly");
  const [celebration,setCelebration]=useState(null); // {type,label}

  const T=dark?DARK:LIGHT;
  const allCategories=[...BASE_CATEGORIES,...customCategories.map(c=>c.name)];

  useEffect(()=>{
    (async()=>{
      const [h,t,c,cats,n,dm]=await Promise.all([load(KEYS.habits),load(KEYS.tasks),load(KEYS.completions),load(KEYS.categories),load(KEYS.notes),load(KEYS.darkMode)]);
      if(h)setHabits(h); if(t)setTasks(t); if(c)setCompletions(c);
      if(cats)setCustomCategories(cats); if(n)setNotes(n); if(dm!==null)setDark(dm);
      setLoading(false);
    })();
  },[]);

  useEffect(()=>{if(!loading)save(KEYS.habits,habits);},[habits,loading]);
  useEffect(()=>{if(!loading)save(KEYS.tasks,tasks);},[tasks,loading]);
  useEffect(()=>{if(!loading)save(KEYS.completions,completions);},[completions,loading]);
  useEffect(()=>{if(!loading)save(KEYS.categories,customCategories);},[customCategories,loading]);
  useEffect(()=>{if(!loading)save(KEYS.notes,notes);},[notes,loading]);
  useEffect(()=>{if(!loading)save(KEYS.darkMode,dark);},[dark,loading]);

  const toggleHabit=useCallback((habitId,date)=>{
    setCompletions(prev=>{
      const key=`${habitId}:${date}`;
      const newVal={...prev,[key]:!prev[key]};
      // Seri kırıldı mı kontrol et
      if(prev[key]===true){
        // tamamlanmış → kaldırılıyor, seri kırılabilir
        let streak=0,d=addDays(date,-1);
        while(newVal[`${habitId}:${d}`]){streak++;d=addDays(d,-1);}
        if(streak>=3){
          const hab=habits.find(h=>h.id===habitId);
          setCelebration({type:"broken",label:`"${hab?.name}" serisi kırıldı! (${streak} gündü)`});
          setTimeout(()=>setCelebration(null),3500);
        }
      }
      return newVal;
    });
  },[habits]);

  const isHabitDone=(habitId,date)=>!!completions[`${habitId}:${date}`];
  const dayTasks=tasks[selectedDate]||[];
  const addTask=(text,category,dueNote)=>{if(!text.trim())return;setTasks(prev=>({...prev,[selectedDate]:[...(prev[selectedDate]||[]),{id:uid(),text:text.trim(),category,done:false,dueNote:dueNote||""}]}));};
  const toggleTask=(id)=>setTasks(prev=>({...prev,[selectedDate]:(prev[selectedDate]||[]).map(t=>t.id===id?{...t,done:!t.done}:t)}));
  const deleteTask=(id)=>setTasks(prev=>({...prev,[selectedDate]:(prev[selectedDate]||[]).filter(t=>t.id!==id)}));
  const saveNote=(date,text)=>setNotes(prev=>({...prev,[date]:text}));

  const getStreak=(habitId)=>{
    let streak=0,d=today();
    while(true){if(!completions[`${habitId}:${d}`]){if(d===today()){d=addDays(d,-1);continue;}break;}streak++;d=addDays(d,-1);}
    return streak;
  };
  const getDayProgress=(date)=>{
    const doneH=habits.filter(h=>completions[`${h.id}:${date}`]).length;
    const dayT=tasks[date]||[];
    const total=habits.length+dayT.length;
    const done=doneH+dayT.filter(t=>t.done).length;
    return{total,done,pct:total===0?0:Math.round((done/total)*100),totalHabits:habits.length,doneHabits:doneH,totalTasks:dayT.length,doneTasks:dayT.filter(t=>t.done).length};
  };

  // Aylık "En İyi Ay" rozeti
  const checkBestMonth=()=>{
    const now=new Date();
    const thisMonth=Array.from({length:now.getDate()},(_,i)=>{
      const d=new Date(now.getFullYear(),now.getMonth(),i+1);
      return d.toISOString().slice(0,10);
    });
    const pcts=thisMonth.map(d=>{const p=getDayProgress(d);return p.total===0?null:p.pct;}).filter(x=>x!==null);
    if(!pcts.length)return null;
    return Math.round(pcts.reduce((a,b)=>a+b,0)/pcts.length);
  };

  // Dışa aktarma
  const exportData=()=>{
    const data={habits,tasks,completions,customCategories,notes,exportedAt:new Date().toISOString()};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download=`gelisim-takibi-yedek-${today()}.json`;a.click();URL.revokeObjectURL(url);
  };
  const importData=(file)=>{
    const reader=new FileReader();
    reader.onload=(e)=>{
      try{
        const d=JSON.parse(e.target.result);
        // State'e set et
        if(d.habits)setHabits(d.habits);
        if(d.tasks)setTasks(d.tasks);
        if(d.completions)setCompletions(d.completions);
        if(d.customCategories)setCustomCategories(d.customCategories);
        if(d.notes)setNotes(d.notes);
        // localStorage'a da direkt yaz (useEffect tetiklenmesini beklemeden)
        if(d.habits)localStorage.setItem(KEYS.habits,JSON.stringify(d.habits));
        if(d.tasks)localStorage.setItem(KEYS.tasks,JSON.stringify(d.tasks));
        if(d.completions)localStorage.setItem(KEYS.completions,JSON.stringify(d.completions));
        if(d.customCategories)localStorage.setItem(KEYS.categories,JSON.stringify(d.customCategories));
        if(d.notes)localStorage.setItem(KEYS.notes,JSON.stringify(d.notes));
        setCelebration({type:"import",label:"Veriler başarıyla yüklendi! ✓"});
        setTimeout(()=>setCelebration(null),3000);
      }catch(err){
        console.error("Import error:",err);
        setCelebration({type:"broken",label:"Dosya okunamadı. Geçerli bir yedek dosyası seçin."});
        setTimeout(()=>setCelebration(null),4000);
      }
    };
    reader.readAsText(file);
  };

  if(loading)return(<div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",fontFamily:"Georgia,serif",color:"#78716c",background:dark?"#0f0e0d":"#fafaf9"}}>Yükleniyor...</div>);

  const sharedProps={T,dark,allCategories,customCategories};
  const quote=getDailyQuote();

  return(
    <div style={{fontFamily:"'Georgia','Times New Roman',serif",background:T.bg,minHeight:"100vh",color:T.text,transition:"background 0.3s,color 0.3s"}}>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        html,body,#root{background:${T.bg};min-height:100vh;transition:background 0.3s;}
        button{cursor:pointer;border:none;background:none;font-family:inherit;}
        input,select,textarea{font-family:inherit;}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-thumb{background:${T.scrollThumb};border-radius:2px;}
        .nav-btn{padding:8px 16px;font-size:13px;letter-spacing:0.04em;transition:all 0.18s;color:${T.textMuted};border-bottom:2px solid transparent;white-space:nowrap;}
        .nav-btn:hover{color:${T.text};}
        .nav-btn.active{color:${T.navActive};border-bottom:2px solid ${T.navActive};}
        .habit-row{display:flex;align-items:center;padding:11px 0;border-bottom:1px solid ${T.rowBorder};}
        .habit-row:last-child{border-bottom:none;}
        .check-btn{width:22px;height:22px;border-radius:50%;border:1.5px solid ${T.border}!important;display:flex;align-items:center;justify-content:center;transition:all 0.2s;flex-shrink:0;}
        .check-btn.done{background:${T.accent}!important;border-color:${T.accent}!important;color:${T.accentText};}
        .check-btn:hover:not(.done){border-color:${T.textMuted}!important;}
        .add-input{border:none;border-bottom:1px solid ${T.inputBorder};background:transparent;padding:8px 0;width:100%;font-size:14px;color:${T.text};outline:none;transition:border-color 0.2s;}
        .add-input::placeholder{color:${T.textFaint};}
        .add-input:focus{border-bottom-color:${T.accent};}
        .pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:100px;font-size:11px;letter-spacing:0.03em;}
        .card{background:${T.surface};border:1px solid ${T.border};border-radius:4px;padding:22px;transition:background 0.3s,border-color 0.3s;}
        .section-title{font-size:10px;letter-spacing:0.12em;color:${T.textMuted};text-transform:uppercase;margin-bottom:16px;display:flex;align-items:center;gap:6px;}
        .modal-overlay{position:fixed;inset:0;background:${T.modalBg};display:flex;align-items:center;justify-content:center;z-index:100;padding:20px;backdrop-filter:blur(3px);animation:backdropIn 0.18s ease;}
        .modal{background:${T.surface};border-radius:6px;padding:30px;width:100%;max-width:420px;box-shadow:0 20px 60px rgba(0,0,0,${dark?0.5:0.12});animation:popupIn 0.22s cubic-bezier(0.34,1.56,0.64,1);border:1px solid ${T.border};}
        .heat-cell{width:26px;height:26px;border-radius:3px;display:flex;align-items:center;justify-content:center;font-size:9px;cursor:default;transition:transform 0.12s;}
        .cal-popup-overlay{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;}
        .cal-popup-backdrop{position:absolute;inset:0;background:${T.modalBg};backdrop-filter:blur(5px);animation:backdropIn 0.2s ease;}
        .cal-popup{position:relative;background:${T.surface};border-radius:8px;padding:28px;width:100%;max-width:460px;max-height:85vh;overflow-y:auto;box-shadow:0 24px 64px rgba(0,0,0,${dark?0.6:0.13});animation:popupIn 0.24s cubic-bezier(0.34,1.56,0.64,1);border:1px solid ${T.border};}
        .cal-day{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;cursor:pointer;position:relative;transition:background 0.15s,color 0.15s,transform 0.12s;user-select:none;}
        .cal-day:hover:not(.empty):not(.today-cell):not(.future){background:${T.calHover};transform:scale(1.08);}
        .cal-day.today-cell{background:${T.accent}!important;color:${T.accentText};}
        .cal-day.has-data::after{content:'';position:absolute;bottom:3px;left:50%;transform:translateX(-50%);width:4px;height:4px;border-radius:50%;background:#22c55e;}
        .cal-day.today-cell.has-data::after{background:${dark?"rgba(15,14,13,0.7)":"rgba(255,255,255,0.7)"};}
        .cal-day.future{cursor:default;color:${T.textFaint};}
        .note-area{width:100%;border:none;border-bottom:1px solid ${T.inputBorder};background:transparent;resize:none;font-size:13px;color:${T.text};outline:none;padding:6px 0;line-height:1.7;transition:border-color 0.2s;}
        .note-area::placeholder{color:${T.textFaint};}
        .note-area:focus{border-bottom-color:${T.accent};}
        select option{background:${T.surface};color:${T.text};}
        .drag-over{border:1.5px dashed ${T.accent}!important;background:${T.progressBg}!important;}
        @keyframes backdropIn{from{opacity:0;}to{opacity:1;}}
        @keyframes popupIn{from{opacity:0;transform:scale(0.93) translateY(10px);}to{opacity:1;transform:scale(1) translateY(0);}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(5px);}to{opacity:1;transform:translateY(0);}}
        .fade-in{animation:fadeIn 0.22s ease;}
        @keyframes slideIn{from{opacity:0;transform:translateX(8px);}to{opacity:1;transform:translateX(0);}}
        .slide-in{animation:slideIn 0.18s ease;}
        @keyframes darkToggle{0%{transform:rotate(0deg) scale(1)}50%{transform:rotate(180deg) scale(1.2)}100%{transform:rotate(360deg) scale(1)}}
        .dark-toggle-icon{animation:darkToggle 0.4s ease;}
        @keyframes celebIn{0%{opacity:0;transform:translateY(30px) scale(0.9);}60%{transform:translateY(-4px) scale(1.03);}100%{opacity:1;transform:translateY(0) scale(1);}}
        @keyframes confetti{0%{transform:translateY(0) rotate(0deg);opacity:1;}100%{transform:translateY(-80px) rotate(720deg);opacity:0;}}
        .bar-hover:hover{opacity:0.85!important;}
      `}</style>

      <AtaturkSignature dark={dark}/>

      {/* ── Kutlama bildirimi ── */}
      {celebration&&(
        <div style={{position:"fixed",bottom:88,left:"50%",transform:"translateX(-50%)",zIndex:999,animation:"celebIn 0.4s cubic-bezier(0.34,1.56,0.64,1)",background:celebration.type==="broken"?"#ef4444":celebration.type==="import"?"#22c55e":"#f59e0b",color:"white",padding:"12px 22px",borderRadius:8,fontSize:13,fontFamily:"Georgia,serif",boxShadow:"0 8px 32px rgba(0,0,0,0.25)",maxWidth:360,textAlign:"center",whiteSpace:"pre-wrap"}}>
          {celebration.type==="best"&&"🏆 "}{celebration.type==="broken"&&"⚠️ "}{celebration.type==="import"&&""}{celebration.label}
        </div>
      )}

      {/* ── Header ── */}
      <div style={{borderBottom:`1px solid ${T.border}`,background:T.surface,position:"sticky",top:0,zIndex:50,transition:"background 0.3s,border-color 0.3s"}}>
        <div style={{maxWidth:760,margin:"0 auto",padding:"0 24px"}}>
          {/* Motivasyon sözü */}
          <div style={{padding:"8px 0 0",borderBottom:`1px solid ${T.rowBorder}`,display:"flex",alignItems:"baseline",gap:8,overflow:"hidden"}}>
            <span style={{fontSize:11,color:T.textFaint,flexShrink:0,letterSpacing:"0.06em"}}>✦</span>
            <span style={{fontSize:11,color:T.textMuted,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1}}>
              {quote.text}
            </span>
            <span style={{fontSize:10,color:T.textFaint,flexShrink:0,letterSpacing:"0.04em"}}>— {quote.src}</span>
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 0 0"}}>
            <div style={{display:"flex",alignItems:"center",gap:14}}>
              <Emblem T={T}/>
              <div>
                <div style={{fontSize:17,letterSpacing:"-0.02em"}}>Gelişim Takibi</div>
                <div style={{fontSize:11,color:T.textMuted,marginTop:1}}>{fmt(today())}</div>
              </div>
            </div>
            <DayProgress progress={getDayProgress(today())} T={T}/>
          </div>
          <nav style={{display:"flex",marginTop:6}}>
            {[["today","Bugün"],["habits","Alışkanlıklar"],["calendar","Takvim"],["analytics","Analiz"],["data","Veri"]].map(([v,l])=>(
              <button key={v} className={`nav-btn ${view===v?"active":""}`} onClick={()=>setView(v)}>{l}</button>
            ))}
          </nav>
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{maxWidth:760,margin:"0 auto",padding:"28px 24px"}} className="fade-in" key={view}>
        {view==="today"&&<TodayView {...sharedProps} habits={habits} dayTasks={dayTasks} selectedDate={selectedDate} setSelectedDate={setSelectedDate} toggleHabit={toggleHabit} isHabitDone={isHabitDone} toggleTask={toggleTask} deleteTask={deleteTask} addTask={addTask} getStreak={getStreak} getDayProgress={getDayProgress} notes={notes} saveNote={saveNote}/>}
        {view==="habits"&&<HabitsView {...sharedProps} habits={habits} setHabits={setHabits} getStreak={getStreak} completions={completions}/>}
        {view==="calendar"&&<CalendarView {...sharedProps} habits={habits} tasks={tasks} completions={completions} notes={notes} saveNote={saveNote} getDayProgress={getDayProgress} isHabitDone={isHabitDone}/>}
        {view==="analytics"&&<AnalyticsView {...sharedProps} habits={habits} tasks={tasks} completions={completions} analyticsView={analyticsView} setAnalyticsView={setAnalyticsView} setCustomCategories={setCustomCategories} getDayProgress={getDayProgress} checkBestMonth={checkBestMonth} setCelebration={setCelebration}/>}
        {view==="data"&&<DataView T={T} dark={dark} exportData={exportData} importData={importData}/>}
      </div>

      {/* ── Dark mode toggle ── */}
      <button onClick={()=>setDark(d=>!d)} title={dark?"Aydınlık moda geç":"Karanlık moda geç"}
        style={{position:"fixed",bottom:24,right:24,zIndex:60,width:46,height:46,borderRadius:"50%",background:T.surface,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",color:T.text,boxShadow:dark?"0 4px 20px rgba(0,0,0,0.5)":"0 4px 20px rgba(0,0,0,0.1)",transition:"background 0.3s,border-color 0.3s,box-shadow 0.3s"}}>
        <span className="dark-toggle-icon" key={String(dark)}><Icon name={dark?"sun":"moon"} size={18}/></span>
      </button>
    </div>
  );
}

// ─── EMBLEM ──────────────────────────────────────────────────────────────────
function Emblem({T}){
  // Dış halka: ince çember
  // İç: köşeli "G" harfi — Gelişim
  // Sağ üst: küçük dolgu yay (ilerleme sembolü)
  return(
    <div style={{width:40,height:40,flexShrink:0}}>
      <svg width={40} height={40} viewBox="0 0 40 40">
        <defs>
          <linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={T.text} stopOpacity="0.9"/>
            <stop offset="100%" stopColor={T.text} stopOpacity="0.4"/>
          </linearGradient>
        </defs>
        {/* Dış ince çember */}
        <circle cx={20} cy={20} r={18} fill="none" stroke={T.text} strokeWidth="0.8" opacity="0.15"/>
        {/* İlerleme yayı — saat 12'den başlayıp %75 dolmuş */}
        <circle cx={20} cy={20} r={18} fill="none" stroke={T.text} strokeWidth="1.5"
          strokeDasharray={`${2*Math.PI*18*0.72} ${2*Math.PI*18*0.28}`}
          strokeDashoffset={2*Math.PI*18*0.25}
          strokeLinecap="round" opacity="0.55"
          style={{transform:"rotate(-90deg)",transformOrigin:"20px 20px"}}/>
        {/* Küçük dolgu nokta — yay sonu */}
        <circle cx={20} cy={2.5} r={1.8} fill={T.text} opacity="0.7"/>
        {/* G harfi — keskin serif stili */}
        <text x={20} y={26}
          textAnchor="middle"
          style={{
            fontSize:18,
            fontFamily:"Georgia,'Times New Roman',serif",
            fontWeight:"400",
            fill:T.text,
            letterSpacing:"-0.02em",
            userSelect:"none",
          }}>G</text>
      </svg>
    </div>
  );
}

// ─── PROGRESS RING ────────────────────────────────────────────────────────────
function DayProgress({progress,T}){
  const r=16,circ=2*Math.PI*r,offset=circ-(progress.pct/100)*circ;
  return(<div style={{display:"flex",alignItems:"center",gap:10}}><div style={{textAlign:"right"}}><div style={{fontSize:18,letterSpacing:"-0.02em"}}>{progress.pct}%</div><div style={{fontSize:10,color:T.textMuted}}>{progress.done}/{progress.total}</div></div><svg width={38} height={38} style={{transform:"rotate(-90deg)"}}><circle cx={19} cy={19} r={r} fill="none" stroke={T.progressBg} strokeWidth={2.5}/><circle cx={19} cy={19} r={r} fill="none" stroke={T.accent} strokeWidth={2.5} strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" style={{transition:"stroke-dashoffset 0.5s ease"}}/></svg></div>);
}

// ─── TODAY VIEW ───────────────────────────────────────────────────────────────
function TodayView({T,habits,dayTasks,allCategories,customCategories,selectedDate,setSelectedDate,toggleHabit,isHabitDone,toggleTask,deleteTask,addTask,getStreak,getDayProgress,notes,saveNote}){
  const [newTask,setNewTask]=useState("");
  const [newCat,setNewCat]=useState("Kişisel");
  const [newDue,setNewDue]=useState("");
  const [noteText,setNoteText]=useState("");
  const isToday=selectedDate===today();
  const progress=getDayProgress(selectedDate);
  useEffect(()=>{setNoteText(notes[selectedDate]||"");},[selectedDate,notes]);
  const handleAddTask=()=>{addTask(newTask,newCat,newDue);setNewTask("");setNewDue("");};
  const btnS={width:28,height:28,border:`1px solid ${T.border}`,borderRadius:3,display:"flex",alignItems:"center",justifyContent:"center",color:T.textMuted};

  return(
    <div style={{display:"flex",flexDirection:"column",gap:26}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <button style={btnS} onClick={()=>setSelectedDate(addDays(selectedDate,-1))}><Icon name="chevLeft" size={14}/></button>
        <span style={{fontSize:14,color:isToday?T.text:T.textMuted,minWidth:160,textAlign:"center"}}>
          {isToday?"Bugün":selectedDate>today()?<span>{fmt(selectedDate)} <span style={{fontSize:11,color:"#f59e0b",letterSpacing:"0.04em"}}>(Planlanan)</span></span>:fmt(selectedDate)}
        </span>
        <button style={{...btnS,color:T.textMuted}} onClick={()=>setSelectedDate(addDays(selectedDate,1))}><Icon name="chevRight" size={14}/></button>
        {!isToday&&<button onClick={()=>setSelectedDate(today())} style={{fontSize:11,color:T.textMuted,border:`1px solid ${T.border}`,borderRadius:3,padding:"4px 10px",letterSpacing:"0.04em"}}>Bugüne dön</button>}
      </div>

      {progress.total>0&&(
        <div style={{display:"flex",flexDirection:"column",gap:5}}>
          <div style={{height:2,background:T.progressBg,borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${progress.pct}%`,background:T.accent,borderRadius:2,transition:"width 0.4s ease"}}/></div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:T.textFaint}}>
            <span>Alışkanlıklar: {progress.doneHabits}/{progress.totalHabits}</span>
            <span>Görevler: {progress.doneTasks}/{progress.totalTasks}</span>
          </div>
        </div>
      )}

      {habits.length>0&&(
        <div className="card">
          <div className="section-title"><Icon name="repeat" size={11}/> Günlük Alışkanlıklar</div>
          {habits.map(habit=>{
            const done=isHabitDone(habit.id,selectedDate);
            const streak=getStreak(habit.id);
            return(
              <div key={habit.id} className="habit-row" style={{opacity:done?0.5:1,transition:"opacity 0.25s"}}>
                <button className={`check-btn ${done?"done":""}`} onClick={()=>toggleHabit(habit.id,selectedDate)}>{done&&<Icon name="check" size={11}/>}</button>
                <div style={{marginLeft:13,flex:1}}>
                  <span style={{fontSize:14,textDecoration:done?"line-through":"none",color:done?T.textMuted:T.text,transition:"all 0.2s"}}>{habit.name}</span>
                  {habit.days&&habit.days.length<7&&<span style={{fontSize:10,color:T.textFaint,marginLeft:8}}>{habit.days.join(", ")}</span>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span className="pill" style={{background:catColor(habit.category,customCategories)+"22",color:catColor(habit.category,customCategories)}}>{habit.category}</span>
                  {streak>1&&<span style={{display:"flex",alignItems:"center",gap:2,fontSize:11,color:"#f59e0b"}}><Icon name="fire" size={11}/>{streak}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="card">
        <div className="section-title"><Icon name="calendar" size={11}/> {isToday?"Bugünün Görevleri":`${fmtShort(selectedDate)} Görevleri`}</div>
        {dayTasks.length===0&&!isToday&&<div style={{fontSize:13,color:T.textMuted,padding:"10px 0"}}>Bu gün için görev eklenmemiş.</div>}
        {dayTasks.map(task=>(
          <div key={task.id} className="habit-row" style={{opacity:task.done?0.45:1,transition:"opacity 0.25s"}}>
            <button className={`check-btn ${task.done?"done":""}`} onClick={()=>toggleTask(task.id)}>{task.done&&<Icon name="check" size={11}/>}</button>
            <div style={{marginLeft:13,flex:1}}>
              <span style={{fontSize:14,textDecoration:task.done?"line-through":"none",color:task.done?T.textMuted:T.text,transition:"all 0.2s"}}>{task.text}</span>
              {task.dueNote&&<div style={{fontSize:11,color:T.textFaint,marginTop:2}}>📌 {task.dueNote}</div>}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <span className="pill" style={{background:catColor(task.category,customCategories)+"22",color:catColor(task.category,customCategories)}}>{task.category}</span>
              {(isToday||selectedDate>today())&&<button onClick={()=>deleteTask(task.id)} style={{color:T.textFaint,padding:2}}><Icon name="trash" size={13}/></button>}
            </div>
          </div>
        ))}
        {(isToday||selectedDate>today())&&(
          <div style={{marginTop:14,display:"flex",flexDirection:"column",gap:8}}>
            <div style={{display:"flex",gap:10,alignItems:"flex-end"}}>
              <input className="add-input" value={newTask} onChange={e=>setNewTask(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleAddTask()} placeholder="Yeni görev ekle..."/>
              <select value={newCat} onChange={e=>setNewCat(e.target.value)} style={{border:"none",borderBottom:`1px solid ${T.inputBorder}`,background:"transparent",fontSize:12,color:T.textMuted,padding:"8px 0",outline:"none",cursor:"pointer",flexShrink:0}}>
                {allCategories.map(c=><option key={c}>{c}</option>)}
              </select>
              <button onClick={handleAddTask} style={{background:T.accent,color:T.accentText,width:30,height:30,borderRadius:3,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Icon name="plus" size={15}/></button>
            </div>
            <input className="add-input" value={newDue} onChange={e=>setNewDue(e.target.value)} placeholder="Hatırlatma notu (isteğe bağlı)..." style={{fontSize:12}}/>
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-title"><Icon name="note" size={11}/> Günlük Not & Yansıma</div>
        <textarea className="note-area" rows={3} value={noteText} onChange={e=>{setNoteText(e.target.value);saveNote(selectedDate,e.target.value);}} placeholder={isToday?"Bugün nasıl geçti? Düşüncelerini yaz...":"Bu güne ait not yok."} readOnly={!isToday&&!noteText}/>
        {noteText&&<div style={{fontSize:10,color:T.textFaint,marginTop:5,textAlign:"right",letterSpacing:"0.06em"}}>OTOMATİK KAYDEDİLDİ</div>}
      </div>
    </div>
  );
}

// ─── CALENDAR VIEW ────────────────────────────────────────────────────────────
function CalendarView({T,dark,habits,tasks,completions,notes,saveNote,getDayProgress,allCategories,customCategories,isHabitDone}){
  const now=new Date();
  const [calYear,setCalYear]=useState(now.getFullYear());
  const [calMonth,setCalMonth]=useState(now.getMonth());
  const [popup,setPopup]=useState(null);
  const firstDayRaw=new Date(calYear,calMonth,1).getDay();
  const firstDayMon=firstDayRaw===0?6:firstDayRaw-1;
  const daysCount=new Date(calYear,calMonth+1,0).getDate();
  const monthName=new Date(calYear,calMonth).toLocaleDateString("tr-TR",{month:"long",year:"numeric"});
  const todayStr=today();
  const isCM=calYear===now.getFullYear()&&calMonth===now.getMonth();
  const prevMonth=()=>{if(calMonth===0){setCalYear(y=>y-1);setCalMonth(11);}else setCalMonth(m=>m-1);};
  const nextMonth=()=>{if(isCM)return;if(calMonth===11){setCalYear(y=>y+1);setCalMonth(0);}else setCalMonth(m=>m+1);};
  const heatBg=(pct)=>{
    if(pct===null)return"transparent";
    if(dark){if(pct===0)return"#3d1a1a";if(pct<40)return"#3d3010";if(pct<70)return"#1a3d2a";return"#0f3320";}
    if(pct===0)return"#fee2e2";if(pct<40)return"#fef3c7";if(pct<70)return"#d1fae5";return"#bbf7d0";
  };
  const cells=[];
  for(let i=0;i<firstDayMon;i++)cells.push(null);
  for(let d=1;d<=daysCount;d++)cells.push(d);
  const btnS={width:30,height:30,border:`1px solid ${T.border}`,borderRadius:3,display:"flex",alignItems:"center",justifyContent:"center",color:T.textMuted};
  return(
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div className="card">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <button style={btnS} onClick={prevMonth}><Icon name="chevLeft" size={14}/></button>
          <div style={{fontSize:14,letterSpacing:"0.02em"}}>{monthName.charAt(0).toUpperCase()+monthName.slice(1)}</div>
          <button style={{...btnS,color:isCM?T.textFaint:T.textMuted,cursor:isCM?"default":"pointer"}} onClick={nextMonth}><Icon name="chevRight" size={14}/></button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4,marginBottom:6}}>
          {["Pt","Sa","Ça","Pe","Cu","Ct","Pz"].map(d=><div key={d} style={{textAlign:"center",fontSize:10,color:T.textMuted,letterSpacing:"0.05em",padding:"4px 0"}}>{d}</div>)}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4}}>
          {cells.map((day,i)=>{
            if(!day)return<div key={`e${i}`}/>;
            const ds=`${calYear}-${String(calMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const isFuture=ds>todayStr,isT2=ds===todayStr;
            const prog=getDayProgress(ds);
            const hasData=prog.total>0||!!notes[ds];
            const bg=isFuture?"transparent":heatBg(prog.total===0?null:prog.pct);
            return(
              <div key={day} style={{display:"flex",justifyContent:"center"}}>
                <div className={`cal-day ${isT2?"today-cell":""} ${hasData&&!isFuture?"has-data":""} ${isFuture?"future":""}`}
                  style={{background:isT2?T.accent:bg,color:isT2?T.accentText:isFuture?T.textFaint:T.text,fontWeight:(!isT2&&!isFuture&&bg!=="transparent")?"600":"400"}}
                  onClick={()=>!isFuture&&setPopup(ds)} title={isFuture?"":`${fmtShort(ds)} — %${prog.pct}`}>
                  {day}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{display:"flex",gap:14,marginTop:18,fontSize:10,color:T.textMuted,alignItems:"center",flexWrap:"wrap"}}>
          {(dark?[["#3d1a1a","0%"],["#3d3010","<40%"],["#1a3d2a","<70%"],["#0f3320","≥70%"]]:[["#fee2e2","0%"],["#fef3c7","<40%"],["#d1fae5","<70%"],["#bbf7d0","≥70%"]]).map(([bg,l])=>(
            <span key={l} style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:10,height:10,background:bg,borderRadius:2,display:"inline-block",border:`1px solid ${T.border}`}}/>{l}</span>
          ))}
          <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:5,height:5,borderRadius:"50%",background:"#22c55e",display:"inline-block"}}/>veri var</span>
        </div>
      </div>
      {popup&&<DayPopup T={T} dark={dark} date={popup} habits={habits} tasks={tasks} completions={completions} notes={notes} saveNote={saveNote} customCategories={customCategories} isHabitDone={isHabitDone} getDayProgress={getDayProgress} onClose={()=>setPopup(null)}/>}
    </div>
  );
}

// ─── DAY POPUP ────────────────────────────────────────────────────────────────
function DayPopup({T,dark,date,habits,tasks,completions,notes,saveNote,customCategories,isHabitDone,getDayProgress,onClose}){
  const [noteText,setNoteText]=useState(notes[date]||"");
  const isT2=date===today();
  const progress=getDayProgress(date);
  const dayTasks=tasks[date]||[];
  const r=22,circ=2*Math.PI*r,offset=circ-(progress.pct/100)*circ;
  return(
    <div className="cal-popup-overlay">
      <div className="cal-popup-backdrop" onClick={onClose}/>
      <div className="cal-popup">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:22}}>
          <div><div style={{fontSize:16,letterSpacing:"-0.01em"}}>{fmt(date)}</div><div style={{fontSize:10,color:T.textMuted,marginTop:3,letterSpacing:"0.08em"}}>{isT2?"BUGÜN":new Date(date+"T12:00:00").toLocaleDateString("tr-TR",{weekday:"long"}).toUpperCase()}</div></div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{textAlign:"right"}}><div style={{fontSize:17,letterSpacing:"-0.02em"}}>{progress.pct}%</div><div style={{fontSize:10,color:T.textMuted}}>{progress.done}/{progress.total}</div></div>
              <svg width={48} height={48} style={{transform:"rotate(-90deg)"}}><circle cx={24} cy={24} r={r} fill="none" stroke={T.progressBg} strokeWidth={3}/><circle cx={24} cy={24} r={r} fill="none" stroke={T.accent} strokeWidth={3} strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" style={{transition:"stroke-dashoffset 0.5s ease"}}/></svg>
            </div>
            <button onClick={onClose} style={{color:T.textMuted,padding:4,marginTop:-18}}><Icon name="x" size={17}/></button>
          </div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:18}}>
          {habits.length>0&&(<div><div style={{fontSize:10,letterSpacing:"0.1em",color:T.textMuted,textTransform:"uppercase",marginBottom:10}}>Alışkanlıklar</div>{habits.map(h=>{const done=isHabitDone(h.id,date);return(<div key={h.id} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 0",borderBottom:`1px solid ${T.rowBorder}`}}><div style={{width:18,height:18,borderRadius:"50%",background:done?T.accent:T.progressBg,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{done&&<Icon name="check" size={10}/>}</div><span style={{fontSize:13,color:done?T.text:T.textMuted,flex:1}}>{h.name}</span><span className="pill" style={{background:catColor(h.category,customCategories)+"20",color:catColor(h.category,customCategories),fontSize:10}}>{h.category}</span></div>);})}</div>)}
          {dayTasks.length>0&&(<div><div style={{fontSize:10,letterSpacing:"0.1em",color:T.textMuted,textTransform:"uppercase",marginBottom:10}}>Görevler</div>{dayTasks.map(t=>(<div key={t.id} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 0",borderBottom:`1px solid ${T.rowBorder}`}}><div style={{width:18,height:18,borderRadius:"50%",background:t.done?T.accent:T.progressBg,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{t.done&&<Icon name="check" size={10}/>}</div><span style={{fontSize:13,flex:1,textDecoration:t.done?"line-through":"none",color:t.done?T.textMuted:T.text}}>{t.text}</span><span className="pill" style={{background:catColor(t.category,customCategories)+"20",color:catColor(t.category,customCategories),fontSize:10}}>{t.category}</span></div>))}</div>)}
          {progress.total===0&&dayTasks.length===0&&(<div style={{textAlign:"center",padding:"16px 0",fontSize:13,color:T.textMuted}}>Bu gün için kayıt bulunmuyor.</div>)}
          <div><div style={{fontSize:10,letterSpacing:"0.1em",color:T.textMuted,textTransform:"uppercase",marginBottom:8}}>Not & Yansıma</div><textarea className="note-area" rows={3} value={noteText} onChange={e=>{setNoteText(e.target.value);saveNote(date,e.target.value);}} placeholder={isT2?"Bugün için not ekle...":"Bu güne ait not yok."} readOnly={!isT2&&!noteText} style={{fontSize:13}}/></div>
        </div>
      </div>
    </div>
  );
}

// ─── HABITS VIEW ──────────────────────────────────────────────────────────────
const DAY_LABELS=["Pt","Sa","Ça","Pe","Cu","Ct","Pz"];
const ALL_DAYS=["Pt","Sa","Ça","Pe","Cu","Ct","Pz"];

function HabitsView({T,habits,setHabits,allCategories,customCategories,getStreak,completions}){
  const [showModal,setShowModal]=useState(false);
  const [editingHabit,setEditingHabit]=useState(null);
  const [form,setForm]=useState({name:"",category:"Sağlık",description:"",days:[...ALL_DAYS]});
  const [dragIdx,setDragIdx]=useState(null);
  const [dragOver,setDragOver]=useState(null);

  const openAdd=()=>{setForm({name:"",category:"Sağlık",description:"",days:[...ALL_DAYS]});setEditingHabit(null);setShowModal(true);};
  const openEdit=(h)=>{setForm({name:h.name,category:h.category,description:h.description||"",days:h.days||[...ALL_DAYS]});setEditingHabit(h);setShowModal(true);};
  const saveHabit=()=>{
    if(!form.name.trim())return;
    if(editingHabit)setHabits(prev=>prev.map(h=>h.id===editingHabit.id?{...h,...form}:h));
    else setHabits(prev=>[...prev,{id:uid(),...form,createdAt:today()}]);
    setShowModal(false);
  };
  const totalDone=(id)=>Object.keys(completions).filter(k=>k.startsWith(`${id}:`)).length;
  const toggleDay=(day)=>setForm(f=>({...f,days:f.days.includes(day)?f.days.filter(d=>d!==day):[...f.days,day]}));

  // Drag & Drop
  const onDragStart=(i)=>setDragIdx(i);
  const onDragEnter=(i)=>setDragOver(i);
  const onDragEnd=()=>{
    if(dragIdx!==null&&dragOver!==null&&dragIdx!==dragOver){
      setHabits(prev=>{const arr=[...prev];const[item]=arr.splice(dragIdx,1);arr.splice(dragOver,0,item);return arr;});
    }
    setDragIdx(null);setDragOver(null);
  };

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
        <div><div style={{fontSize:15}}>Alışkanlıklar</div><div style={{fontSize:11,color:T.textMuted,marginTop:2}}>{habits.length} aktif · sürükleyerek sırala</div></div>
        <button onClick={openAdd} style={{display:"flex",alignItems:"center",gap:6,background:T.accent,color:T.accentText,padding:"8px 16px",borderRadius:3,fontSize:13}}><Icon name="plus" size={13}/> Yeni Alışkanlık</button>
      </div>
      {habits.length===0?(
        <div className="card" style={{textAlign:"center",padding:48}}><div style={{fontSize:30,marginBottom:10}}>🌱</div><div style={{fontSize:13,color:T.textMuted}}>Henüz alışkanlık yok.</div></div>
      ):(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {habits.map((habit,i)=>{
            const streak=getStreak(habit.id),total=totalDone(habit.id);
            const isDragging=dragIdx===i,isOver=dragOver===i&&dragIdx!==i;
            return(
              <div key={habit.id} draggable onDragStart={()=>onDragStart(i)} onDragEnter={()=>onDragEnter(i)} onDragEnd={onDragEnd} onDragOver={e=>e.preventDefault()}
                className={isOver?"drag-over":""}
                style={{display:"flex",alignItems:"center",gap:14,background:T.surface,border:`1px solid ${T.border}`,borderRadius:4,padding:22,opacity:isDragging?0.45:1,transition:"opacity 0.15s,border-color 0.15s,background 0.15s",cursor:"grab"}}>
                <div style={{color:T.textFaint,flexShrink:0,cursor:"grab"}}><Icon name="drag" size={14}/></div>
                <div style={{width:3,alignSelf:"stretch",background:catColor(habit.category,customCategories),borderRadius:2,flexShrink:0}}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,marginBottom:4}}>{habit.name}</div>
                  {habit.description&&<div style={{fontSize:12,color:T.textMuted,marginBottom:6}}>{habit.description}</div>}
                  <div style={{display:"flex",gap:10,fontSize:11,color:T.textMuted,flexWrap:"wrap",alignItems:"center"}}>
                    <span className="pill" style={{background:catColor(habit.category,customCategories)+"22",color:catColor(habit.category,customCategories)}}>{habit.category}</span>
                    <span style={{display:"flex",alignItems:"center",gap:2}}><Icon name="fire" size={11}/> {streak} gün seri</span>
                    <span>{total} toplam</span>
                    {habit.days&&habit.days.length<7&&<span style={{color:T.textFaint}}>· {habit.days.join(" ")}</span>}
                    {habit.createdAt&&<span>· {fmtShort(habit.createdAt)}'dan beri</span>}
                  </div>
                </div>
                <div style={{display:"flex",gap:6}}>
                  <button onClick={()=>openEdit(habit)} style={{color:T.textMuted,padding:6}}><Icon name="edit" size={13}/></button>
                  <button onClick={()=>setHabits(prev=>prev.filter(h=>h.id!==habit.id))} style={{color:T.textFaint,padding:6}}><Icon name="trash" size={13}/></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {showModal&&(
        <div className="modal-overlay" onClick={()=>setShowModal(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
              <div style={{fontSize:15}}>{editingHabit?"Alışkanlık Düzenle":"Yeni Alışkanlık"}</div>
              <button onClick={()=>setShowModal(false)} style={{color:T.textMuted}}><Icon name="x" size={17}/></button>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:18}}>
              <div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:8,textTransform:"uppercase"}}>Alışkanlık Adı</div><input className="add-input" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="ör. Her gün 30 dk egzersiz" autoFocus/></div>
              <div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:8,textTransform:"uppercase"}}>Kategori</div><select value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))} style={{width:"100%",border:"none",borderBottom:`1px solid ${T.inputBorder}`,background:"transparent",padding:"8px 0",fontSize:14,outline:"none",color:T.text,cursor:"pointer"}}>{allCategories.map(c=><option key={c}>{c}</option>)}</select></div>
              <div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:8,textTransform:"uppercase"}}>Hangi Günler?</div><div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{ALL_DAYS.map(d=><button key={d} onClick={()=>toggleDay(d)} style={{padding:"5px 10px",borderRadius:3,fontSize:12,border:`1px solid ${form.days.includes(d)?T.accent:T.border}`,background:form.days.includes(d)?T.accent:"transparent",color:form.days.includes(d)?T.accentText:T.textMuted,transition:"all 0.15s"}}>{d}</button>)}</div></div>
              <div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:8,textTransform:"uppercase"}}>Açıklama (isteğe bağlı)</div><input className="add-input" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="Neden önemli?"/></div>
              <button onClick={saveHabit} style={{background:T.accent,color:T.accentText,padding:"12px",borderRadius:3,fontSize:14,marginTop:6}}>{editingHabit?"Kaydet":"Alışkanlık Ekle"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ANALYTICS VIEW ───────────────────────────────────────────────────────────
function AnalyticsView({T,dark,habits,tasks,completions,analyticsView,setAnalyticsView,allCategories,customCategories,setCustomCategories,getDayProgress,checkBestMonth,setCelebration}){
  const [showCatModal,setShowCatModal]=useState(false);
  const [newCatName,setNewCatName]=useState("");
  const [newCatColor,setNewCatColor]=useState(EXTRA_COLORS[0]);
  const [bestMonthChecked,setBestMonthChecked]=useState(false);

  const last7=Array.from({length:7},(_,i)=>addDays(today(),-6+i));
  const last30=Array.from({length:30},(_,i)=>addDays(today(),-29+i));

  const getDayPct=(date)=>{
    const doneH=habits.filter(h=>completions[`${h.id}:${date}`]).length;
    const dayT=tasks[date]||[];
    const total=habits.length+dayT.length;
    const done=doneH+dayT.filter(t=>t.done).length;
    return total===0?null:Math.round((done/total)*100);
  };
  const heatColor=(pct)=>{if(pct===null)return T.progressBg;if(pct===0)return"#fee2e2";if(pct<40)return"#fef3c7";if(pct<70)return"#d1fae5";return T.accent;};
  const heatTC=(pct)=>pct!==null&&pct>=70?T.accentText:T.textMuted;

  // Haftalık özet — bu haftanın her günü için bar
  const thisWeekStart=addDays(today(),-((new Date(today()+"T12:00:00").getDay()||7)-1));
  const thisWeek=Array.from({length:7},(_,i)=>addDays(thisWeekStart,i)).filter(d=>d<=today());

  const catStats=allCategories.map(cat=>{
    const catH=habits.filter(h=>h.category===cat);
    const catTD=last30.flatMap(d=>(tasks[d]||[]).filter(t=>t.category===cat));
    const doneH=catH.reduce((acc,h)=>acc+last30.filter(d=>completions[`${h.id}:${d}`]).length,0);
    const total=catH.length*30+catTD.length;
    const done=doneH+catTD.filter(t=>t.done).length;
    return{cat,done,total,pct:total===0?0:Math.round((done/total)*100)};
  }).filter(s=>s.total>0);

  const weeklyData=Array.from({length:4},(_,wi)=>{
    const start=addDays(today(),-(3-wi)*7-6);
    const days=Array.from({length:7},(_,di)=>addDays(start,di));
    const pcts=days.map(getDayPct).filter(p=>p!==null);
    return{label:fmtShort(start)+" haftası",avg:pcts.length===0?0:Math.round(pcts.reduce((a,b)=>a+b,0)/pcts.length)};
  });
  const getBestStreak=(habitId)=>{
    const dates=Object.keys(completions).filter(k=>k.startsWith(`${habitId}:`)).map(k=>k.split(":")[1]).sort();
    if(!dates.length)return 0;
    let best=1,cur=1;
    for(let i=1;i<dates.length;i++){const diff=(new Date(dates[i])-new Date(dates[i-1]))/86400000;if(diff===1){cur++;best=Math.max(best,cur);}else cur=1;}
    return best;
  };
  const addCategory=()=>{if(!newCatName.trim()||allCategories.includes(newCatName.trim()))return;setCustomCategories(prev=>[...prev,{name:newCatName.trim(),color:newCatColor}]);setNewCatName("");setShowCatModal(false);};

  // En İyi Ay rozeti kontrolü (bir kez)
  useEffect(()=>{
    if(!bestMonthChecked&&habits.length>0){
      setBestMonthChecked(true);
      const avg=checkBestMonth();
      if(avg!==null&&avg>=75){
        setCelebration({type:"best",label:`Bu ay ortalamanız %${avg} — harika gidiyorsunuz! 🏆`});
        setTimeout(()=>setCelebration(null),5000);
      }
    }
  },[habits,bestMonthChecked]);

  const tabBtn=(v,l)=><button key={v} onClick={()=>setAnalyticsView(v)} style={{padding:"6px 16px",borderRadius:3,fontSize:13,background:analyticsView===v?T.accent:"transparent",color:analyticsView===v?T.accentText:T.textMuted,border:"1px solid",borderColor:analyticsView===v?T.accent:T.border,transition:"all 0.18s"}}>{l}</button>;

  return(
    <div style={{display:"flex",flexDirection:"column",gap:22}}>
      <div style={{display:"flex",gap:6}}>{[["weekly","Haftalık"],["monthly","Aylık"],["categories","Kategoriler"]].map(([v,l])=>tabBtn(v,l))}</div>

      {analyticsView==="weekly"&&(
        <div style={{display:"flex",flexDirection:"column",gap:18}} className="slide-in">
          {/* Bu haftanın bar grafiği */}
          <div className="card">
            <div className="section-title"><Icon name="chart" size={11}/> Bu Hafta — Günlük Tamamlanma</div>
            <div style={{display:"flex",alignItems:"flex-end",gap:8,height:120,paddingBottom:4}}>
              {thisWeek.map(d=>{
                const pct=getDayPct(d)??0;
                const isT=d===today();
                const barH=Math.max(4,Math.round((pct/100)*100));
                return(
                  <div key={d} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                    <div style={{fontSize:10,color:T.textMuted,fontFamily:"monospace"}}>{pct?`%${pct}`:""}</div>
                    <div style={{width:"100%",display:"flex",alignItems:"flex-end",height:100,position:"relative"}}>
                      <div className="bar-hover" style={{width:"100%",height:`${barH}%`,background:isT?T.accent:dark?"#3a3835":"#e7e5e4",borderRadius:"3px 3px 0 0",transition:"height 0.5s ease",opacity:pct===0?0.4:1,border:isT?`1px solid ${T.accent}`:"none"}}/>
                    </div>
                    <div style={{fontSize:10,color:isT?T.text:T.textMuted,fontWeight:isT?"600":"400"}}>{weekday(d)}</div>
                  </div>
                );
              })}
              {/* Boş günler */}
              {Array.from({length:7-thisWeek.length}).map((_,i)=>(
                <div key={`emp${i}`} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                  <div style={{fontSize:10,color:T.textFaint}}>—</div>
                  <div style={{width:"100%",height:100,display:"flex",alignItems:"flex-end"}}><div style={{width:"100%",height:4,background:T.progressBg,borderRadius:"3px 3px 0 0",opacity:0.4}}/></div>
                  <div style={{fontSize:10,color:T.textFaint}}>{DAY_LABELS[thisWeek.length+i]}</div>
                </div>
              ))}
            </div>
            {/* Haftalık özet istatistikler */}
            <div style={{display:"flex",gap:16,marginTop:14,paddingTop:14,borderTop:`1px solid ${T.rowBorder}`}}>
              {(()=>{
                const pcts=thisWeek.map(getDayPct).filter(x=>x!==null);
                const avg=pcts.length?Math.round(pcts.reduce((a,b)=>a+b,0)/pcts.length):0;
                const best=pcts.length?Math.max(...pcts):0;
                return[
                  {l:"Haftalık Ort.",v:`%${avg}`},
                  {l:"En İyi Gün",v:`%${best}`},
                  {l:"Aktif Gün",v:`${pcts.length}/7`},
                ].map(s=><div key={s.l} style={{flex:1,textAlign:"center"}}><div style={{fontSize:16,fontFamily:"monospace",marginBottom:3}}>{s.v}</div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.05em"}}>{s.l}</div></div>);
              })()}
            </div>
          </div>

          <div className="card">
            <div className="section-title">Son 7 Gün — Isı Haritası</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {last7.map(d=>{const pct=getDayPct(d);return(<div key={d} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4}}><div style={{fontSize:10,color:T.textMuted}}>{weekday(d)}</div><div className="heat-cell" style={{background:heatColor(pct),color:heatTC(pct),fontFamily:"monospace"}}>{pct!==null?`${pct}`:"—"}</div><div style={{fontSize:10,color:T.textMuted}}>{new Date(d+"T12:00:00").getDate()}</div></div>);})}
            </div>
          </div>
          <div className="card">
            <div className="section-title">4 Haftalık Ortalama</div>
            {weeklyData.map((wk,i)=>(<div key={i} style={{marginBottom:14}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5}}><span style={{color:T.textMuted}}>{wk.label}</span><span style={{fontFamily:"monospace",color:T.text}}>%{wk.avg}</span></div><div style={{height:3,background:T.progressBg,borderRadius:2}}><div style={{height:"100%",width:`${wk.avg}%`,background:i===3?T.accent:T.border,borderRadius:2,transition:"width 0.6s ease"}}/></div></div>))}
          </div>
          {habits.length>0&&(<div className="card"><div className="section-title">En İyi Seriler</div>{[...habits].sort((a,b)=>getBestStreak(b.id)-getBestStreak(a.id)).map(h=>{const best=getBestStreak(h.id);return(<div key={h.id} style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}><div style={{width:3,height:28,background:catColor(h.category,customCategories),borderRadius:2}}/><div style={{flex:1,fontSize:13}}>{h.name}</div><div style={{display:"flex",alignItems:"center",gap:3,fontSize:13,color:best>=7?"#f59e0b":T.textMuted,fontFamily:"monospace"}}>{best>=7&&<Icon name="fire" size={13}/>} {best} gün</div></div>);})}</div>)}
        </div>
      )}

      {analyticsView==="monthly"&&(
        <div style={{display:"flex",flexDirection:"column",gap:18}} className="slide-in">
          <div className="card">
            <div className="section-title">Son 30 Gün — Günlük İlerleme</div>
            <div style={{display:"flex",gap:3,flexWrap:"wrap"}}>
              {last30.map(d=>{const pct=getDayPct(d);return<div key={d} title={`${fmtShort(d)}: %${pct??"-"}`} style={{width:18,height:18,borderRadius:2,background:heatColor(pct)}}/>;  })}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
            {[
              {label:"Ortalama",value:(()=>{const p=last30.map(getDayPct).filter(x=>x!==null);return p.length?`%${Math.round(p.reduce((a,b)=>a+b,0)/p.length)}`:"—";})()},
              {label:"En İyi Gün",value:(()=>{let best=-1,bd=null;last30.forEach(d=>{const p=getDayPct(d);if(p!==null&&p>best){best=p;bd=d;}});return bd?fmtShort(bd):"—";})()},
              {label:"Aktif Gün",value:`${last30.filter(d=>(getDayPct(d)??0)>0).length}/30`},
            ].map(s=><div key={s.label} className="card" style={{textAlign:"center"}}><div style={{fontSize:17,fontFamily:"monospace",marginBottom:5}}>{s.value}</div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.05em"}}>{s.label}</div></div>)}
          </div>
        </div>
      )}

      {analyticsView==="categories"&&(
        <div style={{display:"flex",flexDirection:"column",gap:18}} className="slide-in">
          <div className="card">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <div className="section-title" style={{margin:0}}>Kategori Bazında (Son 30 Gün)</div>
              <button onClick={()=>setShowCatModal(true)} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:T.textMuted,border:`1px solid ${T.border}`,borderRadius:3,padding:"5px 12px"}}><Icon name="plus" size={12}/> Yeni Kategori</button>
            </div>
            {catStats.length===0?<div style={{fontSize:13,color:T.textMuted}}>Henüz yeterli veri yok.</div>:[...catStats].sort((a,b)=>b.pct-a.pct).map(s=>(
              <div key={s.cat} style={{marginBottom:16}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5,alignItems:"center"}}>
                  <span style={{display:"flex",alignItems:"center",gap:8,fontSize:13}}><span style={{width:8,height:8,borderRadius:"50%",background:catColor(s.cat,customCategories),display:"inline-block"}}/>{s.cat}</span>
                  <span style={{fontSize:12,fontFamily:"monospace",color:T.text}}>%{s.pct} · {s.done}/{s.total}</span>
                </div>
                <div style={{height:4,background:T.progressBg,borderRadius:3}}><div style={{height:"100%",width:`${s.pct}%`,background:catColor(s.cat,customCategories),borderRadius:3,transition:"width 0.6s ease",opacity:0.85}}/></div>
              </div>
            ))}
          </div>
          {customCategories.length>0&&(<div className="card"><div className="section-title">Özel Kategoriler</div>{customCategories.map(cc=>(<div key={cc.name} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderBottom:`1px solid ${T.rowBorder}`}}><span style={{width:10,height:10,borderRadius:"50%",background:cc.color,display:"inline-block",flexShrink:0}}/><span style={{flex:1,fontSize:13}}>{cc.name}</span><button onClick={()=>setCustomCategories(prev=>prev.filter(c=>c.name!==cc.name))} style={{color:T.textFaint,padding:4}}><Icon name="trash" size={13}/></button></div>))}</div>)}
        </div>
      )}

      {showCatModal&&(
        <div className="modal-overlay" onClick={()=>setShowCatModal(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}><div style={{fontSize:15}}>Yeni Kategori</div><button onClick={()=>setShowCatModal(false)} style={{color:T.textMuted}}><Icon name="x" size={17}/></button></div>
            <div style={{display:"flex",flexDirection:"column",gap:20}}>
              <div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:8,textTransform:"uppercase"}}>Kategori Adı</div><input className="add-input" value={newCatName} onChange={e=>setNewCatName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addCategory()} placeholder="ör. Finans, Spor, Aile..." autoFocus/></div>
              <div><div style={{fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:10,textTransform:"uppercase"}}>Renk Seç</div><div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{EXTRA_COLORS.map(c=><button key={c} onClick={()=>setNewCatColor(c)} style={{width:28,height:28,borderRadius:"50%",background:c,border:newCatColor===c?`2.5px solid ${T.text}`:"2.5px solid transparent",outline:newCatColor===c?`2px solid ${T.border}`:"none",transition:"all 0.15s",transform:newCatColor===c?"scale(1.15)":"scale(1)"}}/>)}</div></div>
              <button onClick={addCategory} style={{background:T.accent,color:T.accentText,padding:"12px",borderRadius:3,fontSize:14,marginTop:4}}>Kategori Ekle</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── DATA VIEW ────────────────────────────────────────────────────────────────
function DataView({T,dark,exportData,importData}){
  const fileRef=useRef();
  return(
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <div><div style={{fontSize:15,marginBottom:4}}>Veri Yönetimi</div><div style={{fontSize:12,color:T.textMuted}}>Tüm verilerinizi yedekleyin veya geri yükleyin. Veriler yalnızca bu tarayıcıda saklanır.</div></div>

      <div className="card">
        <div className="section-title"><Icon name="download" size={11}/> Dışa Aktar</div>
        <div style={{fontSize:13,color:T.textMuted,marginBottom:16,lineHeight:1.6}}>Tüm alışkanlık, görev, tamamlanma ve notlarınızı tek bir JSON dosyasına indirin. Farklı cihaza taşımak veya yedek almak için idealdir.</div>
        <button onClick={exportData} style={{display:"flex",alignItems:"center",gap:8,background:T.accent,color:T.accentText,padding:"11px 20px",borderRadius:3,fontSize:13}}>
          <Icon name="download" size={14}/> JSON Olarak İndir
        </button>
      </div>

      <div className="card">
        <div className="section-title"><Icon name="upload" size={11}/> Yedekten Geri Yükle</div>
        <div style={{fontSize:13,color:T.textMuted,marginBottom:12,lineHeight:1.6}}>Daha önce aldığınız JSON yedeğini yükleyin. <span style={{color:"#ef4444",fontWeight:600}}>Mevcut verilerinizin üzerine yazılır.</span></div>
        <input ref={fileRef} type="file" accept=".json" style={{display:"none"}} onChange={e=>{if(e.target.files[0])importData(e.target.files[0]);e.target.value="";}}/>
        <button onClick={()=>fileRef.current.click()} style={{display:"flex",alignItems:"center",gap:8,border:`1px solid ${T.border}`,color:T.text,padding:"11px 20px",borderRadius:3,fontSize:13}}>
          <Icon name="upload" size={14}/> Yedek Dosyası Seç
        </button>
      </div>

      <div className="card" style={{borderColor:dark?"#3d2a0a":"#fde68a",background:dark?"#1f1708":"#fffbeb"}}>
        <div className="section-title" style={{color:"#92400e"}}><Icon name="warning" size={11}/> PWA — Telefona Yükle</div>
        <div style={{fontSize:13,color:dark?"#d97706":"#78350f",lineHeight:1.7}}>
          Bu uygulamayı telefonunuza uygulama olarak eklemek için:<br/>
          <br/>
          <strong>1.</strong> Netlify'a ücretsiz deploy edin (netlify.com → "Deploy manually" → proje klasörünü sürükleyin)<br/>
          <strong>2.</strong> Aldığınız HTTPS linkini telefon tarayıcısında açın<br/>
          <strong>3.</strong> Tarayıcı menüsünden <em>"Ana ekrana ekle"</em> seçin<br/>
          <br/>
          Deploy için klasörde <code style={{background:dark?"#2a1a04":"#fef3c7",padding:"1px 5px",borderRadius:2,fontSize:12}}>vite build</code> komutunu çalıştırın, oluşan <code style={{background:dark?"#2a1a04":"#fef3c7",padding:"1px 5px",borderRadius:2,fontSize:12}}>dist</code> klasörünü Netlify'a yükleyin.
        </div>
      </div>
    </div>
  );
}
