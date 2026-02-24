import { useState, useMemo, useEffect, useRef } from "react";
import {
  BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from "recharts";
import * as XLSX from "xlsx";
import RAW_DATA from "./data";

/* ─── Constants ─────────────────────────────────────────────── */
const BULAN_FULL  = ['','Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const BULAN_SHORT = ['','Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const PALETTE     = ['#F0B429','#00D9A3','#FF5E7D','#4A9EFF','#A78BFA','#FB923C'];
const PAGE_SIZE   = 12;

const fmtNum = (n) => {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'jt';
  if (n >= 1_000)     return (n / 1_000).toFixed(1) + 'rb';
  return (n ?? 0).toLocaleString('id');
};

/* ─── Animated Number Hook ──────────────────────────────────── */
function useAnimatedNumber(target, duration = 700) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef(null);
  const prevRef = useRef(0);

  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = target;
    const start = performance.now();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (p < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return display;
}

/* ─── Custom Tooltip ────────────────────────────────────────── */
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'#1C1E27', border:'1px solid rgba(255,255,255,0.09)', borderRadius:10, padding:'10px 14px' }}>
      <p style={{ color:'#E8EAF0', fontSize:13, fontWeight:600, marginBottom:6 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || '#9CA3AF', fontSize:12, margin:'2px 0' }}>
          {p.name}:{' '}
          <span style={{ color:'#E8EAF0', fontWeight:500 }}>
            {typeof p.value === 'number' ? p.value.toLocaleString('id') : p.value}
          </span>
        </p>
      ))}
    </div>
  );
}

/* ─── KPI Card ──────────────────────────────────────────────── */
const KPI_THEME = {
  gold: { accent:'#F0B429', bg:'rgba(240,180,41,0.1)',  border:'rgba(240,180,41,0.28)',  glow:'rgba(240,180,41,0.12)' },
  teal: { accent:'#00D9A3', bg:'rgba(0,217,163,0.1)',   border:'rgba(0,217,163,0.28)',   glow:'rgba(0,217,163,0.12)'  },
  rose: { accent:'#FF5E7D', bg:'rgba(255,94,125,0.1)',  border:'rgba(255,94,125,0.28)',  glow:'rgba(255,94,125,0.12)' },
};

