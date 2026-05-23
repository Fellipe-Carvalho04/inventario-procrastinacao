import { useState, useEffect, useRef } from "react";

const SHEETS_WEBHOOK_URL = import.meta.env.VITE_SHEETS_WEBHOOK_URL || "";

const palette = {
  bg: "#fafaf7",
  bgGradient: "linear-gradient(180deg, #fafaf7 0%, #f3eee6 100%)",
  surface: "#ffffff",
  surfaceMuted: "#f5f2ec",
  border: "#e5e0d6",
  text: "#2b2a35",
  textMuted: "#6b6878",
  textSubtle: "#9b97a8",
  primary: "#7c9885",
  primaryDark: "#5d7a68",
  shadow: "0 1px 2px rgba(43,42,53,0.04), 0 8px 24px rgba(43,42,53,0.06)",
  shadowLg: "0 2px 4px rgba(43,42,53,0.04), 0 16px 40px rgba(43,42,53,0.08)",
};

const subscales = [
  {
    id: 1, title: "Características Gerais", subtitle: null, phrase: null, color: "#6b7e8e",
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
    color: "#c98a8a",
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
    color: "#c9a572",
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
    color: "#7ba185",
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
    color: "#b87979",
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
    color: "#9b8aa8",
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
    color: "#8aabbf",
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
  if (score <= 35) return { level: "Normal", color: "#7ba185", description: "Não se preocupe com isso. Você não procrastina o suficiente para que isso seja um problema." };
  if (score <= 60) return { level: "Leve", color: "#c9a572", description: "Você ainda consegue dar um jeito de fazer as coisas, mas o estresse está lhe atingindo. Você poderia se sair muito melhor se não procrastinasse." };
  if (score <= 70) return { level: "Moderado", color: "#c98a5a", description: "A sua procrastinação é um problema. Não apenas você sabe que procrastina, mas também as pessoas que conhecem você sabem disso." };
  return { level: "Severo", color: "#b87979", description: "É hora de fazer sérias mudanças. A procrastinação está impactando significativamente sua vida." };
}

function getTopProfile(scores) {
  let maxScore = 0, maxIdx = 1;
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > maxScore) { maxScore = scores[i]; maxIdx = i; }
  }
  return maxIdx;
}

