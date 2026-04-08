// @ts-nocheck
import { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";

// ── Local Storage Wrapper ─────────────────────────────────────────────
const storage = {
  async get(key: string) {
    return { value: localStorage.getItem(key) };
  },
  async set(key: string, value: string) {
    localStorage.setItem(key, value);
  }
};

// ── Constants ─────────────────────────────────────────────────────────────
const STORAGE_KEY = "tomado_v4";
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const PRESETS = [
  { id: "easy",   label: "易しい", emoji: "🟢", work: 15, brk: 5  },
  { id: "normal", label: "普通",   emoji: "🔵", work: 30, brk: 10 },
  { id: "hard",   label: "難しい", emoji: "🔴", work: 45, brk: 15 },
];
const uid   = () => Math.random().toString(36).slice(2, 10);
const toJP  = d  => new Date(d).toLocaleDateString("ja-JP");
const today = () => toJP(Date.now());
const pad   = n  => String(n).padStart(2, "0");
const fmtS  = s  => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

function getWB(t) {
  if (t.preset === "custom") return { w: t.cw || 25, b: t.cb || 5 };
  return PRESETS.find(p => p.id === t.preset) ?? PRESETS[1];
  // alias
}
function getWBx(t) {
  if (t.preset === "custom") return { w: t.cw || 25, b: t.cb || 5 };
  const p = PRESETS.find(p => p.id === t.preset) ?? PRESETS[1];
  return { w: p.work, b: p.brk };
}

// ── Ring ──────────────────────────────────────────────────────────────────
function Ring({ secs, total, phase }) {
  const R = 88, C = 2 * Math.PI * R;
  const off = C * (1 - (total > 0 ? secs / total : 0));
  const clr = phase === "break" ? "#22c55e" : "#f97316";
  return (
    <svg width="210" height="210" viewBox="0 0 210 210">
      <defs><filter id="glow"><feGaussianBlur stdDeviation="4" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter></defs>
      <circle cx="105" cy="105" r={R} fill="none" stroke="#1e293b" strokeWidth="14"/>
      <circle cx="105" cy="105" r={R} fill="none" stroke={clr} strokeWidth="14"
        strokeDasharray={C} strokeDashoffset={off} strokeLinecap="round"
        transform="rotate(-90 105 105)" filter="url(#glow)"
        style={{ transition: "stroke-dashoffset 1s linear, stroke .5s" }}/>
      <text x="105" y="96" textAnchor="middle" fill="white" fontSize="38" fontWeight="700"
        style={{ fontVariantNumeric: "tabular-nums" }}>{fmtS(secs)}</text>
      <text x="105" y="124" textAnchor="middle" fill={clr} fontSize="13" fontWeight="500">
        {phase === "work" ? "作業中 💪" : phase === "break" ? "休憩中 😌" : ""}
      </text>
    </svg>
  );
}

// ── TaskForm ──────────────────────────────────────────────────────────────
function TaskForm({ initial, onSave, onClose }) {
  const [name, setName]     = useState(initial?.name || "");
  const [preset, setPreset] = useState(initial?.preset || "normal");
  const [cw, setCw]         = useState(initial?.cw || 25);
  const [cb, setCb]         = useState(initial?.cb || 5);
  const save = () => name.trim() && onSave({ name: name.trim(), preset, cw: +cw, cb: +cb });
  return (
    <div className="fixed inset-0 bg-black/75 flex items-end sm:items-center justify-center z-50 p-3">
      <div className="bg-slate-800 rounded-2xl p-5 w-full max-w-sm shadow-2xl">
        <h2 className="text-white font-bold text-lg mb-4">{initial ? "タスクを編集" : "タスクを追加"}</h2>
        <input className="w-full bg-slate-700 text-white rounded-xl p-3 mb-4 placeholder-slate-500 outline-none focus:ring-2 focus:ring-orange-500"
          placeholder="タスク名を入力..." value={name} onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && save()} autoFocus/>
        <p className="text-slate-400 text-xs font-medium mb-2 uppercase tracking-wide">難易度 / 時間プリセット</p>
        <div className="grid grid-cols-2 gap-2 mb-3">
          {PRESETS.map(p => (
            <button key={p.id} onClick={() => setPreset(p.id)}
              className={`p-2.5 rounded-xl text-sm font-medium border-2 transition-all text-left ${preset === p.id ? "border-orange-500 bg-orange-500/20 text-white" : "border-slate-600 text-slate-300 hover:border-slate-500"}`}>
              <span>{p.emoji} {p.label}</span><br/>
              <span className="text-xs opacity-60">{p.work}分 + {p.brk}分休憩</span>
            </button>
          ))}
          <button onClick={() => setPreset("custom")}
            className={`p-2.5 rounded-xl text-sm font-medium border-2 transition-all text-left col-span-2 ${preset === "custom" ? "border-orange-500 bg-orange-500/20 text-white" : "border-slate-600 text-slate-300 hover:border-slate-500"}`}>
            ✏️ カスタム設定
          </button>
        </div>
        {preset === "custom" && (
          <div className="flex gap-3 mb-4">
            <div className="flex-1">
              <p className="text-slate-400 text-xs mb-1">作業（分）</p>
              <input type="number" min="1" max="120" className="w-full bg-slate-700 text-white rounded-lg p-2 outline-none focus:ring-2 focus:ring-orange-500" value={cw} onChange={e => setCw(e.target.value)}/>
            </div>
            <div className="flex-1">
              <p className="text-slate-400 text-xs mb-1">休憩（分）</p>
              <input type="number" min="1" max="60" className="w-full bg-slate-700 text-white rounded-lg p-2 outline-none focus:ring-2 focus:ring-orange-500" value={cb} onChange={e => setCb(e.target.value)}/>
            </div>
          </div>
        )}
        <div className="flex gap-2 mt-2">
          <button onClick={onClose} className="flex-1 bg-slate-700 text-slate-300 py-2.5 rounded-xl font-medium hover:bg-slate-600">キャンセル</button>
          <button onClick={save} disabled={!name.trim()} className="flex-1 bg-orange-500 text-white py-2.5 rounded-xl font-medium hover:bg-orange-400 disabled:opacity-40">{initial ? "保存" : "追加 ＋"}</button>
        </div>
      </div>
    </div>
  );
}