function KPICard({ label, value, color, icon, bgChar, delay = 0 }) {
  const animated = useAnimatedNumber(value);
  const t = KPI_THEME[color];
  return (
    <div style={{
      flex: 1, minWidth: 0,
      background: '#13141A',
      border: `1px solid ${t.border}`,
      borderRadius: 16,
      padding: '22px 24px 18px',
      position: 'relative',
      overflow: 'hidden',
      boxShadow: `0 0 36px ${t.glow}`,
      animation: `fadeUp .5s ease ${delay}s both`,
    }}>
      <div style={{ position:'absolute', top:0, left:0, right:0, height:2, background:`linear-gradient(90deg,${t.accent},transparent)` }} />
      <div style={{ width:40, height:40, borderRadius:10, background:t.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, marginBottom:16 }}>{icon}</div>
      <div style={{ fontFamily:'Syne, system-ui', fontSize:36, fontWeight:800, letterSpacing:'-1.5px', color:t.accent, lineHeight:1, marginBottom:6 }}>{fmtNum(animated)}</div>
      <div style={{ fontSize:11, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.8px', fontWeight:600 }}>{label}</div>
      <div style={{ position:'absolute', bottom:-18, right:14, fontSize:82, fontWeight:900, opacity:.035, color:t.accent, lineHeight:1, pointerEvents:'none', userSelect:'none' }}>{bgChar}</div>
    </div>
  );
}

/* ─── Chart Card ────────────────────────────────────────────── */
function ChartCard({ title, subtitle, wide, children }) {
  return (
    <div style={{
      background: '#13141A',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 16,
      padding: '20px 22px',
      gridColumn: wide ? '1 / -1' : undefined,
      animation: 'fadeUp .5s ease .22s both',
    }}>
      <div style={{ fontFamily:'Syne, system-ui', fontWeight:700, fontSize:14, color:'#E8EAF0', marginBottom:3, letterSpacing:'-0.2px' }}>{title}</div>
      <div style={{ fontSize:11, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:18 }}>{subtitle}</div>
      {children}
    </div>
  );
}

/* ─── Badge ─────────────────────────────────────────────────── */
const BADGE_STYLE = {
  Klasikal:    { background:'rgba(74,158,255,0.15)',  color:'#4A9EFF' },
  PJJ:         { background:'rgba(0,217,163,0.15)',   color:'#00D9A3' },
  'E-Learning':{ background:'rgba(240,180,41,0.15)',  color:'#F0B429' },
  Baru:        { background:'rgba(0,217,163,0.1)',    color:'#00D9A3' },
  Eksisting:   { background:'rgba(255,255,255,0.07)', color:'#6B7280' },
};
function Badge({ text }) {
  const s = BADGE_STYLE[text] || { background:'rgba(255,255,255,0.07)', color:'#9CA3AF' };
  return (
    <span style={{ ...s, padding:'3px 9px', borderRadius:20, fontSize:11, fontWeight:500, whiteSpace:'nowrap' }}>{text}</span>
  );
}

/* ─── Filter config ─────────────────────────────────────────── */
const FILTER_CONFIG = [
  { id:'bulan', options:[
    {v:'',l:'Semua Bulan'},
    ...Array.from({length:12},(_,i)=>({v:String(i+1),l:BULAN_FULL[i+1]}))
  ]},
  { id:'penyelenggara', options:[
    {v:'',l:'Semua Penyelenggara'},
    ...[
      'Pusdiklat AP','BDK Cimahi','BDK Yogyakarta','BDK Pontianak','BDK Makassar',
      'BDK Medan','BDK Pekanbaru','BDK Palembang','BDK Malang','BDK Denpasar',
      'BDK Manado','BDK Balikpapan'
    ].map(v=>({v,l:v}))
  ]},
  { id:'metode', options:[
    {v:'',l:'Semua Metode'},
    {v:'Klasikal',l:'Klasikal'},{v:'PJJ',l:'PJJ'},{v:'E-Learning',l:'E-Learning'}
  ]},
  { id:'rumpun', options:[
    {v:'',l:'Semua Rumpun'},
    {v:'Anggaran',l:'Anggaran'},{v:'Perbendaharaan',l:'Perbendaharaan'},
    {v:'Perimbangan Keuangan',l:'Perimbangan Keuangan'},{v:'Akuntansi',l:'Akuntansi'}
  ]},
];

/* ─── Main App ──────────────────────────────────────────────── */
export default function App() {
  const [filters, setFilters] = useState({ bulan:'', penyelenggara:'', metode:'', rumpun:'' });
  const [page, setPage] = useState(1);

  /* filtered data */
  const filtered = useMemo(() => RAW_DATA.filter(d => {
    if (filters.bulan          && String(d.bulan) !== filters.bulan) return false;
    if (filters.penyelenggara  && d.penyelenggara !== filters.penyelenggara) return false;
    if (filters.metode         && d.metode !== filters.metode) return false;
    if (filters.rumpun         && d.rumpun.trim() !== filters.rumpun) return false;
    return true;
  }), [filters]);

  /* KPIs */
  const totalPeserta   = useMemo(() => filtered.reduce((s,d) => s + d.total_peserta,  0), [filtered]);
  const totalJamlat    = useMemo(() => filtered.reduce((s,d) => s + d.total_jamlator, 0), [filtered]);
  const totalPelatihan = filtered.length;

  /* Monthly chart data */
  const monthlyData = useMemo(() => Array.from({length:12},(_,i)=>{
    const m = i + 1;
    const rows = filtered.filter(d => d.bulan === m);
    return {
      name:     BULAN_SHORT[m],
      peserta:  rows.reduce((s,d) => s + d.total_peserta,  0),
      jamlat:   rows.reduce((s,d) => s + d.total_jamlator, 0),
      baru:     rows.filter(d => d.baru_eksisting === 'Baru').length,
      eksisting:rows.filter(d => d.baru_eksisting === 'Eksisting').length,
    };
  }), [filtered]);

  /* Pie data */
  const metodeData = useMemo(() => {
    const g = {};
    filtered.forEach(d => { g[d.metode] = (g[d.metode]||0) + d.total_peserta; });
    return Object.entries(g).map(([name,value]) => ({name,value}));
  }, [filtered]);

  const rumpunData = useMemo(() => {
    const g = {};
    filtered.forEach(d => { const k = d.rumpun.trim(); g[k] = (g[k]||0) + d.total_peserta; });
    return Object.entries(g).map(([name,value]) => ({name,value}));
  }, [filtered]);

  const penyelData = useMemo(() => {
    const g = {};
    filtered.forEach(d => { g[d.penyelenggara] = (g[d.penyelenggara]||0) + d.total_peserta; });
    return Object.entries(g).sort((a,b)=>b[1]-a[1]).map(([name,value])=>({name,value}));
  }, [filtered]);

  /* Pagination */
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageData   = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  const setFilter = (key, val) => { setFilters(p => ({...p,[key]:val})); setPage(1); };
  const resetFilters = () => { setFilters({bulan:'',penyelenggara:'',metode:'',rumpun:''}); setPage(1); };

  /* Export CSV */
  const exportCSV = () => {
    const rows = [
      ['No','Nama Program','Bulan','Metode','Penyelenggara','Rumpun','Total Peserta','Total Jamlat','Status'],
      ...filtered.map((d,i) => [
        i+1, d.nama, BULAN_FULL[d.bulan]||d.bulan, d.metode,
        d.penyelenggara, d.rumpun.trim(), d.total_peserta, d.total_jamlator, d.baru_eksisting
      ])
    ];
    const csv  = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF'+csv], {type:'text/csv;charset=utf-8'});
    const url  = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), {href:url, download:'kalender_pembelajaran_2026.csv'}).click();
    URL.revokeObjectURL(url);
  };

  /* Export Excel */
  const exportExcel = () => {
    const wsData = [
      ['No','Nama Program','Bulan','Metode','Penyelenggara','Rumpun','Total Peserta','Total Jamlat','Status'],
      ...filtered.map((d,i) => [
        i+1, d.nama, BULAN_FULL[d.bulan]||d.bulan, d.metode,
        d.penyelenggara, d.rumpun.trim(), d.total_peserta, d.total_jamlator, d.baru_eksisting
      ])
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{wch:5},{wch:60},{wch:12},{wch:12},{wch:20},{wch:22},{wch:14},{wch:14},{wch:12}];
    XLSX.utils.book_append_sheet(wb, ws, 'Data Pelatihan');
    XLSX.writeFile(wb, 'Kalender_Pembelajaran_2026.xlsx');
  };

  /* Shared axis / grid styles */
  const axTick = { fill:'#6B7280', fontSize:11 };
  const gridSt = { stroke:'rgba(255,255,255,0.04)' };

  /* ── Select style ── */
  const selStyle = {
    background:'#1C1E27', border:'1px solid rgba(255,255,255,0.08)',
    color:'#E8EAF0', padding:'7px 12px', borderRadius:8, fontSize:13,
    cursor:'pointer', outline:'none', fontFamily:'DM Sans, system-ui',
  };

  /* ── Button base ── */
  const btnBase = { fontFamily:'DM Sans, system-ui', cursor:'pointer', border:'none', display:'flex', alignItems:'center', gap:6, borderRadius:8, fontSize:13 };

  return (
    <div style={{ background:'#0A0B0F', minHeight:'100vh', color:'#E8EAF0', fontFamily:'DM Sans, system-ui' }}>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.8)} }
        ::-webkit-scrollbar{width:6px;height:6px}
        ::-webkit-scrollbar-track{background:#13141A}
        ::-webkit-scrollbar-thumb{background:#2D2F3A;border-radius:3px}
        *{box-sizing:border-box}
        select option{background:#1C1E27}
        @media print{
          header{position:relative!important}
          .no-print{display:none!important}
        }
      `}</style>

      {/* Ambient glow */}
      <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:0,
        background:'radial-gradient(ellipse 80% 50% at 15% 8%,rgba(240,180,41,.05) 0%,transparent 55%), radial-gradient(ellipse 60% 40% at 85% 85%,rgba(0,217,163,.05) 0%,transparent 55%)' }} />

      {/* ── HEADER ── */}
      <header style={{ position:'sticky', top:0, zIndex:100,
        background:'rgba(10,11,15,.92)', backdropFilter:'blur(18px)',
        borderBottom:'1px solid rgba(255,255,255,0.07)',
        padding:'16px 28px', display:'flex', alignItems:'center',
        justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ fontFamily:'Syne, system-ui', fontWeight:800, fontSize:20, letterSpacing:'-.5px', margin:0, display:'flex', alignItems:'center', gap:9 }}>
            <span style={{ display:'inline-block', width:9, height:9, borderRadius:'50%', background:'#F0B429', boxShadow:'0 0 12px #F0B429', animation:'pulse 2s ease-in-out infinite' }} />
            Dashboard Kalender Pembelajaran
          </h1>
          <p style={{ margin:'3px 0 0', fontSize:11, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.8px' }}>
            Pusdiklat Anggaran &amp; Perbendaharaan · 2026
          </p>
        </div>

        <div className="no-print" style={{ display:'flex', gap:10 }}>
          <button onClick={exportCSV}   style={{ ...btnBase, background:'transparent', border:'1px solid rgba(255,255,255,0.1)', color:'#9CA3AF', padding:'8px 16px' }}>⬇ CSV</button>
          <button onClick={exportExcel} style={{ ...btnBase, background:'transparent', border:'1px solid rgba(255,255,255,0.1)', color:'#9CA3AF', padding:'8px 16px' }}>⬇ Excel</button>
          <button onClick={()=>window.print()} style={{ ...btnBase, background:'#F0B429', color:'#0A0B0F', fontWeight:700, padding:'8px 18px' }}>🖨 Print / PDF</button>
        </div>
      </header>

      {/* ── CONTENT ── */}
      <div style={{ position:'relative', zIndex:1, padding:'24px 28px', maxWidth:1520, margin:'0 auto' }}>

        {/* FILTERS */}
        <div className="no-print" style={{
          display:'flex', alignItems:'center', gap:10, flexWrap:'wrap',
          background:'#13141A', border:'1px solid rgba(255,255,255,0.07)',
          borderRadius:14, padding:'13px 18px', marginBottom:24,
          animation:'fadeUp .4s ease both',
        }}>
          <span style={{ fontSize:11, textTransform:'uppercase', letterSpacing:'1px', color:'#6B7280', fontWeight:600 }}>Filter :</span>
          {FILTER_CONFIG.map(fc => (
            <select key={fc.id} value={filters[fc.id]} onChange={e=>setFilter(fc.id,e.target.value)} style={selStyle}>
              {fc.options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
          ))}
          <div style={{ width:1, height:24, background:'rgba(255,255,255,0.07)' }} />
          <button onClick={resetFilters} style={{ ...btnBase, background:'transparent', border:'1px solid rgba(255,255,255,0.07)', color:'#6B7280', padding:'7px 14px', fontSize:12 }}>✕ Reset</button>
          <span style={{ marginLeft:'auto', fontSize:12, color:'#6B7280' }}>{filtered.length.toLocaleString('id')} hasil</span>
        </div>

        {/* KPIs */}
        <div style={{ display:'flex', gap:16, marginBottom:24, flexWrap:'wrap' }}>
          <KPICard label="Total Peserta"   value={totalPeserta}   color="gold" icon="👥" bgChar="P" delay={0.05} />
          <KPICard label="Total Jamlat"    value={totalJamlat}    color="teal" icon="⏱" bgChar="J" delay={0.10} />
          <KPICard label="Total Pelatihan" value={totalPelatihan} color="rose" icon="📋" bgChar="T" delay={0.15} />
        </div>

        {/* CHARTS */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:24 }}>

          {/* Bar – peserta per bulan */}
          <ChartCard title="Peserta per Bulan" subtitle="Distribusi bulanan">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthlyData} margin={{top:4,right:4,left:-10,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" {...gridSt} />
                <XAxis dataKey="name" tick={axTick} axisLine={false} tickLine={false} />
                <YAxis tick={axTick} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{fill:'rgba(255,255,255,0.03)'}} />
                <Bar dataKey="peserta" name="Peserta" fill="#F0B429" radius={[5,5,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Donut – metode */}
          <ChartCard title="Distribusi Metode" subtitle="Klasikal · PJJ · E-Learning">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={metodeData} cx="45%" cy="50%" innerRadius={65} outerRadius={95} dataKey="value" paddingAngle={3}>
                  {metodeData.map((_,i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={10} formatter={v=><span style={{color:'#9CA3AF',fontSize:12}}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Area – tren jamlat */}
          <ChartCard title="Tren Jamlat per Bulan" subtitle="Total jam latih bulanan" wide>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthlyData} margin={{top:4,right:4,left:-10,bottom:0}}>
                <defs>
                  <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#00D9A3" stopOpacity={0.28}/>
                    <stop offset="95%" stopColor="#00D9A3" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" {...gridSt} />
                <XAxis dataKey="name" tick={axTick} axisLine={false} tickLine={false} />
                <YAxis tick={axTick} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{stroke:'rgba(0,217,163,0.2)'}} />
                <Area type="monotone" dataKey="jamlat" name="Jamlat" stroke="#00D9A3" strokeWidth={2} fill="url(#tealGrad)" dot={{fill:'#00D9A3',r:3}} activeDot={{r:6}} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Horizontal Bar – penyelenggara */}
          <ChartCard title="Peserta per Penyelenggara" subtitle="Distribusi antar lembaga">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={penyelData} layout="vertical" margin={{top:0,right:16,left:90,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" {...gridSt} horizontal={false} />
                <XAxis type="number" tick={{...axTick,fontSize:10}} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{fill:'#9CA3AF',fontSize:10}} axisLine={false} tickLine={false} width={85} />
                <Tooltip content={<CustomTooltip />} cursor={{fill:'rgba(255,255,255,0.03)'}} />
                <Bar dataKey="value" name="Peserta" fill="#4A9EFF" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Pie – rumpun */}
          <ChartCard title="Distribusi Rumpun" subtitle="Anggaran · Perbendaharaan · Lainnya">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={rumpunData} cx="45%" cy="50%" outerRadius={100} dataKey="value" paddingAngle={2}>
                  {rumpunData.map((_,i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={10} formatter={v=><span style={{color:'#9CA3AF',fontSize:11}}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Stacked Bar – baru vs eksisting */}
          <ChartCard title="Baru vs Eksisting per Bulan" subtitle="Komposisi program pembelajaran" wide>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyData} margin={{top:4,right:4,left:-10,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" {...gridSt} />
                <XAxis dataKey="name" tick={axTick} axisLine={false} tickLine={false} />
                <YAxis tick={axTick} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{fill:'rgba(255,255,255,0.03)'}} />
                <Legend iconType="circle" iconSize={10} formatter={v=><span style={{color:'#9CA3AF',fontSize:12}}>{v}</span>} />
                <Bar dataKey="baru"     name="Baru"     stackId="a" fill="#00D9A3" />
                <Bar dataKey="eksisting" name="Eksisting" stackId="a" fill="rgba(255,255,255,0.1)" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

        </div>

        {/* TABLE */}
        <div style={{ background:'#13141A', border:'1px solid rgba(255,255,255,0.07)', borderRadius:16, overflow:'hidden', animation:'fadeUp .5s ease .3s both' }}>
          {/* Header */}
          <div style={{ padding:'16px 22px', borderBottom:'1px solid rgba(255,255,255,0.07)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div>
              <div style={{ fontFamily:'Syne, system-ui', fontWeight:700, fontSize:14, color:'#E8EAF0' }}>Data Pelatihan</div>
              <div style={{ fontSize:11, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.5px', marginTop:2 }}>Detail program pembelajaran</div>
            </div>
            <span style={{ fontSize:12, color:'#6B7280' }}>{filtered.length.toLocaleString('id')} entri</span>
          </div>

          {/* Table */}
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
              <thead>
                <tr>
                  {['No','Nama Program','Bulan','Metode','Penyelenggara','Rumpun','Peserta','Jamlat','Status'].map(h => (
                    <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:11, textTransform:'uppercase', letterSpacing:'0.7px', color:'#6B7280', fontWeight:600, background:'#1C1E27', borderBottom:'1px solid rgba(255,255,255,0.07)', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageData.map((d, i) => (
                  <tr key={i} style={{ transition:'background 0.15s' }}
                    onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.02)'}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                    <td style={{ padding:'10px 16px', color:'#6B7280', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>{(page-1)*PAGE_SIZE+i+1}</td>
                    <td title={d.nama} style={{ padding:'10px 16px', color:'#E8EAF0', maxWidth:280, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>{d.nama}</td>
                    <td style={{ padding:'10px 16px', color:'#9CA3AF', borderBottom:'1px solid rgba(255,255,255,0.04)', whiteSpace:'nowrap' }}>{BULAN_FULL[d.bulan]}</td>
                    <td style={{ padding:'10px 16px', borderBottom:'1px solid rgba(255,255,255,0.04)' }}><Badge text={d.metode} /></td>
                    <td style={{ padding:'10px 16px', color:'#9CA3AF', borderBottom:'1px solid rgba(255,255,255,0.04)', whiteSpace:'nowrap' }}>{d.penyelenggara}</td>
                    <td style={{ padding:'10px 16px', color:'#9CA3AF', borderBottom:'1px solid rgba(255,255,255,0.04)', whiteSpace:'nowrap' }}>{d.rumpun.trim()}</td>
                    <td style={{ padding:'10px 16px', textAlign:'right', color:'#F0B429', fontWeight:600, borderBottom:'1px solid rgba(255,255,255,0.04)' }}>{d.total_peserta.toLocaleString('id')}</td>
                    <td style={{ padding:'10px 16px', textAlign:'right', color:'#00D9A3', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>{d.total_jamlator.toLocaleString('id')}</td>
                    <td style={{ padding:'10px 16px', borderBottom:'1px solid rgba(255,255,255,0.04)' }}><Badge text={d.baru_eksisting} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'13px 22px', borderTop:'1px solid rgba(255,255,255,0.07)' }}>
            <button disabled={page<=1} onClick={()=>setPage(p=>p-1)}
              style={{ ...btnBase, background:'transparent', border:'1px solid rgba(255,255,255,0.07)', color:page<=1?'#3D3F4A':'#9CA3AF', padding:'6px 14px', fontSize:12, cursor:page<=1?'default':'pointer' }}>
              ← Prev
            </button>
            <span style={{ fontSize:12, color:'#6B7280' }}>Halaman {page} dari {totalPages}</span>
            <button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)}
              style={{ ...btnBase, background:'transparent', border:'1px solid rgba(255,255,255,0.07)', color:page>=totalPages?'#3D3F4A':'#9CA3AF', padding:'6px 14px', fontSize:12, cursor:page>=totalPages?'default':'pointer' }}>
              Next →
            </button>
          </div>
        </div>

        {/* Footer */}
        <div style={{ marginTop:24, textAlign:'center', fontSize:11, color:'#3D3F4A', paddingBottom:16 }}>
          Pusdiklat Anggaran &amp; Perbendaharaan · Kalender Pembelajaran 2026
        </div>

      </div>
    </div>
  );
}
