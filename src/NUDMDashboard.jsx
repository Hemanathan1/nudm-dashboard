import { useState, useMemo, useRef, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, Legend
} from "recharts";
import rawData from "./properties.json";

const CITIES = ["All Cities","Delhi","Mumbai","Pune","Bengaluru","Chennai","Hyderabad","Ahmedabad","Kolkata","Jaipur","Lucknow"];
const BAR_COLORS = ["#378ADD","#639922","#E24B4A","#BA7517","#7F77DD","#D85A30","#1D9E75","#D4537E","#888780","#3B6D11"];

function fmt(n) {
  if (n >= 1e7) return "₹" + (n / 1e7).toFixed(2) + " Cr";
  if (n >= 1e5) return "₹" + (n / 1e5).toFixed(1) + " L";
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function KPICard({ label, value, sub, color }) {
  return (
    <div style={{
      background: "var(--color-bg)",
      border: "0.5px solid var(--color-border)",
      borderRadius: 12,
      padding: "16px 18px",
      display: "flex",
      flexDirection: "column",
      gap: 6,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: color }} />
        <span style={{ fontSize: 12, color: "var(--color-muted)" }}>{label}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 500, color: "var(--color-text)", lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>
      <div style={{ fontSize: 11, color: "var(--color-hint)" }}>{sub}</div>
    </div>
  );
}

function ChatMsg({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start", marginBottom: 8 }}>
      <div style={{
        maxWidth: "88%",
        padding: "9px 12px",
        borderRadius: isUser ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
        background: isUser ? "var(--color-info-bg)" : "var(--color-surface)",
        color: isUser ? "var(--color-info-text)" : "var(--color-text)",
        fontSize: 13,
        lineHeight: 1.55,
        whiteSpace: "pre-wrap",
      }}>
        {msg.content}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--color-bg)",
      border: "0.5px solid var(--color-border)",
      borderRadius: 8,
      padding: "10px 14px",
      fontSize: 12,
    }}>
      <div style={{ fontWeight: 500, marginBottom: 6, color: "var(--color-text)" }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: "var(--color-muted)", display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ width: 8, height: 8, borderRadius: 2, background: p.fill }} />
          {p.name}: <span style={{ color: "var(--color-text)", fontWeight: 500 }}>
            {p.name === "Collection" ? fmt(p.value * 1e5) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function NUDMDashboard() {
  const [city, setCity] = useState("All Cities");
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! Ask me anything about property data across the 10 cities." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  const filtered = useMemo(() =>
    city === "All Cities" ? rawData : rawData.filter(p => p.tenant === city),
    [city]
  );

  const kpis = useMemo(() => {
    const total = filtered.length;
    const approved = filtered.filter(p => p.status === "Approved").length;
    const rejected = filtered.filter(p => p.status === "Rejected").length;
    const collection = filtered.reduce((s, p) => s + p.collection_inr, 0);
    return { total, approved, rejected, collection };
  }, [filtered]);

  const chartData = useMemo(() => {
    const map = {};
    rawData.forEach(p => {
      if (!map[p.tenant]) map[p.tenant] = { city: p.tenant, collection: 0, Approved: 0, Rejected: 0, Pending: 0 };
      map[p.tenant].collection += p.collection_inr;
      if (p.status === "Approved") map[p.tenant].Approved++;
      if (p.status === "Rejected") map[p.tenant].Rejected++;
      if (p.status === "Pending") map[p.tenant].Pending++;
    });
    return Object.values(map).sort((a, b) => b.collection - a.collection).map(d => ({
      ...d,
      Collection: parseFloat((d.collection / 1e5).toFixed(1))
    }));
  }, []);

  const summary = useMemo(() => {
    const map = {};
    rawData.forEach(p => {
      if (!map[p.tenant]) map[p.tenant] = { total: 0, approved: 0, rejected: 0, pending: 0, collection: 0 };
      map[p.tenant].total++;
      if (p.status === "Approved") { map[p.tenant].approved++; map[p.tenant].collection += p.collection_inr; }
      if (p.status === "Rejected") map[p.tenant].rejected++;
      if (p.status === "Pending") map[p.tenant].pending++;
    });
    return Object.entries(map).map(([c, s]) =>
      `${c}: total=${s.total}, approved=${s.approved}, rejected=${s.rejected}, pending=${s.pending}, collection=₹${(s.collection / 1e5).toFixed(1)}L`
    ).join("\n");
  }, []);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const question = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: question }]);
    setLoading(true);

    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [
            {
              role: "system",
              content: `You are a data analyst for the UPYOG property tax platform in India. Answer concisely in 2-3 sentences using only this data:\n${summary}`
            },
            { role: "user", content: question }
          ]
        })
      });
      const data = await res.json();
      const answer = data.choices?.[0]?.message?.content || "Sorry, I couldn't process that.";
      setMessages(prev => [...prev, { role: "assistant", content: answer }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: "Something went wrong. Please try again." }]);
    }
    setLoading(false);
  }

  const css = `
    :root {
      --color-bg: #ffffff;
      --color-surface: #f5f5f4;
      --color-border: rgba(0,0,0,0.1);
      --color-text: #1c1c1c;
      --color-muted: #6b7280;
      --color-hint: #9ca3af;
      --color-info-bg: #e6f1fb;
      --color-info-text: #185fa5;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --color-bg: #171717;
        --color-surface: #262626;
        --color-border: rgba(255,255,255,0.1);
        --color-text: #f5f5f5;
        --color-muted: #a3a3a3;
        --color-hint: #737373;
        --color-info-bg: #0c447c;
        --color-info-text: #b5d4f4;
      }
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', -apple-system, sans-serif; background: var(--color-surface); color: var(--color-text); }
    select { font-family: inherit; }
    input { font-family: inherit; }
    button { font-family: inherit; }
  `;

  return (
    <>
      <style>{css}</style>
      <div style={{ minHeight: "100vh", background: "var(--color-surface)" }}>

        {/* Topbar */}
        <div style={{
          background: "var(--color-bg)",
          borderBottom: "0.5px solid var(--color-border)",
          padding: "0 24px",
          height: 52,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#3B6D11" }} />
            <span style={{ fontSize: 14, fontWeight: 500 }}>UPYOG</span>
            <span style={{ color: "var(--color-hint)", margin: "0 2px" }}>/</span>
            <span style={{ fontSize: 14, color: "var(--color-muted)" }}>Property Tax Dashboard</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              fontSize: 12, padding: "4px 10px",
              borderRadius: 8, border: "0.5px solid var(--color-border)",
              color: "var(--color-muted)", background: "var(--color-surface)"
            }}>
              {kpis.total.toLocaleString()} records
            </div>
            <select
              value={city}
              onChange={e => setCity(e.target.value)}
              style={{
                fontSize: 13, padding: "5px 12px",
                borderRadius: 8, border: "0.5px solid var(--color-border)",
                background: "var(--color-bg)", color: "var(--color-text)",
                cursor: "pointer", outline: "none",
              }}
            >
              {CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* Main */}
        <div style={{ padding: "24px", maxWidth: 1100, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* City filter badge */}
          {city !== "All Cities" && (
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "var(--color-info-bg)", borderRadius: 8,
              padding: "6px 12px", alignSelf: "flex-start",
              fontSize: 13, color: "var(--color-info-text)",
            }}>
              Filtered: {city}
              <span
                onClick={() => setCity("All Cities")}
                style={{ cursor: "pointer", opacity: 0.6, fontSize: 16, lineHeight: 1 }}
              >×</span>
            </div>
          )}

          {/* KPI Cards */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 500, color: "var(--color-hint)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 8 }}>
              Overview
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
              <KPICard label="Total registered" value={kpis.total.toLocaleString()} sub={city === "All Cities" ? "across all 10 cities" : city} color="#378ADD" />
              <KPICard label="Approved" value={kpis.approved.toLocaleString()} sub={`${((kpis.approved / kpis.total) * 100).toFixed(1)}% approval rate`} color="#639922" />
              <KPICard label="Rejected" value={kpis.rejected.toLocaleString()} sub={`${((kpis.rejected / kpis.total) * 100).toFixed(1)}% rejection rate`} color="#E24B4A" />
              <KPICard label="Total collection" value={fmt(kpis.collection)} sub={`from ${kpis.approved} approved properties`} color="#BA7517" />
            </div>
          </div>

          {/* Charts + Chat */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16, alignItems: "start" }}>

            {/* Charts */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {/* Collection bar chart */}
              <div style={{ background: "var(--color-bg)", border: "0.5px solid var(--color-border)", borderRadius: 12, padding: "18px 20px" }}>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>Collection by city</div>
                <div style={{ fontSize: 12, color: "var(--color-hint)", marginBottom: 16 }}>Total tax collected (₹ lakhs)</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.12)" vertical={false} />
                    <XAxis dataKey="city" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}L`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="Collection" radius={[4, 4, 0, 0]} name="Collection">
                      {chartData.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Grouped status chart */}
              <div style={{ background: "var(--color-bg)", border: "0.5px solid var(--color-border)", borderRadius: 12, padding: "18px 20px" }}>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>Status breakdown</div>
                <div style={{ fontSize: 12, color: "var(--color-hint)", marginBottom: 12 }}>Approved / Rejected / Pending per city</div>
                <div style={{ display: "flex", gap: 14, marginBottom: 12, flexWrap: "wrap" }}>
                  {[["#639922", "Approved"], ["#E24B4A", "Rejected"], ["#BA7517", "Pending"]].map(([c, l]) => (
                    <div key={l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--color-muted)" }}>
                      <div style={{ width: 9, height: 9, borderRadius: 2, background: c }} />{l}
                    </div>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.12)" vertical={false} />
                    <XAxis dataKey="city" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="Approved" fill="#639922" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Rejected" fill="#E24B4A" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Pending" fill="#BA7517" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chat */}
            <div style={{
              background: "var(--color-bg)",
              border: "0.5px solid var(--color-border)",
              borderRadius: 12,
              padding: "18px 20px",
              display: "flex",
              flexDirection: "column",
              height: 480,
            }}>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>AI assistant</div>
              <div style={{ fontSize: 12, color: "var(--color-hint)", marginBottom: 12, borderBottom: "0.5px solid var(--color-border)", paddingBottom: 12 }}>
                Ask questions about the data
              </div>

              {/* Messages */}
              <div ref={chatRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
                {messages.map((m, i) => <ChatMsg key={i} msg={m} />)}
                {loading && (
                  <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 8 }}>
                    <div style={{ padding: "9px 12px", borderRadius: "12px 12px 12px 4px", background: "var(--color-surface)", fontSize: 13, color: "var(--color-hint)" }}>
                      Thinking…
                    </div>
                  </div>
                )}
              </div>

              {/* Quick chips */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "10px 0 8px" }}>
                {["Top collecting city?", "Mumbai rejections?", "Delhi approval %?", "Pune vs Jaipur?"].map(q => (
                  <div
                    key={q}
                    onClick={() => setInput(q)}
                    style={{
                      fontSize: 11, padding: "4px 10px", borderRadius: 20,
                      border: "0.5px solid var(--color-border)",
                      color: "var(--color-muted)", background: "var(--color-surface)",
                      cursor: "pointer",
                    }}
                  >{q}</div>
                ))}
              </div>

              {/* Input */}
              <div style={{ display: "flex", gap: 8, borderTop: "0.5px solid var(--color-border)", paddingTop: 10 }}>
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && sendMessage()}
                  placeholder="Ask about the data…"
                  style={{
                    flex: 1, fontSize: 13, padding: "8px 12px",
                    borderRadius: 8, border: "0.5px solid var(--color-border)",
                    background: "var(--color-surface)", color: "var(--color-text)",
                    outline: "none",
                  }}
                />
                <button
                  onClick={sendMessage}
                  disabled={loading || !input.trim()}
                  style={{
                    padding: "8px 14px", borderRadius: 8,
                    border: "0.5px solid var(--color-border)",
                    background: "var(--color-bg)", color: "var(--color-text)",
                    cursor: "pointer", fontSize: 13,
                    opacity: (!input.trim() || loading) ? 0.4 : 1,
                  }}
                >→</button>
              </div>
            </div>

          </div>

          {/* Footer */}
          <div style={{ textAlign: "center", fontSize: 12, color: "var(--color-hint)", paddingTop: 8 }}>
            NUDM — UPYOG Multi-Tenant Platform · National Institute of Urban Affairs · Built by Hemanathan Balaraman
          </div>
        </div>
      </div>
    </>
  );
}