// ── DoneModal ─────────────────────────────────────────────────────────────
function DoneModal({ taskName, onYes, onNo }) {
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl">
        <div className="text-5xl mb-3">😤</div>
        <h2 className="text-white font-bold text-xl mb-1">休憩おわり！</h2>
        <p className="text-slate-300 mb-1 font-medium">「{taskName}」</p>
        <p className="text-slate-400 text-sm mb-6">タスクは完了しましたか？</p>
        <div className="flex gap-3">
          <button onClick={onNo}   className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-xl font-medium">😅 まだ途中</button>
          <button onClick={onYes}  className="flex-1 bg-green-500 hover:bg-green-400 text-white py-3 rounded-xl font-bold">✅ 完了！</button>
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function Tomado() {
  const [tasks,       setTasks]       = useState([]);
  const [loaded,      setLoaded]      = useState(false);
  const [view,        setView]        = useState("tasks");
  const [showArchive, setShowArchive] = useState(false);   // アーカイブ表示切替
  const [showForm,    setShowForm]    = useState(false);
  const [editTask,    setEditTask]    = useState(null);

  // Timer
  const [activeId,   setActiveId]   = useState(null);
  const [phase,      setPhase]      = useState("idle");    // idle|work|break|incomplete|done
  const [secs,       setSecs]       = useState(0);
  const [total,      setTotal]      = useState(0);
  const [running,    setRunning]    = useState(false);
  const [earlyModal, setEarlyModal] = useState(false);
  const [doneModal,  setDoneModal]  = useState(false);
  const [switchMemo, setSwitchMemo] = useState("");
  const [memo,       setMemo]       = useState("");
  const [reWork,     setReWork]     = useState(25);
  const [reBreak,    setReBreak]    = useState(5);

  const phaseRef    = useRef(phase);
  const activeIdRef = useRef(activeId);
  useEffect(() => { phaseRef.current    = phase;    }, [phase]);
  useEffect(() => { activeIdRef.current = activeId; }, [activeId]);

  // ── Persist ──────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const r = await storage.get(STORAGE_KEY);
        if (r) {
          let data = JSON.parse(r.value);
          const cut = Date.now() - RETENTION_MS;
          // 未完了タスクは永続、完了済みは30日で削除
          data = data.filter(t => !t.completedAt || t.completedAt > cut);
          setTasks(data);
        }
      } catch {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    (async () => { try { await storage.set(STORAGE_KEY, JSON.stringify(tasks)); } catch {} })();
  }, [tasks, loaded]);

  // ── Timer tick ────────────────────────────────────────────────────────────
  const ivRef = useRef(null);
  useEffect(() => {
    if (!running) { clearInterval(ivRef.current); return; }
    ivRef.current = setInterval(() => {
      setSecs(s => {
        if (s <= 1) {
          clearInterval(ivRef.current);
          setRunning(false);
          if (phaseRef.current === "work")  startBreakAuto();
          if (phaseRef.current === "break") setDoneModal(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(ivRef.current);
  }, [running]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const activeTask = tasks.find(t => t.id === activeId);

  /** 経過秒 → 分（切り上げ、最低1）*/
  const elapsedMin = (remSecs, totSecs) => Math.max(1, Math.round((totSecs - remSecs) / 60));

  /** タスクに時間を加算（累計 + 今日の日別記録） */
  function addTime(id, mins) {
    const td = today();
    setTasks(ts => ts.map(t => {
      if (t.id !== id) return t;
      const daily = { ...(t.dailyTime || {}) };
      daily[td] = (daily[td] || 0) + mins;
      return { ...t, timeSpent: (t.timeSpent || 0) + mins, dailyTime: daily };
    }));
  }

  function launch(id, ph = "work", ovW = null, ovB = null) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    const wb = getWBx(t);
    const w  = ovW ?? wb.w, b = ovB ?? wb.b;
    if (ovW) setTasks(ts => ts.map(x => x.id === id ? { ...x, preset: "custom", cw: w, cb: b } : x));
    const s = (ph === "work" ? w : b) * 60;
    setActiveId(id); setPhase(ph); phaseRef.current = ph;
    setSecs(s); setTotal(s); setRunning(true);
    setView("timer");
  }

  function startBreakAuto() {
    // 作業フル分を加算
    const t = tasks.find(x => x.id === activeIdRef.current);
    if (!t) return;
    const wb = getWBx(t);
    const td = today();
    setTasks(ts => ts.map(x => {
      if (x.id !== activeIdRef.current) return x;
      const daily = { ...(x.dailyTime || {}) };
      daily[td] = (daily[td] || 0) + wb.w;
      return { ...x, timeSpent: (x.timeSpent || 0) + wb.w, dailyTime: daily };
    }));
    const bs = wb.b * 60;
    setPhase("break"); phaseRef.current = "break";
    setSecs(bs); setTotal(bs); setRunning(true);
  }

  function pressEarlyFinish() { setRunning(false); setEarlyModal(true); }

  function earlyComplete() {
    setEarlyModal(false);
    const mins = elapsedMin(secs, total);
    addTime(activeId, mins);
    const wb = getWBx(activeTask);
    const bs = wb.b * 60;
    setPhase("break"); phaseRef.current = "break";
    setSecs(bs); setTotal(bs); setRunning(true);
  }

  function earlySwitch() {
    setEarlyModal(false);
    const mins = elapsedMin(secs, total);
    addTime(activeId, mins);
    if (switchMemo.trim()) {
      setTasks(ts => ts.map(t => t.id === activeId
        ? { ...t, memos: [...(t.memos || []), { text: switchMemo, time: Date.now() }] } : t));
    }
    setSwitchMemo(""); setPhase("idle"); phaseRef.current = "idle";
    setActiveId(null); setView("tasks");
  }

  function onYes() {
    setDoneModal(false);
    setTasks(ts => ts.map(t => t.id === activeId
      ? { ...t, completed: true, completedAt: Date.now() } : t));
    setPhase("done"); phaseRef.current = "done";
  }

  function onNo() {
    setDoneModal(false);
    const wb = getWBx(activeTask);
    setReWork(wb.w); setReBreak(wb.b);
    setPhase("incomplete"); phaseRef.current = "incomplete";
  }

  function restart() {
    if (memo.trim()) {
      setTasks(ts => ts.map(t => t.id === activeId
        ? { ...t, memos: [...(t.memos || []), { text: memo, time: Date.now() }] } : t));
    }
    setMemo("");
    launch(activeId, "work", +reWork, +reBreak);
  }

  function addOrEdit(form) {
    if (editTask) {
      setTasks(ts => ts.map(t => t.id === editTask.id ? { ...t, ...form } : t));
    } else {
      setTasks(ts => [...ts, {
        id: uid(), ...form, completed: false, memos: [],
        createdAt: Date.now(), date: today(), timeSpent: 0, dailyTime: {}
      }]);
    }
    setShowForm(false); setEditTask(null);
  }

  function delTask(id) {
    setTasks(ts => ts.filter(t => t.id !== id));
    if (activeId === id) { setRunning(false); setActiveId(null); setPhase("idle"); }
  }
  function toggleDone(t) {
    setTasks(ts => ts.map(x => x.id === t.id
      ? { ...x, completed: !x.completed, completedAt: !x.completed ? Date.now() : null } : x));
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const td = today();
  // 今日取り組んだタスク（日別時間あり or 今日完了）
  const todayT  = tasks.filter(t => (t.dailyTime?.[td] > 0) || (t.completedAt && toJP(t.completedAt) === td));
  const doneT   = todayT.filter(t => t.completed);
  const pct     = todayT.length ? Math.round((doneT.length / todayT.length) * 100) : 0;
  const totalMin = todayT.reduce((s, t) => s + (t.dailyTime?.[td] || 0), 0);  // 今日の合計

  const pieData = [
    { name: "完了",   value: doneT.length,               color: "#22c55e" },
    { name: "未完了", value: todayT.length - doneT.length, color: "#f97316" }
  ].filter(d => d.value > 0);

  const barData = todayT.filter(t => (t.dailyTime?.[td] || 0) > 0).map(t => ({
    name: t.name.length > 7 ? t.name.slice(0, 7) + "…" : t.name,
    分: t.dailyTime?.[td] || 0
  }));

  // タスク分類
  const activeTasks   = tasks.filter(t => !t.completed);
  const archivedTasks = tasks.filter(t =>  t.completed);

  // ── Tasks Screen ──────────────────────────────────────────────────────────
  const TasksScreen = (
    <div className="flex flex-col h-full w-full">
      <div className="flex justify-between items-center px-4 py-3 border-b border-slate-700/60">
        <div>
          <h1 className="text-xl font-bold text-white">🍅 TOMADO</h1>
          <p className="text-slate-500 text-xs">{td}</p>
        </div>
        <button onClick={() => { setEditTask(null); setShowForm(true); }}
          className="bg-orange-500 hover:bg-orange-400 text-white px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors">
          ＋ 追加
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {!loaded && <p className="text-slate-500 text-center mt-16 text-sm">読み込み中…</p>}

        {/* アクティブタスク */}
        {activeTasks.length === 0 && loaded && (
          <div className="text-center mt-16 text-slate-500">
            <div className="text-5xl mb-3">🍅</div>
            <p className="font-medium">タスクを追加してスタート！</p>
          </div>
        )}
        {activeTasks.map(t => <TaskCard key={t.id} t={t}/>)}

        {/* アーカイブ（完了済み） */}
        {archivedTasks.length > 0 && (
          <div className="pt-1">
            <button
              onClick={() => setShowArchive(a => !a)}
              className="w-full flex items-center gap-2 py-2 px-1 text-slate-500 hover:text-slate-300 transition-colors text-sm">
              <span className="flex-1 border-t border-slate-700"/>
              <span className="flex items-center gap-1.5 px-2 flex-shrink-0">
                📦 完了済み {archivedTasks.length}件
                <span className="text-xs">{showArchive ? "▲" : "▼"}</span>
              </span>
              <span className="flex-1 border-t border-slate-700"/>
            </button>
            {showArchive && (
              <div className="space-y-2 mt-1">
                {archivedTasks.map(t => <TaskCard key={t.id} t={t} archived/>)}
              </div>
            )}
          </div>
        )}

        <div className="pb-2"/>
      </div>
    </div>
  );

  function TaskCard({ t, archived = false }) {
    const wb   = getWBx(t);
    const pr   = PRESETS.find(p => p.id === t.preset);
    const isAct = t.id === activeId;
    const todayMin = t.dailyTime?.[td] || 0;
    return (
      <div className={`bg-slate-800 rounded-2xl p-4 border-2 transition-all ${isAct ? "border-orange-500/60" : "border-transparent"} ${archived ? "opacity-60" : ""}`}>
        <div className="flex items-start gap-3">
          <button onClick={() => toggleDone(t)}
            className={`mt-0.5 w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${t.completed ? "bg-green-500 border-green-500" : "border-slate-500 hover:border-green-400"}`}>
            {t.completed && <span className="text-white text-xs font-bold">✓</span>}
          </button>
          <div className="flex-1 min-w-0">
            <p className={`text-white font-semibold text-sm leading-snug ${t.completed ? "line-through opacity-60" : ""}`}>
              {t.name}
              {isAct && <span className="ml-2 text-xs text-orange-400 font-normal">▶ 実行中</span>}
            </p>
            <p className="text-slate-400 text-xs mt-0.5">
              {pr ? `${pr.emoji} ${pr.label}` : "✏️ カスタム"} · {wb.w}分 / 休憩{wb.b}分
              {t.timeSpent > 0 && <span className="text-slate-500"> · 累計 {t.timeSpent}分</span>}
              {todayMin > 0 && <span className="text-orange-400"> · 今日 {todayMin}分</span>}
            </p>
            {(t.memos || []).map((m, i) => (
              <div key={i} className="mt-1.5 bg-slate-700/60 rounded-lg px-2.5 py-1.5">
                <p className="text-xs text-slate-300">📝 {m.text}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-1.5 flex-shrink-0 mt-0.5">
            {!t.completed && (
              <button onClick={() => isAct ? setView("timer") : launch(t.id)}
                className="bg-orange-500 hover:bg-orange-400 text-white text-xs w-8 h-8 rounded-lg flex items-center justify-center font-bold">
                {isAct ? "→" : "▶"}
              </button>
            )}
            <button onClick={() => { setEditTask(t); setShowForm(true); }}
              className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs w-8 h-8 rounded-lg flex items-center justify-center">
              ✏️
            </button>
            <button onClick={() => delTask(t.id)}
              className="bg-slate-700 hover:bg-red-900/50 text-slate-400 hover:text-red-400 text-xs w-8 h-8 rounded-lg flex items-center justify-center">
              🗑
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Timer Screen ──────────────────────────────────────────────────────────
  const TimerScreen = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-700/60">
        <h1 className="text-xl font-bold text-white">⏱ タイマー</h1>
        {activeTask && <p className="text-slate-400 text-xs truncate">{activeTask.name}</p>}
      </div>
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        {!activeId ? (
          <div className="text-center text-slate-500">
            <div className="text-6xl mb-4">⏱</div>
            <p className="font-medium">タスクを選択してください</p>
            <button onClick={() => setView("tasks")} className="mt-4 text-orange-400 text-sm underline">タスクリストへ →</button>
          </div>
        ) : phase === "done" ? (
          <div className="text-center space-y-5">
            <div className="text-7xl">🎉</div>
            <div><p className="text-white text-2xl font-bold">完了、お疲れ様！</p>
              <p className="text-slate-400 mt-1">{activeTask?.name}</p></div>
            <button onClick={() => { setActiveId(null); setPhase("idle"); setView("tasks"); }}
              className="bg-orange-500 hover:bg-orange-400 text-white px-8 py-3 rounded-xl font-bold">次のタスクへ →</button>
          </div>
        ) : phase === "incomplete" ? (
          <div className="w-full max-w-xs space-y-4">
            <div className="text-center">
              <div className="text-5xl mb-2">📝</div>
              <p className="text-white font-bold text-lg">どこまで進みましたか？</p>
              <p className="text-slate-400 text-sm">メモを残して再スタートできます</p>
            </div>
            <textarea className="w-full bg-slate-800 text-white rounded-xl p-3 h-28 placeholder-slate-600 resize-none outline-none focus:ring-2 focus:ring-orange-500 text-sm"
              placeholder="できた内容を記録..." value={memo} onChange={e => setMemo(e.target.value)}/>
            <div className="flex gap-3">
              <div className="flex-1"><p className="text-slate-400 text-xs mb-1.5">作業時間（分）</p>
                <input type="number" min="1" className="w-full bg-slate-800 text-white rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-orange-500" value={reWork} onChange={e => setReWork(e.target.value)}/></div>
              <div className="flex-1"><p className="text-slate-400 text-xs mb-1.5">休憩時間（分）</p>
                <input type="number" min="1" className="w-full bg-slate-800 text-white rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-orange-500" value={reBreak} onChange={e => setReBreak(e.target.value)}/></div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setPhase("idle"); setActiveId(null); setView("tasks"); }}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-3 rounded-xl font-medium">後で続ける</button>
              <button onClick={restart} className="flex-1 bg-orange-500 hover:bg-orange-400 text-white py-3 rounded-xl font-bold">🔄 再スタート</button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-2"><Ring secs={secs} total={total} phase={phase}/></div>
            {phase === "break" && <p className="text-slate-500 text-xs mb-4">休憩が終わったら完了確認します</p>}
            <div className="flex gap-3 mt-2">
              <button onClick={() => setRunning(r => !r)}
                className={`px-6 py-3 rounded-xl font-bold text-white transition-colors ${running ? "bg-slate-700 hover:bg-slate-600" : "bg-orange-500 hover:bg-orange-400"}`}>
                {running ? "⏸ 一時停止" : "▶ 再開"}
              </button>
              {phase === "work" && (
                <button onClick={pressEarlyFinish} className="bg-slate-700 hover:bg-amber-700 text-white px-4 py-3 rounded-xl text-sm font-medium">
                  🏁 作業終了
                </button>
              )}
              {phase === "break" && (
                <button onClick={() => { setRunning(false); setDoneModal(true); }} className="bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-3 rounded-xl text-sm">
                  ⏭ 休憩スキップ
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Early-finish modal */}
      {earlyModal && activeTask && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-4xl text-center mb-3">🏁</div>
            <h2 className="text-white font-bold text-center text-lg mb-1">作業を終了しますか？</h2>
            <p className="text-slate-500 text-xs text-center mb-5">経過時間 約{elapsedMin(secs, total)}分 を記録します</p>
            <div className="space-y-2">
              <button onClick={earlyComplete} className="w-full bg-green-500 hover:bg-green-400 text-white py-3 rounded-xl font-bold">✅ 完了として休憩へ</button>
              <textarea className="w-full bg-slate-700 text-white text-sm rounded-xl p-3 h-20 placeholder-slate-500 resize-none outline-none focus:ring-2 focus:ring-orange-500"
                placeholder="途中メモ（任意）..." value={switchMemo} onChange={e => setSwitchMemo(e.target.value)}/>
              <button onClick={earlySwitch} className="w-full bg-slate-600 hover:bg-slate-500 text-white py-3 rounded-xl font-medium">🔀 未完了のまま別タスクへ</button>
              <button onClick={() => { setEarlyModal(false); setRunning(true); }} className="w-full text-slate-400 hover:text-white py-2 text-sm">↩ 続ける</button>
            </div>
          </div>
        </div>
      )}
      {doneModal && activeTask && <DoneModal taskName={activeTask.name} onYes={onYes} onNo={onNo}/>}
    </div>
  );

  // ── Review Screen ─────────────────────────────────────────────────────────
  const ReviewScreen = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-700/60">
        <h1 className="text-xl font-bold text-white">📊 今日の振り返り</h1>
        <p className="text-slate-500 text-xs">{td}</p>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: "完了",     value: doneT.length, color: "text-green-400"  },
            { label: "達成率",   value: `${pct}%`,    color: "text-orange-400" },
            { label: "今日(分)", value: totalMin,     color: "text-blue-400"   }
          ].map(c => (
            <div key={c.label} className="bg-slate-800 rounded-xl p-3 text-center">
              <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
              <p className="text-slate-500 text-xs mt-0.5">{c.label}</p>
            </div>
          ))}
        </div>

        {pieData.length > 0 && (
          <div className="bg-slate-800 rounded-2xl p-4">
            <p className="text-white font-semibold text-sm mb-2">タスク完了率</p>
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={38} outerRadius={62} dataKey="value"
                  label={({ name, value }) => `${name} ${value}`} labelLine={false}>
                  {pieData.map((d, i) => <Cell key={i} fill={d.color}/>)}
                </Pie>
                <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 8, fontSize: 12 }}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {barData.length > 0 && (
          <div className="bg-slate-800 rounded-2xl p-4">
            <p className="text-white font-semibold text-sm mb-1">タスク別 今日の作業時間（分）</p>
            <p className="text-slate-600 text-xs mb-3">※昨日以前から継続中のタスクも含む</p>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={barData} margin={{ left: -24, right: 8 }}>
                <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false}/>
                <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false}/>
                <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 8, fontSize: 12 }}/>
                <Bar dataKey="分" fill="#f97316" radius={[5, 5, 0, 0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {todayT.length > 0 && (
          <div className="bg-slate-800 rounded-2xl p-4">
            <p className="text-white font-semibold text-sm mb-3">今日取り組んだタスク</p>
            <div className="space-y-2.5">
              {todayT.map(t => (
                <div key={t.id} className="flex items-start gap-2.5">
                  <span className="text-base mt-0.5">{t.completed ? "✅" : "🔄"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{t.name}</p>
                    <p className="text-slate-500 text-xs">
                      累計 {t.timeSpent || 0}分
                      {(t.timeSpent || 0) > (t.dailyTime?.[td] || 0) &&
                        <span className="text-slate-600">（昨日以前から継続）</span>}
                    </p>
                    {(t.memos || []).map((m, i) => (
                      <p key={i} className="text-slate-400 text-xs mt-0.5">📝 {m.text}</p>
                    ))}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-orange-400 text-xs font-medium">今日 {t.dailyTime?.[td] || 0}分</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pb-2 text-center">
          <p className="text-slate-700 text-xs">データは30日間保存 · プライベート保存</p>
        </div>
      </div>
    </div>
  );

  // ── Shell ─────────────────────────────────────────────────────────────────
  return (
    <div className="bg-slate-900 flex flex-col"
      style={{ minHeight: "100vh", maxWidth: "100%", fontFamily: "system-ui,-apple-system,sans-serif" }}>
      {showForm && <TaskForm initial={editTask} onSave={addOrEdit} onClose={() => { setShowForm(false); setEditTask(null); }}/>}
      <div className="flex-1 overflow-hidden" style={{ paddingBottom: 64 }}>
        {view === "tasks"  && TasksScreen}
        {view === "timer"  && TimerScreen}
        {view === "review" && ReviewScreen}
      </div>
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-800/95 border-t border-slate-700/60"
        style={{ maxWidth: "100%", backdropFilter: "blur(8px)" }}>
        <div className="flex">
          {[{ id: "tasks", icon: "📋", label: "タスク" }, { id: "timer", icon: "⏱", label: "タイマー" }, { id: "review", icon: "📊", label: "振り返り" }].map(tab => (
            <button key={tab.id} onClick={() => setView(tab.id)}
              className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-colors ${view === tab.id ? "text-orange-400" : "text-slate-500 hover:text-slate-400"}`}>
              <span className="text-lg leading-none">{tab.icon}</span>
              <span className="text-xs font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