function useViewport() {
  const [w, setW] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);
  useEffect(() => {
    const onResize = () => setW(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return { width: w, isDesktop: w >= 900, isTablet: w >= 640, isXL: w >= 1400, isUltra: w >= 1800 };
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
  const { isDesktop, isXL, isUltra } = useViewport();
  const containerMaxWidth = isUltra ? 1600 : isXL ? 1320 : 1100;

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
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setScreen("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function prevSubscale() {
    if (currentSubscale > 0) {
      setCurrentSubscale((c) => c - 1);
      containerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      window.scrollTo({ top: 0, behavior: "smooth" });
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const subscaleScores = answers.map((sub) => sub.reduce((sum, v) => sum + (v || 0), 0));
  const totalScore = subscaleScores.reduce((a, b) => a + b, 0);
  const severity = getSeverity(totalScore);
  const topProfileIdx = getTopProfile(subscaleScores);
  const topProfile = subscales[topProfileIdx];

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
      `Ola ${userName}!`, "",
      "Aqui esta o resultado do seu Inventario de Procrastinacao:", "",
      `ESCORE TOTAL: ${totalScore}/105`,
      `CLASSIFICACAO: ${severity.level}`, "",
      severity.description, "",
      `PERFIL DOMINANTE: ${topProfile.title}`,
      topProfile.phrase || "", "",
      "DETALHAMENTO POR SUBESCALA:",
      `  - Caracteristicas Gerais: ${subscaleScores[0]}/15`,
      ranking, "",
      "ESCALA:",
      "  0-35 = Normal",
      "  36-60 = Leve",
      "  61-70 = Moderado",
      "  71-105 = Severo", "",
      "---",
      "Inventario de Procrastinacao",
      "Psicologa Anna Paula Magalhaes",
    ].join("\n");
  }

  function openMailto() {
    const subject = encodeURIComponent(`Resultado do Inventario de Procrastinacao - ${userName}`);
    const body = encodeURIComponent(buildEmailBody());
    window.open(`mailto:psi.annapaulamagalhaes@gmail.com?subject=${subject}&body=${body}`, "_blank");
  }

  const baseFont = "'Inter', 'Segoe UI', -apple-system, system-ui, sans-serif";

  // ===================== INTRO =====================
  if (screen === "intro") {
    const formValid = userName.trim() && userEmail.trim();
    return (
      <div style={{ minHeight: "100vh", background: palette.bgGradient, fontFamily: baseFont, color: palette.text, position: "relative", overflow: "hidden" }}>
        <DecorativeBlobs />
        <div style={{ maxWidth: containerMaxWidth, margin: "0 auto", padding: isDesktop ? "80px 48px" : "48px 20px", display: "grid", gridTemplateColumns: isDesktop ? "1fr 1fr" : "1fr", gap: isDesktop ? 64 : 32, alignItems: "center", position: "relative", zIndex: 1 }}>

          <div style={{ textAlign: isDesktop ? "left" : "center" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 100, background: "rgba(124,152,133,0.12)", color: palette.primaryDark, fontSize: 12, fontWeight: 600, letterSpacing: "0.5px", marginBottom: 24 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: palette.primary }} />
              AVALIAÇÃO PSICOLÓGICA
            </div>
            <h1 style={{ fontSize: isDesktop ? 52 : 38, fontWeight: 700, color: palette.text, margin: 0, letterSpacing: "-1px", lineHeight: 1.1 }}>
              Inventário de<br />Procrastinação
            </h1>
            <p style={{ color: palette.textMuted, fontSize: 17, lineHeight: 1.7, margin: "20px 0 32px", maxWidth: 460 }}>
              Descubra seu perfil em 7 dimensões e entenda o que está por trás dos seus adiamentos.
            </p>

            <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: isDesktop ? "flex-start" : "center" }}>
              <Stat label="Perguntas" value="35" />
              <Stat label="Subescalas" value="7" />
              <Stat label="Duração" value="~5 min" />
            </div>
          </div>

          <div style={{ background: palette.surface, borderRadius: 20, padding: isDesktop ? "40px" : "28px 24px", boxShadow: palette.shadowLg, border: `1px solid ${palette.border}` }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: palette.text, margin: "0 0 6px" }}>Comece sua avaliação</h2>
            <p style={{ color: palette.textMuted, fontSize: 14, margin: "0 0 24px" }}>Suas respostas são confidenciais.</p>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Field label="Seu nome" value={userName} onChange={setUserName} placeholder="Como podemos te chamar?" />
              <Field label="Seu e-mail" value={userEmail} onChange={setUserEmail} placeholder="seu@email.com" type="email" />
            </div>

            <button onClick={() => formValid && setScreen("quiz")} disabled={!formValid}
              style={{ width: "100%", marginTop: 24, padding: "16px 24px", borderRadius: 12, border: "none", background: formValid ? palette.primary : palette.surfaceMuted, color: formValid ? "#fff" : palette.textSubtle, fontSize: 15, fontWeight: 600, cursor: formValid ? "pointer" : "default", transition: "all 0.2s", letterSpacing: "0.2px" }}
              onMouseOver={(e) => formValid && (e.currentTarget.style.background = palette.primaryDark)}
              onMouseOut={(e) => formValid && (e.currentTarget.style.background = palette.primary)}>
              Iniciar avaliação →
            </button>

            <div style={{ marginTop: 28, paddingTop: 24, borderTop: `1px solid ${palette.border}` }}>
              <p style={{ color: palette.textMuted, fontSize: 12, fontWeight: 600, margin: "0 0 12px", textTransform: "uppercase", letterSpacing: "1px" }}>Escala de resposta</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {scaleLabels.map((s) => (
                  <div key={s.value} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ width: 24, height: 24, borderRadius: 6, background: `rgba(124,152,133,${0.12 + s.value * 0.18})`, color: palette.primaryDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{s.value}</span>
                    <span style={{ color: palette.textMuted, fontSize: 13 }}>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  // ===================== QUIZ =====================
  if (screen === "quiz") {
    const sub = subscales[currentSubscale];
    const totalAnswered = answers.reduce((sum, sub) => sum + sub.filter((a) => a !== null).length, 0);
    const totalQuestions = 35;
    const progressPct = (totalAnswered / totalQuestions) * 100;
    const answeredCount = answers[currentSubscale].filter((a) => a !== null).length;

    return (
      <div style={{ minHeight: "100vh", background: palette.bgGradient, fontFamily: baseFont, color: palette.text, display: "flex", flexDirection: "column" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 10, background: palette.bg, borderBottom: `1px solid ${palette.border}`, padding: "14px 20px", boxShadow: "0 1px 12px rgba(43,42,53,0.04)" }}>
          <div style={{ maxWidth: containerMaxWidth, margin: "0 auto", display: "flex", alignItems: "center", gap: isDesktop ? 24 : 12 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: palette.text, whiteSpace: "nowrap" }}>
              {Math.round(progressPct)}%
            </div>
            <div style={{ flex: 1, height: 6, background: palette.surfaceMuted, borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progressPct}%`, background: sub.color, borderRadius: 3, transition: "width 0.4s ease, background 0.6s ease" }} />
            </div>
            <div style={{ fontSize: 13, color: palette.textMuted, whiteSpace: "nowrap" }}>
              {currentSubscale + 1} / {subscales.length}
            </div>
          </div>
        </div>

        <div ref={containerRef} style={{ flex: 1, padding: isDesktop ? "48px 48px 120px" : "32px 20px 120px" }}>
          <div style={{ maxWidth: containerMaxWidth, margin: "0 auto", display: "grid", gridTemplateColumns: isDesktop ? (isXL ? "280px 1fr" : "240px 1fr") : "1fr", gap: isDesktop ? (isXL ? 80 : 48) : 0 }}>

            {isDesktop && <SubscaleNav subscales={subscales} current={currentSubscale} answers={answers} onJump={(i) => i <= currentSubscale && setCurrentSubscale(i)} isXL={isXL} />}

            <div>
              <div style={{ marginBottom: 32, opacity: animatingIn ? 0 : 1, transform: animatingIn ? "translateY(12px)" : "translateY(0)", transition: "all 0.4s ease" }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "5px 12px", borderRadius: 100, background: `${sub.color}18`, color: sub.color, fontSize: 11, fontWeight: 700, letterSpacing: "1px", marginBottom: 14, textTransform: "uppercase" }}>
                  Subescala {currentSubscale + 1}
                </div>
                <h2 style={{ color: palette.text, fontSize: isDesktop ? 36 : 28, fontWeight: 700, margin: "0 0 8px", letterSpacing: "-0.5px" }}>{sub.title}</h2>
                {sub.subtitle && <p style={{ color: palette.textMuted, fontSize: 15, fontStyle: "italic", margin: 0 }}>{sub.subtitle}</p>}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {sub.questions.map((q, qIdx) => {
                  const qNum = currentSubscale * 5 + qIdx + 1;
                  const answered = answers[currentSubscale][qIdx] !== null;
                  return (
                    <div key={qIdx}
                      style={{ background: palette.surface, borderRadius: 14, padding: isDesktop ? "22px 26px" : "18px 20px", border: `1px solid ${answered ? `${sub.color}55` : palette.border}`, boxShadow: answered ? `0 1px 3px ${sub.color}15` : palette.shadow, transition: "all 0.25s", opacity: animatingIn ? 0 : 1, transform: animatingIn ? "translateY(10px)" : "translateY(0)", transitionDelay: `${qIdx * 50}ms` }}>
                      <div style={{ display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 16 }}>
                        <span style={{ flexShrink: 0, width: 28, height: 28, borderRadius: 8, background: answered ? sub.color : palette.surfaceMuted, color: answered ? "#fff" : palette.textMuted, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, transition: "all 0.25s" }}>{qNum}</span>
                        <p style={{ color: palette.text, fontSize: 15, lineHeight: 1.6, margin: 0, paddingTop: 4 }}>{q}</p>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                        {scaleLabels.map((s) => {
                          const selected = answers[currentSubscale][qIdx] === s.value;
                          return (
                            <button key={s.value} onClick={() => handleAnswer(qIdx, s.value)}
                              style={{ padding: "10px 6px", borderRadius: 10, border: `1px solid ${selected ? sub.color : palette.border}`, background: selected ? sub.color : palette.surface, color: selected ? "#fff" : palette.textMuted, fontSize: 12, fontWeight: selected ? 600 : 500, cursor: "pointer", transition: "all 0.2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}
                              onMouseOver={(e) => !selected && (e.currentTarget.style.background = palette.surfaceMuted)}
                              onMouseOut={(e) => !selected && (e.currentTarget.style.background = palette.surface)}>
                              <span style={{ fontSize: 15, fontWeight: 700 }}>{s.value}</span>
                              <span style={{ fontSize: 10, opacity: 0.85, lineHeight: 1.2, textAlign: "center" }}>{s.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {allAnswered && (
                  <div style={{ background: palette.surface, borderRadius: 14, padding: isDesktop ? "22px 26px" : "18px 20px", border: `1px solid ${palette.border}`, boxShadow: palette.shadow, animation: "fadeUp 0.4s ease" }}>
                    <p style={{ color: palette.text, fontSize: 14, margin: "0 0 14px", fontWeight: 600 }}>Onde você tem mais problemas com isso?</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {domains.map((d, dIdx) => {
                        const sel = selectedDomains[currentSubscale].includes(dIdx);
                        return (
                          <button key={dIdx} onClick={() => toggleDomain(dIdx)}
                            style={{ padding: "8px 16px", borderRadius: 100, border: `1px solid ${sel ? sub.color : palette.border}`, background: sel ? `${sub.color}18` : palette.surface, color: sel ? sub.color : palette.textMuted, fontSize: 13, cursor: "pointer", transition: "all 0.2s", fontWeight: sel ? 600 : 500 }}>
                            {d}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, padding: "16px 20px", background: "linear-gradient(transparent, rgba(250,250,247,0.98) 30%)", zIndex: 20 }}>
          <div style={{ maxWidth: containerMaxWidth, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <button onClick={prevSubscale} disabled={currentSubscale === 0}
              style={{ padding: "12px 24px", borderRadius: 10, border: `1px solid ${palette.border}`, background: palette.surface, color: currentSubscale === 0 ? palette.textSubtle : palette.text, fontSize: 14, cursor: currentSubscale === 0 ? "default" : "pointer", fontWeight: 500, opacity: currentSubscale === 0 ? 0.5 : 1 }}>
              ← Anterior
            </button>
            <span style={{ fontSize: 13, color: palette.textMuted }}>{answeredCount}/5 nesta subescala</span>
            <button onClick={nextSubscale} disabled={!allAnswered}
              style={{ padding: "12px 28px", borderRadius: 10, border: "none", background: allAnswered ? sub.color : palette.surfaceMuted, color: allAnswered ? "#fff" : palette.textSubtle, fontSize: 14, cursor: allAnswered ? "pointer" : "default", fontWeight: 600, transition: "all 0.25s", boxShadow: allAnswered ? `0 4px 12px ${sub.color}30` : "none" }}>
              {currentSubscale === subscales.length - 1 ? "Ver resultado →" : "Próxima →"}
            </button>
          </div>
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
      <div style={{ minHeight: "100vh", background: palette.bgGradient, fontFamily: baseFont, color: palette.text, padding: isDesktop ? "64px 48px" : "40px 20px", position: "relative", overflow: "hidden" }}>
        <DecorativeBlobs />
        <div style={{ maxWidth: containerMaxWidth, margin: "0 auto", position: "relative", zIndex: 1 }}>

          <div style={{ textAlign: "center", marginBottom: 40, animation: "fadeUp 0.6s ease" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 100, background: `${severity.color}18`, color: severity.color, fontSize: 12, fontWeight: 700, letterSpacing: "0.5px", marginBottom: 16, textTransform: "uppercase" }}>
              Resultado pronto
            </div>
            <h1 style={{ color: palette.text, fontSize: isDesktop ? 42 : 32, fontWeight: 700, margin: 0, letterSpacing: "-0.5px" }}>Olá, {userName}</h1>
            <p style={{ color: palette.textMuted, fontSize: 16, margin: "12px 0 0" }}>Veja abaixo o detalhamento da sua avaliação.</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: isDesktop ? "1fr 1fr" : "1fr", gap: 20, marginBottom: 20 }}>

            <div style={{ background: palette.surface, borderRadius: 20, padding: isDesktop ? "40px" : "32px 24px", border: `1px solid ${palette.border}`, boxShadow: palette.shadow, animation: "fadeUp 0.6s ease 0.1s both", textAlign: "center" }}>
              <p style={{ color: palette.textMuted, fontSize: 12, fontWeight: 600, margin: "0 0 16px", textTransform: "uppercase", letterSpacing: "1.5px" }}>Escore total</p>
              <div style={{ fontSize: 72, fontWeight: 700, color: severity.color, lineHeight: 1, marginBottom: 8, letterSpacing: "-2px" }}>{totalScore}</div>
              <div style={{ fontSize: 13, color: palette.textSubtle, marginBottom: 20 }}>de 105 pontos possíveis</div>
              <div style={{ display: "inline-block", padding: "8px 20px", borderRadius: 100, background: `${severity.color}18`, color: severity.color, fontSize: 14, fontWeight: 700 }}>{severity.level}</div>
              <p style={{ color: palette.textMuted, fontSize: 14, lineHeight: 1.7, margin: "20px 0 0" }}>{severity.description}</p>
            </div>

            <div style={{ background: palette.surface, borderRadius: 20, padding: isDesktop ? "40px" : "32px 24px", border: `1px solid ${palette.border}`, boxShadow: palette.shadow, animation: "fadeUp 0.6s ease 0.2s both" }}>
              <p style={{ color: palette.textMuted, fontSize: 12, fontWeight: 600, margin: "0 0 16px", textTransform: "uppercase", letterSpacing: "1.5px" }}>Perfil dominante</p>
              <div style={{ width: 64, height: 64, borderRadius: 16, background: `${topProfile.color}18`, marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: topProfile.color }} />
              </div>
              <h3 style={{ color: palette.text, fontSize: 28, fontWeight: 700, margin: "0 0 6px", letterSpacing: "-0.5px" }}>{topProfile.title}</h3>
              {topProfile.subtitle && <p style={{ color: topProfile.color, fontSize: 14, fontStyle: "italic", margin: "0 0 16px" }}>{topProfile.subtitle}</p>}
              {topProfile.phrase && <p style={{ color: palette.textMuted, fontSize: 14, lineHeight: 1.7, margin: 0 }}>{topProfile.phrase}</p>}
            </div>

          </div>

          <div style={{ background: palette.surface, borderRadius: 20, padding: isDesktop ? "40px" : "32px 24px", border: `1px solid ${palette.border}`, boxShadow: palette.shadow, marginBottom: 20, animation: "fadeUp 0.6s ease 0.3s both" }}>
            <h3 style={{ color: palette.text, fontSize: 18, fontWeight: 700, margin: "0 0 6px" }}>Detalhamento por subescala</h3>
            <p style={{ color: palette.textMuted, fontSize: 13, margin: "0 0 28px" }}>Pontuação de 0 a 15 em cada dimensão.</p>
            <div style={{ display: "grid", gridTemplateColumns: isDesktop ? "1fr 1fr" : "1fr", gap: isDesktop ? "16px 32px" : 16 }}>
              {sortedProfiles.map((p) => (
                <div key={p.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                    <span style={{ color: palette.text, fontSize: 14, fontWeight: 600 }}>{p.title}</span>
                    <span style={{ color: p.color, fontSize: 14, fontWeight: 700 }}>{p.score}<span style={{ color: palette.textSubtle, fontWeight: 500 }}>/{maxSub}</span></span>
                  </div>
                  <div style={{ height: 6, background: palette.surfaceMuted, borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(p.score / maxSub) * 100}%`, background: p.color, borderRadius: 3, transition: "width 1s ease" }} />
                  </div>
                </div>
              ))}
              <div style={{ gridColumn: isDesktop ? "span 2" : "auto", paddingTop: 12, marginTop: 4, borderTop: `1px dashed ${palette.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                  <span style={{ color: palette.textMuted, fontSize: 13 }}>Características Gerais</span>
                  <span style={{ color: subscales[0].color, fontSize: 14, fontWeight: 700 }}>{subscaleScores[0]}<span style={{ color: palette.textSubtle, fontWeight: 500 }}>/{maxSub}</span></span>
                </div>
                <div style={{ height: 6, background: palette.surfaceMuted, borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(subscaleScores[0] / maxSub) * 100}%`, background: subscales[0].color, borderRadius: 3 }} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ background: palette.surface, borderRadius: 20, padding: isDesktop ? "32px 40px" : "24px", border: `1px solid ${palette.border}`, boxShadow: palette.shadow, marginBottom: 40, animation: "fadeUp 0.6s ease 0.4s both" }}>
            <h3 style={{ color: palette.text, fontSize: 16, fontWeight: 700, margin: "0 0 20px" }}>Escala de interpretação</h3>
            <div style={{ display: "grid", gridTemplateColumns: isDesktop ? "repeat(4, 1fr)" : "1fr 1fr", gap: 12 }}>
              {[
                { range: "0–35", label: "Normal", color: "#7ba185" },
                { range: "36–60", label: "Leve", color: "#c9a572" },
                { range: "61–70", label: "Moderado", color: "#c98a5a" },
                { range: "71–105", label: "Severo", color: "#b87979" },
              ].map((item) => {
                const active = severity.level === item.label;
                return (
                  <div key={item.label} style={{ padding: "14px 16px", borderRadius: 12, border: `1px solid ${active ? item.color : palette.border}`, background: active ? `${item.color}12` : "transparent", opacity: active ? 1 : 0.6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: item.color, marginBottom: 8 }} />
                    <div style={{ color: palette.text, fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{item.label}</div>
                    <div style={{ color: palette.textMuted, fontSize: 12 }}>{item.range} pontos</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ textAlign: "center", animation: "fadeUp 0.6s ease 0.5s both", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <button onClick={openMailto}
              style={{ padding: "16px 36px", borderRadius: 12, border: "none", background: palette.primary, color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", transition: "all 0.2s", boxShadow: `0 4px 16px ${palette.primary}40`, display: "flex", alignItems: "center", gap: 8 }}
              onMouseOver={(e) => { e.currentTarget.style.background = palette.primaryDark; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseOut={(e) => { e.currentTarget.style.background = palette.primary; e.currentTarget.style.transform = "translateY(0)"; }}>
              ✉  Enviar resultado por e-mail
            </button>

            {sheetsStatus === "sent" && (
              <p style={{ color: palette.primaryDark, fontSize: 12, margin: 0 }}>✓ Resultado registrado</p>
            )}

            <button onClick={restart}
              style={{ padding: "12px 28px", borderRadius: 12, border: `1px solid ${palette.border}`, background: "transparent", color: palette.textMuted, fontSize: 14, fontWeight: 500, cursor: "pointer", transition: "all 0.2s" }}
              onMouseOver={(e) => { e.currentTarget.style.background = palette.surface; }}
              onMouseOut={(e) => { e.currentTarget.style.background = "transparent"; }}>
              Refazer o teste
            </button>
          </div>

          <Footer />
        </div>
        <style>{`@keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }`}</style>
      </div>
    );
  }

  return null;
}

function Stat({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 700, color: palette.text, letterSpacing: "-0.5px" }}>{value}</div>
      <div style={{ fontSize: 12, color: palette.textMuted, textTransform: "uppercase", letterSpacing: "1px", marginTop: 2 }}>{label}</div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div>
      <label style={{ color: palette.text, fontSize: 13, fontWeight: 600, display: "block", marginBottom: 8 }}>{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: "100%", padding: "13px 16px", borderRadius: 10, border: `1px solid ${palette.border}`, background: palette.surface, color: palette.text, fontSize: 15, fontWeight: 500, outline: "none", boxSizing: "border-box", transition: "border-color 0.2s, box-shadow 0.2s", fontFamily: "inherit" }}
        onFocus={(e) => { e.target.style.borderColor = palette.primary; e.target.style.boxShadow = `0 0 0 3px ${palette.primary}22`; }}
        onBlur={(e) => { e.target.style.borderColor = palette.border; e.target.style.boxShadow = "none"; }} />
    </div>
  );
}

function SubscaleNav({ subscales, current, answers, onJump, isXL }) {
  return (
    <nav style={{ position: "sticky", top: 100, alignSelf: "flex-start" }}>
      <p style={{ color: palette.textMuted, fontSize: 11, fontWeight: 700, margin: "0 0 16px", textTransform: "uppercase", letterSpacing: "1.5px" }}>Sua jornada</p>
      <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        {subscales.map((sub, i) => {
          const isCurrent = i === current;
          const isCompleted = answers[i].every((a) => a !== null);
          const isPast = i < current;
          const canJump = isPast;
          return (
            <li key={sub.id}>
              <button onClick={() => canJump && onJump(i)} disabled={!canJump}
                style={{ width: "100%", textAlign: "left", padding: "10px 12px", borderRadius: 8, border: "none", background: isCurrent ? `${sub.color}15` : "transparent", color: isCurrent ? sub.color : (isCompleted ? palette.text : palette.textSubtle), cursor: canJump ? "pointer" : "default", fontSize: 13, fontWeight: isCurrent ? 600 : 500, display: "flex", alignItems: "center", gap: 10, transition: "all 0.2s", fontFamily: "inherit" }}>
                <span style={{ width: 20, height: 20, borderRadius: "50%", background: isCurrent ? sub.color : (isCompleted ? `${sub.color}40` : palette.surfaceMuted), color: isCurrent ? "#fff" : (isCompleted ? sub.color : palette.textSubtle), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>
                  {isCompleted && !isCurrent ? "✓" : i + 1}
                </span>
                {sub.title}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function DecorativeBlobs() {
  return (
    <>
      <div style={{ position: "absolute", top: -180, right: -180, width: 480, height: 480, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,152,133,0.18), transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: -200, left: -200, width: 520, height: 520, borderRadius: "50%", background: "radial-gradient(circle, rgba(184,121,121,0.10), transparent 70%)", pointerEvents: "none" }} />
    </>
  );
}

function Footer() {
  return (
    <footer style={{ textAlign: "center", padding: "32px 20px 24px", color: palette.textSubtle, fontSize: 12 }}>
      Psicóloga Anna Paula Magalhães
    </footer>
  );
}
