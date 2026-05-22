import { useState, useEffect, useRef } from "react";

// Cole aqui a URL do seu Google Apps Script Web App (termina em /exec)
const SHEETS_WEBHOOK_URL = import.meta.env.VITE_SHEETS_WEBHOOK_URL || "";

const subscales = [
  {
    id: 1, title: "Características Gerais", subtitle: null, phrase: null, emoji: "📊", color: "#6366f1",
    questions: [
      "Eu adio as coisas e elas acabam não sendo feitas.",
      "Enquanto eu procrastino, eu continuo pensando sobre o que eu deveria estar fazendo.",
      "Outras pessoas ficam me cobrando por procrastinar.",
      "Minha procrastinação faz com que eu me atrase para muitas coisas.",
      "Eu invento desculpas para não começar.",
    ],
  },
  {
    id: 2, title: "Evitativo", subtitle: '"não quero sentir nenhum desconforto"',
    phrase: "Você tende a evitar situações que causam estresse ou desconforto, preferindo adiar o que é difícil.",
    emoji: "🛡️", color: "#ec4899",
    questions: [
      "Eu evito situações e tarefas estressantes.",
      "Quando uma tarefa me estressa, eu espero até o último minuto para fazê-la.",
      "Eu ignoro tarefas desagradáveis até o último minuto.",
      "Eu evito más notícias.",
      "Eu evito informações que eu não quero realmente ouvir.",
    ],
  },
  {
    id: 3, title: "Desorganizado", subtitle: '"tenho tempo sobrando para fazer isso tudo"',
    phrase: "Você tem dificuldade em estimar tempo e se organizar, o que leva ao acúmulo de tarefas.",
    emoji: "📅", color: "#f59e0b",
    questions: [
      "Eu digo para mim mesmo que tenho bastante tempo, mesmo quando isso não é verdade.",
      "Eu tenho problemas para me organizar.",
      "Eu subestimo quanto tempo irei demorar para fazer as coisas.",
      "Eu superestimo quanto tempo tenho disponível para fazer as coisas.",
      "Eu adio tarefas porque não consigo me concentrar.",
    ],
  },
  {
    id: 4, title: "Indeciso", subtitle: '"preciso ter certeza para poder seguir adiante"',
    phrase: "Você adia decisões e tarefas por medo de errar ou não estar preparado o suficiente.",
    emoji: "⚖️", color: "#14b8a6",
    questions: [
      "Eu hesito porque tenho medo de cometer um erro ou falhar.",
      "Eu evito fazer coisas que as outras pessoas possam não gostar.",
      "Eu evito coisas não tenho certeza sobre como fazer.",
      "Dúvidas sobre minha capacidade e incerteza me fazem adiar tarefas difíceis.",
      "Eu não estou sempre certo sobre que decisão tomar, então eu adio o máximo possível.",
    ],
  },
  {
    id: 5, title: "Interpessoal", subtitle: '"ninguém me diz o que devo fazer!"',
    phrase: "Você procrastina como forma de resistência — não gosta que outros determinem o que fazer.",
    emoji: "🎭", color: "#ef4444",
    questions: [
      "Eu odeio que me digam o que fazer.",
      "Eu procrastino intencionalmente quando outros me dizem o que fazer.",
      'Eu mostro para as outras pessoas o meu desprazer ao "me enrolar".',
      "Eu concordo em fazer coisas para os outros, mas depois eu me arrependo.",
      "É difícil, para mim, dizer não a outras pessoas.",
    ],
  },
  {
    id: 6, title: "Tudo ou Nada", subtitle: '"se não for sair perfeito, melhor deixar para depois"',
    phrase: "Seu perfeccionismo paralisa — ou é tudo impecável, ou você nem começa.",
    emoji: "💎", color: "#8b5cf6",
    questions: [
      "Eu assumo mais do que eu consigo administrar.",
      "Se eu não consigo fazer algo perfeitamente, eu nem começo a fazer.",
      "Eu me sinto sobrecarregado quando há muito para fazer.",
      "Ou eu dou o meu máximo ou eu adio as coisas totalmente.",
      "Às vezes, trabalho tão arduamente que eu me esgoto.",
    ],
  },
  {
    id: 7, title: "Hedonista", subtitle: '"sigo a lei do menor esforço"',
    phrase: "Você busca prazer imediato e tem dificuldade em trocar diversão por responsabilidades.",
    emoji: "🎮", color: "#06b6d4",
    questions: [
      "Eu fico buscando diversão ao invés de trabalhar.",
      "Quando eu não me sinto motivado, eu não ajo.",
      "É difícil, para mim, parar de fazer algo divertido ou relaxante e retomar as tarefas.",
      "Eu evito tarefas desagradáveis até que alguém as faça por mim.",
      "Eu não tenho nenhum motivo real para procrastinar.",
    ],
  },
];

