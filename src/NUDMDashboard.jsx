import { useState, useMemo, useRef, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell
} from "recharts";
import rawData from "./properties.json";

// ── Colour palette ────────────────────────────────────────────────────────────
const COLORS = {
  bg: "#0a0f1e",
  card: "#0f1729",
  border: "#1e2d4a",
  accent: "#00d4ff",
  green: "#00e5a0",
  red: "#ff4d6d",
  yellow: "#ffd166",
  text: "#e2e8f0",
  muted: "#64748b",
  approved: "#00e5a0",
  rejected: "#ff4d6d",
  pending: "#ffd166",
};

const CITY_COLORS = [
  "#00d4ff","#00e5a0","#ff4d6d","#ffd166","#a78bfa",
  "#fb7185","#34d399","#60a5fa","#f472b6","#facc15"
];

const CITIES = [
  "All Cities","Delhi","Mumbai","Pune","Bengaluru","Chennai",
  "Hyderabad","Ahmedabad","Kolkata","Jaipur","Lucknow"
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmt(n) {
  if (n >= 1e7) return `₹${(n/1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n/1e5).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function buildSummary(data) {
  const cities = {};
  data.forEach(p => {
    if (!cities[p.tenant]) cities[p.tenant] = { total:0, approved:0, rejected:0, pending:0, collection:0 };
    const c = cities[p.tenant];
    c.total++;
    if (p.status === "Approved")  { c.approved++;  c.collection += p.collection_inr; }
    if (p.status === "Rejected")  c.rejected++;
    if (p.status === "Pending")   c.pending++;
  });
  const top = Object.entries(cities).sort((a,b) => b[1].collection - a[1].collection)[0];
  return { cities, topCity: top[0], topCollection: top[1].collection };
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KPICard({ label, value, sub, color, icon }) {
  return (
    <div style={{
      background: COLORS.card,
      border: `1px solid ${COLORS.border}`,
      borderTop: `3px solid ${color}`,
      borderRadius: 12,
      padding: "20px 24px",
      display: "flex", flexDirection: "column", gap: 8,
      boxShadow: `0 4px 24px rgba(0,0,0,0.3)`,
      transition: "transform 0.2s",
    }}
    onMouseEnter={e => e.currentTarget.style.transform = "translateY(-3px)"}
    onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
    >
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontSize:13, color: COLORS.muted, letterSpacing:"0.05em", textTransform:"uppercase" }}>{label}</span>
        <span style={{ fontSize:22 }}>{icon}</span>
      </div>
      <div style={{ fontSize:28, fontWeight:700, color, fontFamily:"'Courier New', monospace" }}>{value}</div>
      {sub && <div style={{ fontSize:12, color: COLORS.muted }}>{sub}</div>}
    </div>
  );
}

// ── Chat Message ──────────────────────────────────────────────────────────────
function ChatMsg({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{
      display:"flex", justifyContent: isUser ? "flex-end" : "flex-start",
      marginBottom: 12,
    }}>
      <div style={{
        maxWidth:"80%", padding:"10px 14px", borderRadius: isUser ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
        background: isUser ? COLORS.accent : COLORS.border,
        color: isUser ? "#0a0f1e" : COLORS.text,
        fontSize: 14, lineHeight: 1.6,
        fontWeight: isUser ? 600 : 400,
        whiteSpace: "pre-wrap",
      }}>
        {msg.content}
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function NUDMDashboard() {
  const [city, setCity] = useState("All Cities");
  const [messages, setMessages] = useState([
    { role:"assistant", content:"👋 Hi! I'm your UPYOG AI assistant. Ask me anything about the property data — collections, approvals, city comparisons, and more." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  // Filter data
  const filtered = useMemo(() =>
    city === "All Cities" ? rawData : rawData.filter(p => p.tenant === city),
    [city]
  );

  // KPIs
  const kpis = useMemo(() => {
    const total = filtered.length;
    const approved = filtered.filter(p => p.status === "Approved").length;
    const rejected = filtered.filter(p => p.status === "Rejected").length;
    const collection = filtered.reduce((s, p) => s + p.collection_inr, 0);
    return { total, approved, rejected, collection };
  }, [filtered]);

  // Chart data — always all cities
  const chartData = useMemo(() => {
    const map = {};
    rawData.forEach(p => {
      if (!map[p.tenant]) map[p.tenant] = { city: p.tenant, collection: 0, approved: 0, rejected: 0, pending: 0 };
      map[p.tenant].collection += p.collection_inr;
      if (p.status === "Approved") map[p.tenant].approved++;
      if (p.status === "Rejected") map[p.tenant].rejected++;
      if (p.status === "Pending")  map[p.tenant].pending++;
    });
    return Object.values(map).sort((a,b) => b.collection - a.collection);
  }, []);

  // Scroll chat to bottom
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  // AI Chat
  async function sendMessage() {
    if (!input.trim() || loading) return;
    const question = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role:"user", content: question }]);
    setLoading(true);

    const summary = buildSummary(rawData);
    const summaryText = Object.entries(summary.cities).map(([c, s]) =>
      `${c}: total=${s.total}, approved=${s.approved}, rejected=${s.rejected}, pending=${s.pending}, collection=₹${s.collection.toFixed(2)}`
    ).join("\n");

    const systemPrompt = `You are a data analyst for the UPYOG multi-tenant property tax platform in India. 
You have access to property data from 10 Indian cities. Answer questions concisely and accurately using only the data provided.

DATA SUMMARY (1000 total records):
${summaryText}

Top collecting city: ${summary.topCity} (₹${summary.topCollection.toFixed(2)})

Rules:
- Answer in 2-4 sentences max
- Use ₹ symbol for amounts
- Be precise with numbers
- If a question is not about this data, politely redirect`;

    try {
      const response = await fetch(
  "https://api.groq.com/openai/v1/chat/completions",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question }
      ]
    })
  }
);
const data = await response.json();
console.log("Groq Response:", JSON.stringify(data));
const answer = data.choices?.[0]?.message?.content || "Sorry, I couldn't process that.";
      setMessages(prev => [...prev, { role:"assistant", content: answer }]);
    } catch (e) {
      setMessages(prev => [...prev, { role:"assistant", content: "⚠️ API error. Please check your API key in the .env file." }]);
    }
    setLoading(false);
  }

  const pendingCount = filtered.filter(p => p.status === "Pending").length;

  return (
    <div style={{
      minHeight:"100vh", background: COLORS.bg, color: COLORS.text,
      fontFamily:"'IBM Plex Sans', 'Segoe UI', sans-serif",
      padding: "0 0 40px 0",
    }}>

      {/* Header */}
      <div style={{
        background: COLORS.card,
        borderBottom: `1px solid ${COLORS.border}`,
        padding: "20px 32px",
        display:"flex", alignItems:"center", justifyContent:"space-between",
        position:"sticky", top:0, zIndex:100,
      }}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:8, height:8, borderRadius:"50%", background: COLORS.accent, boxShadow:`0 0 10px ${COLORS.accent}` }} />
            <span style={{ fontSize:11, color: COLORS.accent, letterSpacing:"0.15em", textTransform:"uppercase", fontWeight:600 }}>UPYOG Platform</span>
          </div>
          <h1 style={{ margin:"4px 0 0", fontSize:22, fontWeight:700, letterSpacing:"-0.02em" }}>
            Property Tax Analytics Dashboard
          </h1>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ fontSize:13, color: COLORS.muted }}>Tenant:</span>
          <select
            value={city}
            onChange={e => setCity(e.target.value)}
            style={{
              background: COLORS.border, color: COLORS.text, border: `1px solid ${COLORS.accent}`,
              borderRadius:8, padding:"8px 14px", fontSize:14, cursor:"pointer", outline:"none",
              fontFamily:"inherit",
            }}
          >
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div style={{
            padding:"6px 14px", borderRadius:8, background:"rgba(0,212,255,0.1)",
            border:`1px solid ${COLORS.border}`, fontSize:13, color: COLORS.muted,
          }}>
            📊 {rawData.length.toLocaleString()} Records
          </div>
        </div>
      </div>

      <div style={{ padding:"28px 32px", display:"flex", flexDirection:"column", gap:28 }}>

        {/* City badge */}
        {city !== "All Cities" && (
          <div style={{
            display:"inline-flex", alignItems:"center", gap:8,
            background:"rgba(0,212,255,0.08)", border:`1px solid rgba(0,212,255,0.3)`,
            borderRadius:8, padding:"8px 16px", alignSelf:"flex-start",
          }}>
            <span style={{ fontSize:16 }}>🏙️</span>
            <span style={{ color: COLORS.accent, fontWeight:600 }}>{city}</span>
            <span style={{ color: COLORS.muted, fontSize:13 }}>— filtered view</span>
            <button onClick={() => setCity("All Cities")} style={{
              marginLeft:8, background:"none", border:"none", color: COLORS.muted,
              cursor:"pointer", fontSize:16, padding:0,
            }}>✕</button>
          </div>
        )}

        {/* KPI Cards */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4, 1fr)", gap:16 }}>
          <KPICard
            label="Total Registered"
            value={kpis.total.toLocaleString()}
            sub={`across ${city === "All Cities" ? "10 cities" : city}`}
            color={COLORS.accent}
            icon="🏘️"
          />
          <KPICard
            label="Total Approved"
            value={kpis.approved.toLocaleString()}
            sub={`${((kpis.approved/kpis.total)*100).toFixed(1)}% approval rate`}
            color={COLORS.green}
            icon="✅"
          />
          <KPICard
            label="Total Rejected"
            value={kpis.rejected.toLocaleString()}
            sub={`${pendingCount} pending review`}
            color={COLORS.red}
            icon="❌"
          />
          <KPICard
            label="Total Collection"
            value={fmt(kpis.collection)}
            sub={`from ${kpis.approved} approved properties`}
            color={COLORS.yellow}
            icon="💰"
          />
        </div>

        {/* Charts + Chat */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 400px", gap:20 }}>

          {/* Charts */}
          <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

            {/* Bar Chart — Total Collection */}
            <div style={{
              background: COLORS.card, border:`1px solid ${COLORS.border}`,
              borderRadius:12, padding:"20px 24px",
            }}>
              <h2 style={{ margin:"0 0 16px", fontSize:15, fontWeight:600, color: COLORS.text }}>
                💰 Total Collection per City
              </h2>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} margin={{ top:4, right:16, left:0, bottom:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                  <XAxis dataKey="city" tick={{ fill: COLORS.muted, fontSize:11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: COLORS.muted, fontSize:11 }} axisLine={false} tickLine={false}
                    tickFormatter={v => `₹${(v/1e5).toFixed(0)}L`} />
                  <Tooltip
                    contentStyle={{ background: COLORS.card, border:`1px solid ${COLORS.border}`, borderRadius:8 }}
                    labelStyle={{ color: COLORS.accent, fontWeight:600 }}
                    formatter={v => [fmt(v), "Collection"]}
                  />
                  <Bar dataKey="collection" radius={[4,4,0,0]}>
                    {chartData.map((_, i) => <Cell key={i} fill={CITY_COLORS[i % CITY_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Grouped Bar Chart — Status per city */}
            <div style={{
              background: COLORS.card, border:`1px solid ${COLORS.border}`,
              borderRadius:12, padding:"20px 24px",
            }}>
              <h2 style={{ margin:"0 0 16px", fontSize:15, fontWeight:600, color: COLORS.text }}>
                📊 Approved / Rejected / Pending per City
              </h2>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} margin={{ top:4, right:16, left:0, bottom:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                  <XAxis dataKey="city" tick={{ fill: COLORS.muted, fontSize:11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: COLORS.muted, fontSize:11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: COLORS.card, border:`1px solid ${COLORS.border}`, borderRadius:8 }}
                    labelStyle={{ color: COLORS.accent, fontWeight:600 }}
                  />
                  <Legend wrapperStyle={{ fontSize:12, color: COLORS.muted }} />
                  <Bar dataKey="approved" name="Approved" fill={COLORS.green} radius={[3,3,0,0]} />
                  <Bar dataKey="rejected" name="Rejected" fill={COLORS.red} radius={[3,3,0,0]} />
                  <Bar dataKey="pending"  name="Pending"  fill={COLORS.yellow} radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Chat */}
          <div style={{
            background: COLORS.card, border:`1px solid ${COLORS.border}`,
            borderRadius:12, display:"flex", flexDirection:"column", height:"fit-content",
            minHeight: 520,
          }}>
            {/* Chat Header */}
            <div style={{
              padding:"16px 20px", borderBottom:`1px solid ${COLORS.border}`,
              display:"flex", alignItems:"center", gap:10,
            }}>
              <div style={{
                width:36, height:36, borderRadius:"50%",
                background:`linear-gradient(135deg, ${COLORS.accent}, #6366f1)`,
                display:"flex", alignItems:"center", justifyContent:"center", fontSize:16,
              }}>🤖</div>
              <div>
                <div style={{ fontWeight:600, fontSize:14 }}>UPYOG AI Assistant</div>
                <div style={{ fontSize:11, color: COLORS.green, display:"flex", alignItems:"center", gap:4 }}>
                  <div style={{ width:6, height:6, borderRadius:"50%", background: COLORS.green }} />
                  Online — powered by Claude
                </div>
              </div>
            </div>

            {/* Messages */}
            <div ref={chatRef} style={{
              flex:1, padding:"16px 20px", overflowY:"auto",
              display:"flex", flexDirection:"column", minHeight:320, maxHeight:400,
            }}>
              {messages.map((m, i) => <ChatMsg key={i} msg={m} />)}
              {loading && (
                <div style={{ display:"flex", justifyContent:"flex-start", marginBottom:12 }}>
                  <div style={{
                    padding:"10px 14px", borderRadius:"16px 16px 16px 4px",
                    background: COLORS.border, fontSize:14, color: COLORS.muted,
                  }}>
                    ⏳ Thinking...
                  </div>
                </div>
              )}
            </div>

            {/* Sample questions */}
            <div style={{ padding:"0 20px 12px", display:"flex", flexWrap:"wrap", gap:6 }}>
              {[
                "Top collecting city?",
                "Mumbai rejections?",
                "Delhi approval %?",
                "Pune vs Jaipur?",
              ].map(q => (
                <button key={q} onClick={() => setInput(q)} style={{
                  background:"rgba(0,212,255,0.08)", border:`1px solid rgba(0,212,255,0.2)`,
                  color: COLORS.accent, borderRadius:20, padding:"4px 10px", fontSize:11,
                  cursor:"pointer", fontFamily:"inherit",
                }}>{q}</button>
              ))}
            </div>

            {/* Input */}
            <div style={{
              padding:"12px 20px 16px",
              borderTop:`1px solid ${COLORS.border}`,
              display:"flex", gap:8,
            }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()}
                placeholder="Ask about the data..."
                style={{
                  flex:1, background: COLORS.border, border:`1px solid ${COLORS.border}`,
                  borderRadius:8, padding:"10px 14px", color: COLORS.text, fontSize:13,
                  outline:"none", fontFamily:"inherit",
                }}
                onFocus={e => e.target.style.borderColor = COLORS.accent}
                onBlur={e => e.target.style.borderColor = COLORS.border}
              />
              <button onClick={sendMessage} disabled={loading || !input.trim()} style={{
                background: COLORS.accent, color:"#0a0f1e", border:"none",
                borderRadius:8, padding:"10px 16px", cursor:"pointer", fontSize:16,
                opacity: (!input.trim() || loading) ? 0.5 : 1,
                transition:"opacity 0.2s",
              }}>➤</button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          textAlign:"center", color: COLORS.muted, fontSize:12,
          borderTop:`1px solid ${COLORS.border}`, paddingTop:20,
        }}>
          NUDM — UPYOG Multi-Tenant Platform · National Institute of Urban Affairs ·
          Built by Hemanathan Balaraman
        </div>
      </div>
    </div>
  );
}