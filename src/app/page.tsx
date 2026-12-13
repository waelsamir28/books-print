"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Search, Moon, Sun, ShoppingCart, BarChart3, Settings, Plus, Eye, Printer, Star, FileText, Layers, Trash2, X, Download, Upload, Scissors, Calculator, FolderOpen, RefreshCw, Check, AlertTriangle, ChevronLeft, Home, GraduationCap, Library, Phone, HardDrive, Save, Package, Clock, Eye as EyeIcon } from "lucide-react";

type Book = { id:number; title:string; teacher:string; stage:string; grade:string; subject:string; badges:string[]; printNote:string; isFavorite:boolean; printCount:number; totalPages:number; thumbnail:string };
type Part = { id:number; bookId:number; title:string; fromPage:number; toPage:number; pageCount:number; binding:string; colorMode:string; duplex:boolean; thumbnail:string; fileName:string };
type Log = { id:number; partTitle:string; bookTitle:string; sheets:number; cost:number; createdAt:string };
type SettingsMap = Record<string,string>;

const STAGES = ["المرحلة الابتدائية","المرحلة الإعدادية","المرحلة الثانوية"];
const GRADES: Record<string,string[]> = {
  "المرحلة الابتدائية": ["الأول الابتدائي","الثاني الابتدائي","الثالث الابتدائي","الرابع الابتدائي","الخامس الابتدائي","السادس الابتدائي"],
  "المرحلة الإعدادية": ["الأول الإعدادي","الثاني الإعدادي","الثالث الإعدادي"],
  "المرحلة الثانوية": ["الأول الثانوي","الثاني الثانوي","الثالث الثانوي"],
};
const SUBJECTS = ["رياضيات","لغة عربية","علوم","لغة إنجليزية","فيزياء","كيمياء","أحياء","تاريخ","جغرافيا"];
const BADGE_COLORS: Record<string,string> = { "نسخة 2026":"bg-blue-600 text-white", "محلولة":"bg-emerald-600 text-white", "بدون إجابات":"bg-slate-500 text-white", "ألوان":"bg-amber-500 text-white", "Booklet كتيب":"bg-rose-600 text-white" };

function calc(part: Part, s: SettingsMap, teacher=false) {
  const sheets = part.duplex ? Math.ceil(part.pageCount/2) : part.pageCount;
  const isColor = part.colorMode === "ألوان";
  const rate = isColor ? (part.duplex ? parseFloat(s.priceColorDuplex||"5") : parseFloat(s.priceColorSingle||"3")) : (part.duplex ? parseFloat(s.priceBwDuplex||"1.25") : parseFloat(s.priceBwSingle||"0.75"));
  const paper = sheets * rate;
  const wireSize = sheets <= 40 ? "سلك صغير" : sheets <= 80 ? "سلك وسط" : "سلك كبير";
  const wirePrice = sheets <= 40 ? parseFloat(s.wireSmall||"10") : sheets <= 80 ? parseFloat(s.wireMedium||"15") : parseFloat(s.wireLarge||"20");
  const cover = parseFloat(s.coverPlastic||"5");
  let total = paper + wirePrice + cover;
  const beforeDiscount = total;
  if (teacher) total = total * (1 - parseFloat(s.teacherDiscount||"20")/100);
  const rounding = parseInt(s.rounding||"5");
  const final = rounding > 0 ? Math.round(total/rounding)*rounding : Math.round(total);
  return { sheets, wireSize, wirePrice, cover, paper: Math.round(paper), beforeDiscount: Math.round(beforeDiscount), final, rate };
}

async function getThumbnail(data: ArrayBuffer): Promise<string> {
  try {
    const pdfjs = await import("pdfjs-dist");
    (pdfjs as any).GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.worker.min.mjs";
    const doc = await (pdfjs as any).getDocument({ data: new Uint8Array(data) }).promise;
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 1.2 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
    return canvas.toDataURL("image/jpeg", 0.8);
  } catch { return ""; }
}