const domains = ["No trabalho", "Em casa", "Na escola", "Nos relacionamentos", "Comigo mesmo"];
const scaleLabels = [
  { value: 0, label: "Nunca" },
  { value: 1, label: "Às vezes" },
  { value: 2, label: "Frequentemente" },
  { value: 3, label: "Muito frequente" },
];

function getSeverity(score) {
  if (score <= 35) return { level: "Normal", color: "#22c55e", description: "Não se preocupe com isso. Você não procrastina o suficiente para que isso seja um problema." };
  if (score <= 60) return { level: "Leve", color: "#f59e0b", description: "Você ainda consegue dar um jeito de fazer as coisas, mas o estresse está lhe atingindo. Você poderia se sair muito melhor se não procrastinasse." };
  if (score <= 70) return { level: "Moderado", color: "#f97316", description: "A sua procrastinação é um problema. Não apenas você sabe que procrastina, mas também as pessoas que conhecem você sabem disso." };
  return { level: "Severo", color: "#ef4444", description: "É hora de fazer sérias mudanças. A procrastinação está impactando significativamente sua vida." };
}

function getTopProfile(scores) {
  let maxScore = 0, maxIdx = 1;
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > maxScore) { maxScore = scores[i]; maxIdx = i; }
  }
  return maxIdx;
}