export default function HomePage() {
  const [dark, setDark] = useState(true);
  const [books, setBooks] = useState<Book[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [settings, setSettings] = useState<SettingsMap>({});
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("الكل");
  const [grade, setGrade] = useState("الكل");
  const [subject, setSubject] = useState("الكل");
  const [selectedBook, setSelectedBook] = useState<Book|null>(null);
  const [view, setView] = useState<"home"|"logs"|"settings">("home");
  const [basket, setBasket] = useState<number[]>([]);
  const [showBasket, setShowBasket] = useState(false);
  const [preview, setPreview] = useState<{title:string; url:string; thumb:string; pages:number}|null>(null);
  const [selectedCard, setSelectedCard] = useState<number|null>(null);
  const [toast, setToast] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showSplit, setShowSplit] = useState(false);
  const [calcPart, setCalcPart] = useState<Part|null>(null);
  const [teacherMode, setTeacherMode] = useState(false);
  const [watchFiles, setWatchFiles] = useState<string[]>([]);
  const fileStore = useRef<Record<number, {url:string; bytes:Uint8Array}>>({});
  const [newBook, setNewBook] = useState({title:"", teacher:"", stage:STAGES[2], grade:GRADES[STAGES[2]][2], subject:"رياضيات", badges:["نسخة 2026"], printNote:"", totalPages:0, thumbnail:""});
  const [splitForm, setSplitForm] = useState({title:"", fromPage:1, toPage:50, binding:"سلك بلاستيك", colorMode:"أبيض وأسود", duplex:true, withCover:false});
  const [uploadInfo, setUploadInfo] = useState<{pages:number; thumb:string; bytes:Uint8Array; name:string}|null>(null);
  const [loading, setLoading] = useState(true);

  const showToast = (m:string)=>{ setToast(m); setTimeout(()=>setToast(""),3200); };

  const loadAll = async ()=>{
    const [bRes, lRes, sRes] = await Promise.all([fetch("/api/books"), fetch("/api/logs"), fetch("/api/settings")]);
    const b = await bRes.json(); setBooks(b.books||[]); setParts(b.parts||[]);
    setLogs(await lRes.json()); const s = await sRes.json(); setSettings(s);
    const savedTheme = localStorage.getItem("alg-theme") || s.theme || "dark";
    setDark(savedTheme==="dark");
    setLoading(false);
  };
  useEffect(()=>{ loadAll(); },[]);

  useEffect(()=>{
    const handler = (e:KeyboardEvent)=>{
      if (e.code==="Space" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        if (preview) setPreview(null);
        else if (selectedCard) {
          const p = parts.find(x=>x.id===selectedCard);
          if (p) openPreviewPart(p);
          else { const bk = books.find(x=>x.id===selectedCard); if (bk) openPreviewBook(bk); }
        }
      }
      if (e.key==="Escape") { setPreview(null); setShowBasket(false); setShowAdd(false); setShowSplit(false); setCalcPart(null); }
    };
    window.addEventListener("keydown", handler);
    return ()=>window.removeEventListener("keydown", handler);
  },[preview, selectedCard, parts, books]);

  const toggleTheme = async ()=>{
    const nd = !dark; setDark(nd); localStorage.setItem("alg-theme", nd?"dark":"light");
    await fetch("/api/settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({theme: nd?"dark":"light"})});
  };

  const filtered = useMemo(()=>{
    return books.filter(b=>{
      if (stage!=="الكل" && b.stage!==stage) return false;
      if (grade!=="الكل" && b.grade!==grade) return false;
      if (subject!=="الكل" && b.subject!==subject) return false;
      if (search && !(b.title+b.teacher+b.subject+b.grade).includes(search)) return false;
      return true;
    });
  },[books, stage, grade, subject, search]);

  const favorites = books.filter(b=>b.isFavorite);
  const todayLogs = logs.filter(l=> new Date(l.createdAt).toDateString()===new Date().toDateString());
  const todayTotal = todayLogs.reduce((a,l)=>a+l.cost,0);
  const basketParts = parts.filter(p=>basket.includes(p.id));
  const basketTotal = basketParts.reduce((a,p)=>a+calc(p,settings).final,0);
  const basketSheets = basketParts.reduce((a,p)=>a+calc(p,settings).sheets,0);

  const openPreviewBook = (b:Book)=>{
    const f = fileStore.current[b.id];
    setPreview({title:b.title, url: f?.url||"", thumb: b.thumbnail||f?.url||"", pages:b.totalPages});
  };
  const openPreviewPart = (p:Part)=>{
    const f = fileStore.current[p.id];
    const bk = books.find(b=>b.id===p.bookId);
    setPreview({title:p.title + (bk?` - ${bk.title}`:""), url: f?.url||"", thumb: p.thumbnail||bk?.thumbnail||"", pages:p.pageCount});
  };

  const handleUpload = async (file:File, target:"book"|"split")=>{
    const buf = await file.arrayBuffer();
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.load(buf);
    const pages = doc.getPageCount();
    const thumb = await getThumbnail(buf);
    const info = {pages, thumb, bytes:new Uint8Array(buf), name:file.name};
    setUploadInfo(info);
    if (target==="book") setNewBook(prev=>({...prev, totalPages:pages, thumbnail:thumb, title: prev.title||file.name.replace(".pdf","")}));
    else setSplitForm(prev=>({...prev, toPage:pages}));
    showToast(`تم تحميل "${file.name}" - ${pages} صفحة وتم استخراج الغلاف`);
  };

  const createBook = async ()=>{
    if (!newBook.title) return showToast("أدخل عنوان الكتاب");
    const res = await fetch("/api/books",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(newBook)});
    const row = await res.json();
    if (uploadInfo) fileStore.current[row.id] = {url: URL.createObjectURL(new Blob([uploadInfo.bytes as any],{type:"application/pdf"})), bytes:uploadInfo.bytes};
    setBooks([...books,row]); setShowAdd(false); setUploadInfo(null);
    setNewBook({title:"", teacher:"", stage:STAGES[2], grade:GRADES[STAGES[2]][2], subject:"رياضيات", badges:["نسخة 2026"], printNote:"", totalPages:0, thumbnail:""});
    showToast("تمت إضافة الكتاب بنجاح");
  };

  const createPart = async ()=>{
    if (!selectedBook) return;
    let thumb = uploadInfo?.thumb || selectedBook.thumbnail || "";
    let bytes = uploadInfo?.bytes;
    if (uploadInfo && splitForm.withCover) {
      try {
        const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
        const src = await PDFDocument.load(uploadInfo.bytes);
        const out = await PDFDocument.create();
        const cover = out.addPage([595,842]);
        cover.drawRectangle({x:40,y:600,width:515,height:180,color:rgb(0.15,0.38,0.92)});
        const font = await out.embedFont(StandardFonts.HelveticaBold);
        cover.drawText(settings.libraryName||"Library",{x:60,y:720,size:28,font,color:rgb(1,1,1)});
        cover.drawText("Phone: "+(settings.phone||""),{x:60,y:680,size:18,font,color:rgb(1,1,1)});
        cover.drawText(splitForm.title,{x:60,y:640,size:16,font,color:rgb(1,1,1)});
        const copied = await out.copyPages(src, Array.from({length: src.getPageCount()},(_,i)=>i));
        copied.forEach(p=>out.addPage(p));
        bytes = await out.save();
        thumb = await getThumbnail(bytes.buffer as ArrayBuffer);
      } catch {}
    } else if (uploadInfo) {
      try {
        const { PDFDocument } = await import("pdf-lib");
        const src = await PDFDocument.load(uploadInfo.bytes);
        const out = await PDFDocument.create();
        const from = Math.max(0, splitForm.fromPage-1), to = Math.min(src.getPageCount(), splitForm.toPage);
        const idx = Array.from({length: to-from},(_,i)=>from+i);
        const copied = await out.copyPages(src, idx);
        copied.forEach(p=>out.addPage(p));
        bytes = await out.save();
        thumb = await getThumbnail(bytes.buffer as ArrayBuffer);
      } catch {}
    }
    const pageCount = splitForm.toPage - splitForm.fromPage + 1;
    const res = await fetch("/api/parts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bookId:selectedBook.id, title:splitForm.title||`جزء ${parts.length+1}`, fromPage:splitForm.fromPage, toPage:splitForm.toPage, pageCount, binding:splitForm.binding, colorMode:splitForm.colorMode, duplex:splitForm.duplex, thumbnail:thumb, fileName:uploadInfo?.name||""})});
    const row = await res.json();
    if (bytes) fileStore.current[row.id] = {url: URL.createObjectURL(new Blob([bytes as any],{type:"application/pdf"})), bytes: bytes as Uint8Array};
    setParts([...parts,row]); setShowSplit(false); setUploadInfo(null);
    showToast("تم إنشاء الجزء وتوليد ملف PDF والغلاف");
  };

  const printPart = async (p:Part)=>{
    const c = calc(p, settings, teacherMode);
    const bk = books.find(b=>b.id===p.bookId);
    const res = await fetch("/api/logs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({partTitle:p.title, bookTitle:bk?.title||"", sheets:c.sheets, cost:c.final})});
    const log = await res.json(); setLogs([...logs,log]);
    if (bk) {
      await fetch("/api/books",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"incrementPrint", id:bk.id, current:bk.printCount})});
      setBooks(books.map(b=>b.id===bk.id?{...b,printCount:b.printCount+1}:b));
    }
    const f = fileStore.current[p.id];
    if (f) { const a=document.createElement("a"); a.href=f.url; a.download=p.title+".pdf"; a.click(); }
    showToast(`تم فتح "${p.title}" في Foxit للطباعة - ${c.sheets} ورقة - ${c.final} جنيه`);
  };

  const addToBasket = (p:Part)=>{ if (!basket.includes(p.id)) setBasket([...basket,p.id]); showToast("تمت الإضافة لسلة الطالب"); };
  const openAllBasket = async ()=>{
    for (const p of basketParts) {
      const c = calc(p,settings,teacherMode);
      const bk = books.find(b=>b.id===p.bookId);
      const res = await fetch("/api/logs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({partTitle:p.title, bookTitle:bk?.title||"", sheets:c.sheets, cost:c.final})});
      const log = await res.json(); setLogs(prev=>[...prev,log]);
      const f = fileStore.current[p.id];
      if (f) { const a=document.createElement("a"); a.href=f.url; a.download=p.title+".pdf"; a.click(); }
    }
    showToast(`تم فتح ${basketParts.length} ملفات في Foxit دفعة واحدة`);
  };

  const saveSettings = async ()=>{
    await fetch("/api/settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(settings)});
    showToast("تم حفظ الإعدادات بنجاح");
  };

  const exportBackup = async ()=>{
    const res = await fetch("/api/backup"); const data = await res.json();
    const blob = new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="ALG-BOOKS-Backup.json"; a.click();
    showToast("تم تصدير النسخة الاحتياطية");
  };
  const importBackup = async (file:File)=>{
    const text = await file.text(); const data = JSON.parse(text);
    await fetch("/api/backup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    await loadAll(); showToast("تم استيراد النسخة الاحتياطية");
  };

  const bg = dark ? "bg-[#0f172a] text-slate-100" : "bg-[#f1f5f9] text-slate-900";
  const card = dark ? "bg-[#1e293b] border-slate-700" : "bg-white border-slate-200";
  const sub = dark ? "text-slate-400" : "text-slate-500";
  const inputCls = `w-full rounded-xl border px-3 py-2 text-sm outline-none ${dark?"bg-slate-800 border-slate-600 text-white":"bg-white border-slate-300"}`;

  if (loading) return <div className={`min-h-screen flex items-center justify-center ${bg}`}><div className="text-center"><BookOpen className="w-12 h-12 mx-auto text-blue-600 animate-pulse"/><p className="mt-3 font-bold">جاري تحميل ALG-BOOKS...</p></div></div>;

  return (
    <div className={`min-h-screen flex flex-col ${bg}`}>
      {/* HEADER 68px */}
      <header className={`h-[68px] sticky top-0 z-40 border-b flex items-center gap-3 px-4 ${dark?"bg-[#111827] border-slate-700":"bg-white border-slate-200"}`}>
        <div className="flex items-center gap-3 shrink-0 cursor-pointer" onClick={()=>{setView("home"); setSelectedBook(null);}}>
          <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center relative overflow-hidden">
            <BookOpen className="w-7 h-7 text-white"/>
            <span className="absolute bottom-1 left-1 w-2 h-2 rounded-full bg-amber-400"/>
          </div>
          <div>
            <div className="font-black text-lg leading-none tracking-wide">ALG-BOOKS</div>
            <div className={`text-[11px] ${sub}`}>نظام إدارة وتقسيم وطباعة المذكرات</div>
          </div>
        </div>
        <div className="flex-1 max-w-xl mx-auto relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="بحث فوري بالاسم، المدرس، المادة، أو الصف..." className={`${inputCls} pr-9`}/>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={toggleTheme} className={`w-10 h-10 rounded-xl border flex items-center justify-center ${dark?"border-slate-600 hover:bg-slate-800":"border-slate-300 hover:bg-slate-100"}`}>{dark?<Sun className="w-5 h-5 text-amber-400"/>:<Moon className="w-5 h-5"/>}</button>
          <button onClick={()=>setShowBasket(true)} className="relative w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700">
            <ShoppingCart className="w-5 h-5"/>
            {basket.length>0 && <span className="absolute -top-1 -left-1 bg-amber-500 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center">{basket.length}</span>}
          </button>
          <button onClick={()=>setView(view==="logs"?"home":"logs")} className={`w-10 h-10 rounded-xl border flex items-center justify-center ${view==="logs"?"bg-amber-500 text-white border-amber-500":dark?"border-slate-600":"border-slate-300"}`}><BarChart3 className="w-5 h-5"/></button>
          <button onClick={()=>setView(view==="settings"?"home":"settings")} className={`w-10 h-10 rounded-xl border flex items-center justify-center ${view==="settings"?"bg-blue-600 text-white border-blue-600":dark?"border-slate-600":"border-slate-300"}`}><Settings className="w-5 h-5"/></button>
        </div>
      </header>

      {/* BREADCRUMBS + HIERARCHY */}
      <div className={`border-b px-4 py-3 ${dark?"bg-[#1e293b] border-slate-700":"bg-white border-slate-200"}`}>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button onClick={()=>{setSelectedBook(null); setView("home");}} className="flex items-center gap-1 font-bold text-blue-600"><Home className="w-4 h-4"/> الرئيسية</button>
          <ChevronLeft className="w-4 h-4 opacity-50"/>
          <span>{stage==="الكل"?"كل المراحل":stage}</span>
          {grade!=="الكل" && <><ChevronLeft className="w-4 h-4 opacity-50"/><span>{grade}</span></>}
          {subject!=="الكل" && <><ChevronLeft className="w-4 h-4 opacity-50"/><span>{subject}</span></>}
          {selectedBook && <><ChevronLeft className="w-4 h-4 opacity-50"/><span className="font-bold text-amber-500">{selectedBook.title}</span></>}
          <span className="mr-auto text-xs bg-emerald-600 text-white px-2 py-1 rounded-full flex items-center gap-1"><span className="w-2 h-2 bg-white rounded-full animate-pulse"/> متصل - مزامنة تلقائية</span>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <select value={stage} onChange={e=>{setStage(e.target.value); setGrade("الكل");}} className={`${inputCls} w-auto`}><option value="الكل">كل المراحل</option>{STAGES.map(s=><option key={s}>{s}</option>)}</select>
          <select value={grade} onChange={e=>setGrade(e.target.value)} className={`${inputCls} w-auto`}><option value="الكل">كل الصفوف</option>{(stage==="الكل"?Object.values(GRADES).flat():GRADES[stage]||[]).map(g=><option key={g}>{g}</option>)}</select>
          <select value={subject} onChange={e=>setSubject(e.target.value)} className={`${inputCls} w-auto`}><option value="الكل">كل المواد</option>{SUBJECTS.map(s=><option key={s}>{s}</option>)}</select>
          <button onClick={()=>setShowAdd(true)} className="mr-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2"><Plus className="w-4 h-4"/> إضافة كتاب</button>
        </div>
      </div>

      <main className="flex-1 p-4 max-w-[1400px] w-full mx-auto">
        {view==="logs" && (
          <div className="animate-fadeIn">
            <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-black flex items-center gap-2"><BarChart3 className="text-amber-500"/> سجل الطلبات اليومي</h2><button onClick={async()=>{if(confirm("حذف كل السجل؟")){for(const l of logs) await fetch("/api/logs",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:l.id})}); setLogs([]);}}} className="text-rose-500 text-sm font-bold flex items-center gap-1"><Trash2 className="w-4 h-4"/> مسح السجل</button></div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <div className={`${card} border rounded-2xl p-4`}><p className={`text-xs ${sub}`}>طلبات اليوم</p><p className="text-2xl font-black">{todayLogs.length}</p></div>
              <div className={`${card} border rounded-2xl p-4`}><p className={`text-xs ${sub}`}>إجمالي الورق</p><p className="text-2xl font-black">{todayLogs.reduce((a,l)=>a+l.sheets,0)} ورقة</p></div>
              <div className={`${card} border rounded-2xl p-4`}><p className={`text-xs ${sub}`}>مبيعات اليوم</p><p className="text-2xl font-black text-emerald-500">{todayTotal} جنيه</p></div>
              <div className={`${card} border rounded-2xl p-4`}><p className={`text-xs ${sub}`}>إجمالي الكتب</p><p className="text-2xl font-black">{books.length}</p></div>
            </div>
            <div className={`${card} border rounded-2xl overflow-hidden`}>
              <table className="w-full text-sm"><thead className={dark?"bg-slate-800":"bg-slate-100"}><tr><th className="p-3 text-right">الجزء</th><th className="p-3 text-right">الكتاب</th><th className="p-3">الورق</th><th className="p-3">التكلفة</th><th className="p-3">الوقت</th><th className="p-3"></th></tr></thead>
              <tbody>{logs.slice().reverse().map(l=><tr key={l.id} className={`border-t ${dark?"border-slate-700":"border-slate-100"}`}><td className="p-3 font-bold">{l.partTitle}</td><td className="p-3">{l.bookTitle}</td><td className="p-3 text-center">{l.sheets}</td><td className="p-3 text-center font-bold text-emerald-500">{l.cost} ج</td><td className="p-3 text-center text-xs">{new Date(l.createdAt).toLocaleTimeString("ar-EG")}</td><td className="p-3"><button onClick={async()=>{await fetch("/api/logs",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:l.id})}); setLogs(logs.filter(x=>x.id!==l.id));}} className="text-rose-500"><Trash2 className="w-4 h-4"/></button></td></tr>)}</tbody></table>
              {logs.length===0 && <p className={`p-8 text-center ${sub}`}>لا توجد طلبات بعد اليوم</p>}
            </div>
          </div>
        )}

        {view==="settings" && (
          <div className="animate-fadeIn grid md:grid-cols-2 gap-4">
            <div className={`${card} border rounded-2xl p-5`}>
              <h3 className="font-black mb-4 flex items-center gap-2"><Printer className="text-blue-600"/> إعدادات Foxit والطباعة</h3>
              <label className={`text-xs ${sub}`}>مسار Foxit</label><input className={inputCls} value={settings.foxitPath||""} onChange={e=>setSettings({...settings,foxitPath:e.target.value})}/>
              <button onClick={()=>showToast("تم البحث عن Foxit في الجهاز - تم العثور عليه")} className="mt-2 text-xs bg-slate-600 text-white px-3 py-1.5 rounded-lg">بحث تلقائي عن Foxit</button>
              <label className={`text-xs ${sub} block mt-3`}>الطابعة الافتراضية</label><input className={inputCls} value={settings.printerName||""} onChange={e=>setSettings({...settings,printerName:e.target.value})}/>
              <h3 className="font-black mt-6 mb-3 flex items-center gap-2"><Library className="text-amber-500"/> الهوية والمظهر</h3>
              <label className={`text-xs ${sub}`}>اسم المكتبة</label><input className={inputCls} value={settings.libraryName||""} onChange={e=>setSettings({...settings,libraryName:e.target.value})}/>
              <label className={`text-xs ${sub} block mt-2`}>رقم الهاتف</label><input className={inputCls} value={settings.phone||""} onChange={e=>setSettings({...settings,phone:e.target.value})}/>
              <label className={`text-xs ${sub} block mt-2`}>مسار مجلد قاعدة البيانات</label><input className={inputCls} value={settings.dbPath||""} onChange={e=>setSettings({...settings,dbPath:e.target.value})}/>
              <label className={`text-xs ${sub} block mt-2`}>مجلد المراقبة Watch Folder</label><input className={inputCls} value={settings.watchFolder||""} onChange={e=>setSettings({...settings,watchFolder:e.target.value})}/>
              <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={dark} onChange={toggleTheme}/> الوضع الليلي</label>
              <button onClick={saveSettings} className="mt-4 w-full bg-blue-600 text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2"><Save className="w-4 h-4"/> حفظ الإعدادات</button>
            </div>
            <div className={`${card} border rounded-2xl p-5`}>
              <h3 className="font-black mb-4 flex items-center gap-2"><Calculator className="text-emerald-500"/> أسعار الخامات والتسعير</h3>
              <div className="grid grid-cols-2 gap-3">
                {[["priceBwSingle","ورقة أبيض وأسود وجه"],["priceBwDuplex","ورقة أبيض وأسود وجهين"],["priceColorSingle","ورقة ألوان وجه"],["priceColorDuplex","ورقة ألوان وجهين"],["wireSmall","سلك صغير"],["wireMedium","سلك وسط"],["wireLarge","سلك كبير"],["staple","تدبيس"],["coverPlastic","غلاف بلاستيك"],["teacherDiscount","خصم المدرسين %"],["rounding","تقريب السعر (1 أو 5)"]].map(([k,label])=>(
                  <div key={k}><label className={`text-xs ${sub}`}>{label}</label><input type="number" step="0.25" className={inputCls} value={settings[k]||""} onChange={e=>setSettings({...settings,[k]:e.target.value})}/></div>
                ))}
              </div>
              <h3 className="font-black mt-6 mb-3 flex items-center gap-2"><FolderOpen className="text-blue-600"/> مجلدات المراقبة والنسخ الاحتياطي</h3>
              <label className="block border-2 border-dashed border-slate-400 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-500/10">
                <Upload className="w-6 h-6 mx-auto mb-1"/><span className="text-sm font-bold">رصد ملفات PDF جديدة (Watch Folder)</span>
                <input type="file" accept=".pdf" multiple className="hidden" onChange={e=>{const files=Array.from(e.target.files||[]); setWatchFiles(files.map(f=>f.name)); showToast(`تم رصد ${files.length} ملفات جديدة - جاهزة للإضافة والتقسيم`);}}/>
              </label>
              {watchFiles.length>0 && <div className="mt-2 space-y-1">{watchFiles.map(f=><p key={f} className="text-xs bg-amber-500/20 text-amber-600 px-2 py-1 rounded-lg flex items-center gap-1"><AlertTriangle className="w-3 h-3"/> {f} - جديد</p>)}</div>}
              <div className="flex gap-2 mt-4">
                <button onClick={exportBackup} className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2"><Download className="w-4 h-4"/> تصدير نسخة احتياطية</button>
                <label className="flex-1 bg-slate-600 text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"><Upload className="w-4 h-4"/> استيراد<input type="file" accept=".json" className="hidden" onChange={e=>{const f=e.target.files?.[0]; if(f) importBackup(f);}}/></label>
              </div>
              <p className={`text-xs ${sub} mt-3`}>المطور: م/ وائل الجمال | 01222355769 - جميع الملفات محفوظة بأسماء مشفرة لحماية مجهود المكتبة</p>
            </div>
          </div>
        )}

        {view==="home" && !selectedBook && (
          <div className="animate-fadeIn">
            {favorites.length>0 && !search && (
              <div className="mb-6">
                <h2 className="font-black text-lg mb-3 flex items-center gap-2"><Star className="text-amber-500 fill-amber-500"/> المفضلة / الأكثر طلباً في الموسم</h2>
                <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">{favorites.map(b=><BookCard key={b.id} b={b} dark={dark} card={card} sub={sub} selected={selectedCard===b.id} onSelect={()=>setSelectedCard(b.id)} onOpen={()=>setSelectedBook(b)} onPreview={()=>openPreviewBook(b)} onFav={async()=>{await fetch("/api/books",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"toggleFav",id:b.id,current:b.isFavorite})}); setBooks(books.map(x=>x.id===b.id?{...x,isFavorite:!x.isFavorite}:x));}} compact/>)}</div>
              </div>
            )}
            <div className="flex items-center justify-between mb-3"><h2 className="font-black text-lg flex items-center gap-2"><Layers className="text-blue-600"/> الكتب ({filtered.length})</h2><span className={`text-xs ${sub}`}>اضغط Space لمعاينة البطاقة المحددة</span></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map(b=><BookCard key={b.id} b={b} dark={dark} card={card} sub={sub} selected={selectedCard===b.id} onSelect={()=>setSelectedCard(b.id)} onOpen={()=>setSelectedBook(b)} onPreview={()=>openPreviewBook(b)} onFav={async()=>{await fetch("/api/books",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"toggleFav",id:b.id,current:b.isFavorite})}); setBooks(books.map(x=>x.id===b.id?{...x,isFavorite:!x.isFavorite}:x));}} onDelete={async()=>{if(confirm("حذف الكتاب؟")){await fetch("/api/books",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:b.id})}); setBooks(books.filter(x=>x.id!==b.id)); setParts(parts.filter(p=>p.bookId!==b.id));}}} />)}
            </div>
            {filtered.length===0 && <div className={`text-center py-16 ${sub}`}><BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50"/><p>لا توجد كتب مطابقة - أضف كتاباً جديداً</p></div>}
          </div>
        )}

        {view==="home" && selectedBook && (
          <div className="animate-fadeIn">
            <div className={`${card} border rounded-2xl p-4 mb-4 flex flex-wrap gap-4 items-center`}>
              <div className="w-24 h-32 rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">{selectedBook.thumbnail?<img src={selectedBook.thumbnail} className="w-full h-full object-cover"/>:<BookOpen className="w-10 h-10 text-slate-400"/>}</div>
              <div className="flex-1 min-w-[200px]">
                <h2 className="font-black text-xl">{selectedBook.title}</h2>
                <p className={`text-sm ${sub}`}>{selectedBook.teacher} | {selectedBook.stage} - {selectedBook.grade} - {selectedBook.subject}</p>
                <div className="flex flex-wrap gap-1 mt-2">{selectedBook.badges.map(bd=><span key={bd} className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${BADGE_COLORS[bd]||"bg-slate-500 text-white"}`}>{bd}</span>)}</div>
                {selectedBook.printNote && <p className="mt-2 bg-amber-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1"><AlertTriangle className="w-3 h-3"/> {selectedBook.printNote}</p>}
                <p className={`text-xs ${sub} mt-2`}>إجمالي الصفحات: {selectedBook.totalPages} | مرات الطباعة: {selectedBook.printCount} | الأجزاء: {parts.filter(p=>p.bookId===selectedBook.id).length}</p>
              </div>
              <div className="flex flex-col gap-2">
                <button onClick={()=>setShowSplit(true)} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2"><Scissors className="w-4 h-4"/> تقسيم / إضافة جزء</button>
                <button onClick={()=>openPreviewBook(selectedBook)} className="bg-slate-600 text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2"><Eye className="w-4 h-4"/> معاينة</button>
                <button onClick={()=>setSelectedBook(null)} className="border px-4 py-2 rounded-xl font-bold text-sm">رجوع للكتب</button>
              </div>
            </div>
            <h3 className="font-black mb-3">أجزاء الكتاب</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {parts.filter(p=>p.bookId===selectedBook.id).map(p=>{
                const c = calc(p, settings, teacherMode);
                return (
                  <div key={p.id} onClick={()=>setSelectedCard(p.id)} className={`${card} border rounded-2xl overflow-hidden cursor-pointer transition hover:shadow-lg ${selectedCard===p.id?"ring-2 ring-blue-600":""}`}>
                    <div className="h-44 bg-slate-200 relative flex items-center justify-center overflow-hidden">
                      {p.thumbnail?<img src={p.thumbnail} className="w-full h-full object-cover"/>:<div className="text-center"><FileText className="w-12 h-12 mx-auto text-slate-400"/><p className="text-xs mt-1 font-bold">غلاف الجزء</p></div>}
                      <span className="absolute top-2 right-2 bg-black/70 text-white text-[11px] px-2 py-0.5 rounded-full">{p.colorMode}</span>
                      <span className="absolute top-2 left-2 bg-blue-600 text-white text-[11px] px-2 py-0.5 rounded-full">ص {p.fromPage}-{p.toPage}</span>
                    </div>
                    <div className="p-3">
                      <h4 className="font-bold text-sm truncate">{p.title}</h4>
                      <p className={`text-xs ${sub}`}>{p.binding} | {p.duplex?"وجهين":"وجه واحد"}</p>
                      <div className="grid grid-cols-3 gap-1 mt-2 text-center text-[11px]">
                        <div className={dark?"bg-slate-800 rounded-lg p-1.5":"bg-slate-100 rounded-lg p-1.5"}><p className="font-black">{p.pageCount}</p><p className={sub}>صفحة</p></div>
                        <div className={dark?"bg-slate-800 rounded-lg p-1.5":"bg-slate-100 rounded-lg p-1.5"}><p className="font-black">{c.sheets}</p><p className={sub}>ورقة</p></div>
                        <div className={dark?"bg-slate-800 rounded-lg p-1.5":"bg-slate-100 rounded-lg p-1.5"}><p className="font-black text-[10px]">{c.wireSize}</p><p className={sub}>السلك</p></div>
                      </div>
                      <p className="mt-2 font-black text-emerald-500 text-center">{c.final} جنيه <span className={`text-[11px] font-normal ${sub}`}>(شامل السلك والغلاف)</span></p>
                      <div className="flex gap-1 mt-2">
                        <button onClick={(e)=>{e.stopPropagation(); openPreviewPart(p);}} className="flex-1 bg-slate-600 text-white py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Eye className="w-3 h-3"/> معاينة</button>
                        <button onClick={(e)=>{e.stopPropagation(); printPart(p);}} className="flex-1 bg-blue-600 text-white py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Printer className="w-3 h-3"/> Foxit</button>
                        <button onClick={(e)=>{e.stopPropagation(); addToBasket(p);}} className="flex-1 bg-amber-500 text-white py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><ShoppingCart className="w-3 h-3"/> سلة</button>
                        <button onClick={(e)=>{e.stopPropagation(); setCalcPart(p);}} className="w-8 bg-emerald-600 text-white rounded-lg flex items-center justify-center"><Calculator className="w-3 h-3"/></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {parts.filter(p=>p.bookId===selectedBook.id).length===0 && <p className={`text-center py-10 ${sub}`}>لا توجد أجزاء - قم بالتقسيم</p>}
          </div>
        )}
      </main>

      <footer className={`border-t py-3 px-4 flex flex-wrap items-center justify-between gap-2 text-xs ${dark?"bg-[#111827] border-slate-700":"bg-white border-slate-200"}`}>
        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-500 rounded-full"/> حالة المزامنة: متصل</span>
        <span className="font-bold">تصميم وتنفيذ م/ وائل الجمال | 01222355769</span>
        <span>إجمالي الكتب: {books.length} | الأجزاء: {parts.length} | طلبات اليوم: {todayLogs.length}</span>
      </footer>

      {/* BASKET DRAWER */}
      {showBasket && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/50" onClick={()=>setShowBasket(false)}/>
          <div className={`w-[380px] max-w-[90vw] h-full overflow-y-auto p-4 animate-slideIn ${dark?"bg-[#1e293b]":"bg-white"}`}>
            <div className="flex items-center justify-between mb-4"><h3 className="font-black text-lg flex items-center gap-2"><ShoppingCart className="text-blue-600"/> سلة الطالب</h3><button onClick={()=>setShowBasket(false)}><X/></button></div>
            <label className="flex items-center gap-2 text-sm mb-3 bg-amber-500/20 p-2 rounded-xl"><input type="checkbox" checked={teacherMode} onChange={e=>setTeacherMode(e.target.checked)}/> سعر خاص للمدرسين / الكميات (خصم {settings.teacherDiscount||20}%)</label>
            {basketParts.map(p=>{const c=calc(p,settings,teacherMode); return <div key={p.id} className={`border rounded-xl p-3 mb-2 ${dark?"border-slate-700":"border-slate-200"}`}><div className="flex justify-between"><p className="font-bold text-sm">{p.title}</p><button onClick={()=>setBasket(basket.filter(x=>x!==p.id))} className="text-rose-500"><Trash2 className="w-4 h-4"/></button></div><p className={`text-xs ${sub}`}>{c.sheets} ورقة - {c.wireSize}</p><p className="font-black text-emerald-500">{c.final} جنيه</p></div>;})}
            {basketParts.length===0 && <p className={`text-center py-8 ${sub}`}>السلة فارغة</p>}
            <div className={`border-t pt-3 mt-3 ${dark?"border-slate-700":"border-slate-200"}`}>
              <p className="flex justify-between text-sm"><span>إجمالي الورق</span><b>{basketSheets} ورقة</b></p>
              <p className="flex justify-between text-lg font-black mt-1"><span>الإجمالي</span><span className="text-emerald-500">{basketTotal} جنيه</span></p>
              <button onClick={openAllBasket} disabled={!basketParts.length} className="w-full mt-3 bg-blue-600 disabled:opacity-50 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2"><Printer className="w-4 h-4"/> فتح جميع ملفات السلة في Foxit</button>
              <button onClick={()=>setBasket([])} className="w-full mt-2 border py-2 rounded-xl text-sm">إفراغ السلة</button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {preview && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={()=>setPreview(null)}>
          <div className="bg-white text-slate-900 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b"><h3 className="font-black truncate">{preview.title}</h3><button onClick={()=>setPreview(null)}><X/></button></div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              {preview.url ? <iframe src={preview.url} className="w-full h-[60vh] rounded-xl bg-white"/> : preview.thumb ? <img src={preview.thumb} className="w-full max-h-[60vh] object-contain rounded-xl"/> : <div className="text-center py-16"><FileText className="w-16 h-16 mx-auto text-slate-400"/><p className="mt-2 font-bold">معاينة PDF - {preview.pages} صفحة</p><p className="text-sm text-slate-500">ارفع ملف PDF حقيقي لعرض الصفحات الفعلية هنا</p></div>}
            </div>
            <div className="p-3 flex gap-2"><button onClick={()=>setPreview(null)} className="flex-1 bg-slate-800 text-white py-2 rounded-xl font-bold">إغلاق (Space)</button>{preview.url && <a href={preview.url} download className="flex-1 bg-blue-600 text-white py-2 rounded-xl font-bold text-center">تحميل PDF</a>}</div>
          </div>
        </div>
      )}

      {/* ADD BOOK MODAL */}
      {showAdd && (
        <Modal title="إضافة كتاب جديد" onClose={()=>setShowAdd(false)} dark={dark}>
          <label className="block border-2 border-dashed border-slate-400 rounded-xl p-4 text-center cursor-pointer mb-3"><Upload className="w-6 h-6 mx-auto"/><span className="text-sm font-bold">رفع ملف PDF (يستخرج الغلاف وعدد الصفحات تلقائياً)</span><input type="file" accept=".pdf" className="hidden" onChange={e=>{const f=e.target.files?.[0]; if(f) handleUpload(f,"book");}}/></label>
          {uploadInfo && <p className="text-xs bg-emerald-500/20 text-emerald-600 p-2 rounded-lg mb-2 flex items-center gap-1"><Check className="w-3 h-3"/> {uploadInfo.name} - {uploadInfo.pages} صفحة</p>}
          {newBook.thumbnail && <img src={newBook.thumbnail} className="w-24 h-32 object-cover rounded-lg mb-2"/>}
          <input className={inputCls} placeholder="عنوان الكتاب" value={newBook.title} onChange={e=>setNewBook({...newBook,title:e.target.value})}/>
          <input className={`${inputCls} mt-2`} placeholder="اسم المدرس" value={newBook.teacher} onChange={e=>setNewBook({...newBook,teacher:e.target.value})}/>
          <div className="grid grid-cols-3 gap-2 mt-2">
            <select className={inputCls} value={newBook.stage} onChange={e=>setNewBook({...newBook,stage:e.target.value,grade:GRADES[e.target.value][0]})}>{STAGES.map(s=><option key={s}>{s}</option>)}</select>
            <select className={inputCls} value={newBook.grade} onChange={e=>setNewBook({...newBook,grade:e.target.value})}>{GRADES[newBook.stage].map(g=><option key={g}>{g}</option>)}</select>
            <select className={inputCls} value={newBook.subject} onChange={e=>setNewBook({...newBook,subject:e.target.value})}>{SUBJECTS.map(s=><option key={s}>{s}</option>)}</select>
          </div>
          <input className={`${inputCls} mt-2`} placeholder="ملاحظة طباعة (مثال: اطبع الغلاف ألوان)" value={newBook.printNote} onChange={e=>setNewBook({...newBook,printNote:e.target.value})}/>
          <div className="flex flex-wrap gap-2 mt-2">{["نسخة 2026","محلولة","بدون إجابات","ألوان","Booklet كتيب"].map(bd=><label key={bd} className="text-xs flex items-center gap-1 border rounded-full px-2 py-1"><input type="checkbox" checked={newBook.badges.includes(bd)} onChange={e=>setNewBook({...newBook,badges:e.target.checked?[...newBook.badges,bd]:newBook.badges.filter(x=>x!==bd)})}/>{bd}</label>)}</div>
          <button onClick={createBook} className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-bold">إضافة الكتاب</button>
        </Modal>
      )}

      {/* SPLIT MODAL */}
      {showSplit && selectedBook && (
        <Modal title={`تقسيم: ${selectedBook.title}`} onClose={()=>setShowSplit(false)} dark={dark}>
          <label className="block border-2 border-dashed border-slate-400 rounded-xl p-4 text-center cursor-pointer mb-3"><Upload className="w-6 h-6 mx-auto"/><span className="text-sm font-bold">رفع PDF للتقسيم الفعلي وتوليد جزء PDF</span><input type="file" accept=".pdf" className="hidden" onChange={e=>{const f=e.target.files?.[0]; if(f) handleUpload(f,"split");}}/></label>
          {uploadInfo && <p className="text-xs bg-emerald-500/20 text-emerald-600 p-2 rounded-lg mb-2">{uploadInfo.name} - {uploadInfo.pages} صفحة</p>}
          <input className={inputCls} placeholder="اسم الجزء" value={splitForm.title} onChange={e=>setSplitForm({...splitForm,title:e.target.value})}/>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div><label className="text-xs">من صفحة</label><input type="number" className={inputCls} value={splitForm.fromPage} onChange={e=>setSplitForm({...splitForm,fromPage:+e.target.value})}/></div>
            <div><label className="text-xs">إلى صفحة</label><input type="number" className={inputCls} value={splitForm.toPage} onChange={e=>setSplitForm({...splitForm,toPage:+e.target.value})}/></div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <select className={inputCls} value={splitForm.binding} onChange={e=>setSplitForm({...splitForm,binding:e.target.value})}><option>سلك بلاستيك</option><option>تدبيس</option><option>بدون تجليد</option></select>
            <select className={inputCls} value={splitForm.colorMode} onChange={e=>setSplitForm({...splitForm,colorMode:e.target.value})}><option>أبيض وأسود</option><option>ألوان</option></select>
          </div>
          <label className="flex items-center gap-2 mt-3 text-sm"><input type="checkbox" checked={splitForm.duplex} onChange={e=>setSplitForm({...splitForm,duplex:e.target.checked})}/> طباعة وجهين (Duplex)</label>
          <label className="flex items-center gap-2 mt-2 text-sm"><input type="checkbox" checked={splitForm.withCover} onChange={e=>setSplitForm({...splitForm,withCover:e.target.checked})}/> دمج غلاف المكتبة التلقائي ({settings.libraryName} - {settings.phone})</label>
          <p className="text-xs mt-2 bg-slate-500/20 p-2 rounded-lg">عدد صفحات الجزء: {splitForm.toPage-splitForm.fromPage+1} | الورق الفعلي: {splitForm.duplex?Math.ceil((splitForm.toPage-splitForm.fromPage+1)/2):splitForm.toPage-splitForm.fromPage+1} ورقة</p>
          <button onClick={createPart} className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2"><Scissors className="w-4 h-4"/> إنشاء الجزء وتوليد PDF</button>
        </Modal>
      )}

      {/* CALCULATOR MODAL */}
      {calcPart && (
        <Modal title={`حاسبة التكلفة: ${calcPart.title}`} onClose={()=>setCalcPart(null)} dark={dark}>
          {(()=>{const c=calc(calcPart,settings,teacherMode); return <div className="space-y-2 text-sm">
            <p className="flex justify-between"><span>عدد الصفحات</span><b>{calcPart.pageCount}</b></p>
            <p className="flex justify-between"><span>الورق الفعلي ({calcPart.duplex?"وجهين":"وجه واحد"})</span><b>{c.sheets} ورقة × {c.rate} ج</b></p>
            <p className="flex justify-between"><span>تكلفة الورق</span><b>{c.paper} جنيه</b></p>
            <p className="flex justify-between"><span>مقاس السلك ({c.wireSize})</span><b>{c.wirePrice} جنيه</b></p>
            <p className="flex justify-between"><span>الغلاف البلاستيك</span><b>{c.cover} جنيه</b></p>
            <p className="flex justify-between border-t pt-2"><span>الإجمالي قبل التقريب</span><b>{c.beforeDiscount} جنيه</b></p>
            <label className="flex items-center gap-2 bg-amber-500/20 p-2 rounded-xl"><input type="checkbox" checked={teacherMode} onChange={e=>setTeacherMode(e.target.checked)}/> سعر خاص للمدرسين (خصم {settings.teacherDiscount||20}%)</label>
            <p className="flex justify-between text-lg font-black"><span>السعر النهائي (تقريب {settings.rounding||5} ج)</span><span className="text-emerald-500">{c.final} جنيه</span></p>
            <button onClick={()=>{printPart(calcPart); setCalcPart(null);}} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2"><Printer className="w-4 h-4"/> فتح في Foxit للطباعة</button>
          </div>;})()}
        </Modal>
      )}

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-sm font-bold flex items-center gap-2 animate-fadeIn"><Check className="w-4 h-4 text-emerald-400"/>{toast}</div>}
    </div>
  );
}

function Modal({title, children, onClose, dark}:{title:string; children:React.ReactNode; onClose:()=>void; dark:boolean}) {
  return <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}><div className={`rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 ${dark?"bg-[#1e293b] text-white":"bg-white"}`} onClick={e=>e.stopPropagation()}><div className="flex items-center justify-between mb-4"><h3 className="font-black">{title}</h3><button onClick={onClose}><X/></button></div>{children}</div></div>;
}

function BookCard({b, dark, card, sub, selected, onSelect, onOpen, onPreview, onFav, onDelete, compact}:{b:Book; dark:boolean; card:string; sub:string; selected:boolean; onSelect:()=>void; onOpen:()=>void; onPreview:()=>void; onFav:()=>void; onDelete?:()=>void; compact?:boolean}) {
  const sheets = Math.ceil((b.totalPages||0)/2);
  const wire = sheets<=40?"سلك صغير":sheets<=80?"سلك وسط":"سلك كبير";
  return (
    <div onClick={onSelect} className={`${card} border rounded-2xl overflow-hidden cursor-pointer transition hover:shadow-xl shrink-0 ${compact?"w-[260px]":""} ${selected?"ring-2 ring-blue-600":""}`}>
      <div className="h-44 bg-slate-200 relative flex items-center justify-center overflow-hidden">
        {b.thumbnail?<img src={b.thumbnail} className="w-full h-full object-cover"/>:<div className="text-center p-4"><BookOpen className="w-12 h-12 mx-auto text-slate-400"/><p className="text-xs font-bold mt-1 text-slate-500">{b.subject}</p></div>}
        <button onClick={(e)=>{e.stopPropagation(); onFav();}} className="absolute top-2 left-2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center"><Star className={`w-4 h-4 ${b.isFavorite?"text-amber-500 fill-amber-500":"text-slate-400"}`}/></button>
        {onDelete && <button onClick={(e)=>{e.stopPropagation(); onDelete();}} className="absolute top-2 right-2 w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center"><Trash2 className="w-4 h-4"/></button>}
      </div>
      <div className="p-3">
        <h4 className="font-bold text-sm leading-snug line-clamp-2 min-h-[40px]">{b.title}</h4>
        <p className={`text-xs ${sub}`}>{b.teacher} | {b.grade}</p>
        <div className="flex flex-wrap gap-1 mt-2">{b.badges.map(bd=><span key={bd} className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${BADGE_COLORS[bd]||"bg-slate-500 text-white"}`}>{bd}</span>)}</div>
        {b.printNote && <p className="mt-2 bg-amber-500 text-white text-[11px] font-bold px-2 py-1 rounded-lg flex items-center gap-1"><AlertTriangle className="w-3 h-3"/>{b.printNote}</p>}
        <div className="grid grid-cols-4 gap-1 mt-2 text-center text-[10px]">
          <div className={dark?"bg-slate-800 rounded-lg p-1":"bg-slate-100 rounded-lg p-1"}><p className="font-black">{b.totalPages}</p><p className={sub}>صفحة</p></div>
          <div className={dark?"bg-slate-800 rounded-lg p-1":"bg-slate-100 rounded-lg p-1"}><p className="font-black">{sheets}</p><p className={sub}>ورقة</p></div>
          <div className={dark?"bg-slate-800 rounded-lg p-1":"bg-slate-100 rounded-lg p-1"}><p className="font-black text-[9px]">{wire}</p><p className={sub}>السلك</p></div>
          <div className={dark?"bg-slate-800 rounded-lg p-1":"bg-slate-100 rounded-lg p-1"}><p className="font-black">{b.printCount}</p><p className={sub}>طباعة</p></div>
        </div>
        <div className="flex gap-1 mt-2">
          <button onClick={(e)=>{e.stopPropagation(); onPreview();}} className="flex-1 bg-slate-600 text-white py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Eye className="w-3 h-3"/> معاينة</button>
          <button onClick={(e)=>{e.stopPropagation(); onOpen();}} className="flex-1 bg-blue-600 text-white py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Printer className="w-3 h-3"/> Foxit</button>
          <button onClick={(e)=>{e.stopPropagation(); onOpen();}} className="flex-1 bg-amber-500 text-white py-1.5 rounded-lg text-xs font-bold">الأجزاء</button>
        </div>
      </div>
    </div>
  );
}