export default function App() {
  const [screen, setScreen] = useState("intro");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [currentSubscale, setCurrentSubscale] = useState(0);
  const [answers, setAnswers] = useState(subscales.map((s) => s.questions.map(() => null)));
  const [selectedDomains, setSelectedDomains] = useState(subscales.map(() => []));
  const [animatingIn, setAnimatingIn] = useState(false);
  const [sheetsStatus, setSheetsStatus] = useState("idle");
  const sentRef = useRef(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (screen === "quiz") {
      setAnimatingIn(true);
      const t = setTimeout(() => setAnimatingIn(false), 400);
      return () => clearTimeout(t);
    }
  }, [currentSubscale, screen]);

  const allAnswered = answers[currentSubscale].every((a) => a !== null);

  function handleAnswer(qIdx, value) {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentSubscale] = [...next[currentSubscale]];
      next[currentSubscale][qIdx] = value;
      return next;
    });
  }

  function toggleDomain(dIdx) {
    setSelectedDomains((prev) => {
      const next = [...prev];
      next[currentSubscale] = [...next[currentSubscale]];
      if (next[currentSubscale].includes(dIdx)) {
        next[currentSubscale] = next[currentSubscale].filter((d) => d !== dIdx);
      } else {
        next[currentSubscale] = [...next[currentSubscale], dIdx];
      }
      return next;
    });
  }

  function nextSubscale() {
    if (currentSubscale < subscales.length - 1) {
      setCurrentSubscale((c) => c + 1);
      containerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setScreen("result");
    }
  }

  function prevSubscale() {
    if (currentSubscale > 0) {
      setCurrentSubscale((c) => c - 1);
      containerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function restart() {
    setScreen("intro");
    setCurrentSubscale(0);
    setUserName("");
    setUserEmail("");
    setAnswers(subscales.map((s) => s.questions.map(() => null)));
    setSelectedDomains(subscales.map(() => []));
    setSheetsStatus("idle");
    sentRef.current = false;
  }

  const subscaleScores = answers.map((sub) => sub.reduce((sum, v) => sum + (v || 0), 0));
  const totalScore = subscaleScores.reduce((a, b) => a + b, 0);
  const severity = getSeverity(totalScore);
  const topProfileIdx = getTopProfile(subscaleScores);
  const topProfile = subscales[topProfileIdx];

  // Auto-envia para Google Sheets via Apps Script webhook (só dispara se URL configurada)
  useEffect(() => {
    if (screen !== "result" || sentRef.current || !SHEETS_WEBHOOK_URL) return;
    sentRef.current = true;
    setSheetsStatus("sending");

    const payload = {
      timestamp: new Date().toISOString(),
      nome: userName,
      email: userEmail,
      escoreTotal: totalScore,
      classificacao: severity.level,
      perfilDominante: topProfile.title,
      caracteristicasGerais: subscaleScores[0],
      evitativo: subscaleScores[1],
      desorganizado: subscaleScores[2],
      indeciso: subscaleScores[3],
      interpessoal: subscaleScores[4],
      tudoOuNada: subscaleScores[5],
      hedonista: subscaleScores[6],
      dominiosEvitativo: selectedDomains[1].map((i) => domains[i]).join(", "),
      dominiosDesorganizado: selectedDomains[2].map((i) => domains[i]).join(", "),
      dominiosIndeciso: selectedDomains[3].map((i) => domains[i]).join(", "),
      dominiosInterpessoal: selectedDomains[4].map((i) => domains[i]).join(", "),
      dominiosTudoOuNada: selectedDomains[5].map((i) => domains[i]).join(", "),
      dominiosHedonista: selectedDomains[6].map((i) => domains[i]).join(", "),
    };

    fetch(SHEETS_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    })
      .then(() => setSheetsStatus("sent"))
      .catch(() => setSheetsStatus("error"));
  }, [screen]);

  function buildEmailBody() {
    const ranking = subscales.slice(1)
      .map((s, i) => ({ title: s.title, score: subscaleScores[i + 1] }))
      .sort((a, b) => b.score - a.score)
      .map((p) => `  - ${p.title}: ${p.score}/15`)
      .join("\n");

    return [
      `Ola ${userName}!`,
      "",
      "Aqui esta o resultado do seu Inventario de Procrastinacao:",
      "",
      `ESCORE TOTAL: ${totalScore}/105`,
      `CLASSIFICACAO: ${severity.level}`,
      "",
      severity.description,
      "",
      `PERFIL DOMINANTE: ${topProfile.title}`,
      topProfile.phrase || "",
      "",
      "DETALHAMENTO POR SUBESCALA:",
      `  - Caracteristicas Gerais: ${subscaleScores[0]}/15`,
      ranking,
      "",
      "ESCALA:",
      "  0-35 = Normal",
      "  36-60 = Leve",
      "  61-70 = Moderado",
      "  71-105 = Severo",
      "",
      "---",
      "Inventario de Procrastinacao",
      "Psicologa Anna Paula Magalhaes",
    ].join("\n");
  }

  function openMailto() {
    const subject = encodeURIComponent(`Resultado do Inventario de Procrastinacao - ${userName}`);
    const body = encodeURIComponent(buildEmailBody());
    const mailto = `mailto:psi.annapaulamagalhaes@gmail.com?subject=${subject}&body=${body}`;
    window.open(mailto, "_blank");
  }

  // ===================== INTRO =====================
  if (screen === "intro") {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(160deg, #0f0b2e 0%, #1a1145 40%, #2d1b69 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
        <div style={{ maxWidth: 520, width: "100%", textAlign: "center" }}>
          <div style={{ fontSize: 64, marginBottom: 16, animation: "float 3s ease-in-out infinite" }}>⏳</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: "#fff", marginBottom: 8, letterSpacing: "-0.5px", lineHeight: 1.2 }}>Inventário de Procrastinação</h1>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginBottom: 28, letterSpacing: "2px", textTransform: "uppercase" }}>Descubra seu perfil</p>

          <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "28px 24px", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.08)", marginBottom: 32, textAlign: "left" }}>
            <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 15, lineHeight: 1.7, margin: 0 }}>
              Para cada item, avalie com que frequência os problemas com procrastinação ocorrem na sua vida pessoal, na escola, no trabalho e em casa.
            </p>
            <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 8 }}>
              {scaleLabels.map((s) => (
                <div key={s.value} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ width: 32, height: 32, borderRadius: 10, background: `rgba(99,102,241,${0.15 + s.value * 0.25})`, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 }}>{s.value}</span>
                  <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 14 }}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 24, textAlign: "left", background: "rgba(255,255,255,0.06)", borderRadius: 16, padding: "20px 24px", border: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <label style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 600, display: "block", marginBottom: 10 }}>Qual é o seu nome?</label>
              <input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="Digite seu nome aqui..."
                style={{ width: "100%", padding: "14px 16px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.05)", color: "#fff", fontSize: 16, fontWeight: 500, outline: "none", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 600, display: "block", marginBottom: 10 }}>Qual é o seu e-mail?</label>
              <input type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} placeholder="seu@email.com"
                style={{ width: "100%", padding: "14px 16px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.05)", color: "#fff", fontSize: 16, fontWeight: 500, outline: "none", boxSizing: "border-box" }} />
            </div>
          </div>

          <button onClick={() => { if (userName.trim() && userEmail.trim()) setScreen("quiz"); }} disabled={!userName.trim() || !userEmail.trim()}
            style={{ background: (userName.trim() && userEmail.trim()) ? "linear-gradient(135deg, #6366f1, #8b5cf6)" : "rgba(255,255,255,0.08)", color: (userName.trim() && userEmail.trim()) ? "#fff" : "rgba(255,255,255,0.25)", border: "none", borderRadius: 16, padding: "18px 48px", fontSize: 17, fontWeight: 700, cursor: (userName.trim() && userEmail.trim()) ? "pointer" : "default", transition: "all 0.3s", boxShadow: (userName.trim() && userEmail.trim()) ? "0 4px 24px rgba(99,102,241,0.4)" : "none" }}>
            Começar
          </button>
          <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 12, marginTop: 20 }}>35 perguntas · ~5 minutos</p>
        </div>
        <style>{`@keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }`}</style>
      </div>
    );
  }

  // ===================== QUIZ =====================
  if (screen === "quiz") {
    const sub = subscales[currentSubscale];
    const progress = (currentSubscale / subscales.length) * 100;
    const answeredCount = answers[currentSubscale].filter((a) => a !== null).length;

    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(160deg, #0f0b2e 0%, #1a1145 40%, #2d1b69 100%)", fontFamily: "'Segoe UI', system-ui, sans-serif", display: "flex", flexDirection: "column" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,11,46,0.95)", backdropFilter: "blur(10px)", padding: "12px 20px 8px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, textTransform: "uppercase", letterSpacing: "1.5px" }}>Subescala {currentSubscale + 1} de {subscales.length}</span>
            <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 12 }}>{answeredCount}/5 respondidas</span>
          </div>
          <div style={{ height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 4, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progress + (answeredCount / 5) * (100 / subscales.length)}%`, background: `linear-gradient(90deg, ${sub.color}, ${sub.color}cc)`, borderRadius: 4, transition: "width 0.5s ease" }} />
          </div>
        </div>

        <div ref={containerRef} style={{ flex: 1, overflowY: "auto", padding: "20px 20px 100px" }}>
          <div style={{ textAlign: "center", marginBottom: 28, opacity: animatingIn ? 0 : 1, transform: animatingIn ? "translateY(20px)" : "translateY(0)", transition: "all 0.4s ease" }}>
            <span style={{ fontSize: 40 }}>{sub.emoji}</span>
            <h2 style={{ color: "#fff", fontSize: 24, fontWeight: 800, margin: "8px 0 4px" }}>{sub.title}</h2>
            {sub.subtitle && <p style={{ color: `${sub.color}cc`, fontSize: 14, fontStyle: "italic", margin: 0 }}>{sub.subtitle}</p>}
          </div>

          <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
            {sub.questions.map((q, qIdx) => {
              const qNum = currentSubscale * 5 + qIdx + 1;
              return (
                <div key={qIdx} style={{ background: "rgba(255,255,255,0.05)", borderRadius: 16, padding: "20px", border: answers[currentSubscale][qIdx] !== null ? `1px solid ${sub.color}44` : "1px solid rgba(255,255,255,0.06)", transition: "all 0.3s", opacity: animatingIn ? 0 : 1, transform: animatingIn ? "translateY(15px)" : "translateY(0)", transitionDelay: `${qIdx * 60}ms` }}>
                  <p style={{ color: "rgba(255,255,255,0.9)", fontSize: 15, lineHeight: 1.6, margin: "0 0 14px" }}>
                    <span style={{ color: sub.color, fontWeight: 700, marginRight: 8 }}>{qNum}.</span>{q}
                  </p>
                  <div style={{ display: "flex", gap: 8 }}>
                    {scaleLabels.map((s) => {
                      const selected = answers[currentSubscale][qIdx] === s.value;
                      return (
                        <button key={s.value} onClick={() => handleAnswer(qIdx, s.value)}
                          style={{ flex: 1, padding: "10px 4px", borderRadius: 12, border: "none", background: selected ? sub.color : "rgba(255,255,255,0.06)", color: selected ? "#fff" : "rgba(255,255,255,0.5)", fontSize: 11, fontWeight: selected ? 700 : 500, cursor: "pointer", transition: "all 0.2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                          <span style={{ fontSize: 16, fontWeight: 800 }}>{s.value}</span>
                          <span style={{ fontSize: 10, opacity: 0.8 }}>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {allAnswered && (
              <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 16, padding: "20px", border: "1px solid rgba(255,255,255,0.06)", animation: "fadeUp 0.4s ease" }}>
                <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 14, margin: "0 0 12px", fontWeight: 600 }}>Onde você tem mais problemas com isso?</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {domains.map((d, dIdx) => {
                    const sel = selectedDomains[currentSubscale].includes(dIdx);
                    return (
                      <button key={dIdx} onClick={() => toggleDomain(dIdx)}
                        style={{ padding: "8px 16px", borderRadius: 20, border: sel ? `1px solid ${sub.color}` : "1px solid rgba(255,255,255,0.1)", background: sel ? `${sub.color}22` : "transparent", color: sel ? sub.color : "rgba(255,255,255,0.5)", fontSize: 13, cursor: "pointer", transition: "all 0.2s", fontWeight: sel ? 600 : 400 }}>
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, padding: "16px 20px", background: "linear-gradient(transparent, rgba(15,11,46,0.98) 30%)", display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: 560, margin: "0 auto", width: "100%", boxSizing: "border-box" }}>
          <button onClick={prevSubscale} disabled={currentSubscale === 0}
            style={{ padding: "12px 24px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.1)", background: "transparent", color: currentSubscale === 0 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.7)", fontSize: 14, cursor: currentSubscale === 0 ? "default" : "pointer", fontWeight: 600 }}>
            ← Anterior
          </button>
          <button onClick={nextSubscale} disabled={!allAnswered}
            style={{ padding: "12px 32px", borderRadius: 12, border: "none", background: allAnswered ? `linear-gradient(135deg, ${sub.color}, ${sub.color}cc)` : "rgba(255,255,255,0.06)", color: allAnswered ? "#fff" : "rgba(255,255,255,0.2)", fontSize: 14, cursor: allAnswered ? "pointer" : "default", fontWeight: 700, transition: "all 0.3s", boxShadow: allAnswered ? `0 4px 16px ${sub.color}44` : "none" }}>
            {currentSubscale === subscales.length - 1 ? "Ver Resultado" : "Próxima →"}
          </button>
        </div>
        <style>{`@keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }`}</style>
      </div>
    );
  }

  // ===================== RESULT =====================
  if (screen === "result") {
    const maxSub = 15;
    const sortedProfiles = subscales.slice(1)
      .map((s, i) => ({ ...s, score: subscaleScores[i + 1], idx: i + 1 }))
      .sort((a, b) => b.score - a.score);

    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(160deg, #0f0b2e 0%, #1a1145 40%, #2d1b69 100%)", fontFamily: "'Segoe UI', system-ui, sans-serif", padding: "32px 20px", overflowY: "auto" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>

          <div style={{ textAlign: "center", marginBottom: 32, animation: "fadeUp 0.6s ease" }}>
            <span style={{ fontSize: 56 }}>🎯</span>
            <h1 style={{ color: "#fff", fontSize: 28, fontWeight: 800, margin: "8px 0 4px" }}>Resultado de {userName}</h1>
          </div>

          <div style={{ background: `${severity.color}11`, borderRadius: 24, padding: "32px 24px", border: `1px solid ${severity.color}33`, textAlign: "center", marginBottom: 24, animation: "fadeUp 0.6s ease 0.1s both" }}>
            <div style={{ fontSize: 64, fontWeight: 900, color: severity.color, lineHeight: 1, marginBottom: 8 }}>{totalScore}</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "2px", marginBottom: 12 }}>de 105 pontos</div>
            <div style={{ display: "inline-block", padding: "6px 20px", borderRadius: 20, background: `${severity.color}22`, color: severity.color, fontSize: 16, fontWeight: 700, marginBottom: 16 }}>{severity.level}</div>
            <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 14, lineHeight: 1.7, margin: 0 }}>{severity.description}</p>
          </div>

          <div style={{ background: `${topProfile.color}11`, borderRadius: 24, padding: "24px", border: `1px solid ${topProfile.color}33`, marginBottom: 24, animation: "fadeUp 0.6s ease 0.2s both" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <span style={{ fontSize: 36 }}>{topProfile.emoji}</span>
              <div>
                <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, textTransform: "uppercase", letterSpacing: "1.5px" }}>Perfil dominante de {userName}</div>
                <div style={{ color: "#fff", fontSize: 22, fontWeight: 800 }}>{topProfile.title}</div>
              </div>
            </div>
            {topProfile.phrase && <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 14, lineHeight: 1.7, margin: 0 }}>{topProfile.phrase}</p>}
          </div>

          <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 24, padding: "24px", border: "1px solid rgba(255,255,255,0.06)", marginBottom: 24, animation: "fadeUp 0.6s ease 0.3s both" }}>
            <h3 style={{ color: "#fff", fontSize: 16, fontWeight: 700, margin: "0 0 20px" }}>Detalhamento por subescala</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {sortedProfiles.map((p) => (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 22, width: 32, textAlign: "center" }}>{p.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: 600 }}>{p.title}</span>
                      <span style={{ color: p.color, fontSize: 13, fontWeight: 700 }}>{p.score}/{maxSub}</span>
                    </div>
                    <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${(p.score / maxSub) * 100}%`, background: `linear-gradient(90deg, ${p.color}, ${p.color}aa)`, borderRadius: 3, transition: "width 1s ease" }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 22, width: 32, textAlign: "center" }}>📊</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>Características Gerais</span>
                  <span style={{ color: "#6366f1", fontSize: 13, fontWeight: 700 }}>{subscaleScores[0]}/{maxSub}</span>
                </div>
                <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(subscaleScores[0] / maxSub) * 100}%`, background: "linear-gradient(90deg, #6366f1, #6366f1aa)", borderRadius: 3 }} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 24, padding: "24px", border: "1px solid rgba(255,255,255,0.06)", marginBottom: 32, animation: "fadeUp 0.6s ease 0.4s both" }}>
            <h3 style={{ color: "#fff", fontSize: 16, fontWeight: 700, margin: "0 0 16px" }}>Escala de interpretação</h3>
            {[
              { range: "0–35", label: "Normal", color: "#22c55e" },
              { range: "36–60", label: "Leve", color: "#f59e0b" },
              { range: "61–70", label: "Moderado", color: "#f97316" },
              { range: "71–105", label: "Severo", color: "#ef4444" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", opacity: severity.level === item.label ? 1 : 0.4 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: item.color, boxShadow: severity.level === item.label ? `0 0 8px ${item.color}` : "none" }} />
                <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: 600, minWidth: 48 }}>{item.range}</span>
                <span style={{ color: item.color, fontSize: 13, fontWeight: 700 }}>{item.label}</span>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center", paddingBottom: 40, animation: "fadeUp 0.6s ease 0.5s both", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <button onClick={openMailto}
              style={{ padding: "16px 36px", borderRadius: 14, border: "none", background: "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", transition: "all 0.3s", boxShadow: "0 4px 20px rgba(99,102,241,0.4)", display: "flex", alignItems: "center", gap: 8 }}
              onMouseOver={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseOut={(e) => { e.currentTarget.style.transform = "translateY(0)"; }}>
              ✉️ Enviar resultado por e-mail
            </button>

            {sheetsStatus === "sent" && (
              <p style={{ color: "rgba(34,197,94,0.8)", fontSize: 12, margin: 0 }}>✓ Resultado registrado</p>
            )}

            <button onClick={restart}
              style={{ padding: "14px 36px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.15)", background: "transparent", color: "rgba(255,255,255,0.7)", fontSize: 15, fontWeight: 600, cursor: "pointer", transition: "all 0.3s", marginTop: 4 }}
              onMouseOver={(e) => { e.target.style.background = "rgba(255,255,255,0.06)"; }}
              onMouseOut={(e) => { e.target.style.background = "transparent"; }}>
              ↻ Refazer o teste
            </button>
          </div>

        </div>
        <style>{`@keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }`}</style>
      </div>
    );
  }

  return null;
}
