import { useState, useEffect, useCallback, useRef } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────
const QUESTIONS = [
  { id: 1, text: "If one or both of your parents graduated from college, take one step forward.", dir: 1 },
  { id: 2, text: "If you ever attended a private school or summer camps growing up, take one step forward.", dir: 1 },
  { id: 3, text: "If you were told by your parents that you were beautiful, smart, or successful, take one step forward.", dir: 1 },
  { id: 4, text: "If you knew since you were a child that it was expected of you to go to college, take one step forward.", dir: 1 },
  { id: 5, text: "If you have immediate family members who are doctors, lawyers, or work in any degree-required profession, take one step forward.", dir: 1 },
  { id: 6, text: "If you studied the history and culture of your ethnic ancestors in elementary and secondary school, take one step forward.", dir: 1 },
  { id: 7, text: "If you grew up with people of color or working class people who were servants, maids, gardeners, or babysitters in your home, take one step forward.", dir: 1 },
  { id: 8, text: "If you or your family never had to move due to financial inabilities, take one step forward.", dir: 1 },
  { id: 9, text: "If you almost always see members of your race, sexual orientation, religion, and class widely represented in media in a positive manner, take one step forward.", dir: 1 },
  { id: 10, text: "If you were to walk into a business and asked to speak to the person 'in charge' you would see a person of your race, take one step forward.", dir: 1 },
  { id: 11, text: "If school and work is not in session during the major holidays or cultural events that you celebrate, take one step forward.", dir: 1 },
  { id: 12, text: "If you feel that people do not interpret your personal opinions as a representation of your entire race, take one step forward.", dir: 1 },
  { id: 13, text: "If you almost always feel comfortable with people knowing your sexual orientation, take one step forward.", dir: 1 },
  { id: 14, text: "If you feel certain that you will not be followed, harassed, or watched under close surveillance while shopping, take one step forward.", dir: 1 },
  { id: 15, text: "If walking alone at night, you never have to worry about anyone feeling threatened because of your presence, take one step forward.", dir: 1 },
  { id: 16, text: "If you are going to be the first person in your immediate family to graduate from college, take one step back.", dir: -1 },
  { id: 17, text: "If you started school speaking a language other than English, take one step back.", dir: -1 },
  { id: 18, text: "If you have ever been the only person of your race/ethnicity in a classroom or place of work, take one step back.", dir: -1 },
  { id: 19, text: "If you grew up in an economically-disadvantaged or single-parent home, take one step back.", dir: -1 },
  { id: 20, text: "If you were ever discouraged from any personal goal or dream because of your race, socioeconomic class, gender, sexual orientation, or disability, take one step back.", dir: -1 },
  { id: 21, text: "If you have ever had to sacrifice personal interests for the responsibility of others or circumstances, take one step back.", dir: -1 },
  { id: 22, text: "If you have ever been called names regarding your race, socioeconomic class, gender, sexual orientation, or disability and felt uncomfortable, take one step back.", dir: -1 },
  { id: 23, text: "If you or someone you know has ever been mistrusted or accused of lying, stealing, or cheating without sufficient evidence, take one step back.", dir: -1 },
  { id: 24, text: "If you were ashamed or embarrassed of your clothes, house, or car and wished to change it to avoid being judged or teased, take one step back.", dir: -1 },
  { id: 25, text: "If you have ever been hesitant to speak to avoid being ridiculed because of your accent or speech impediment, take one step back.", dir: -1 },
  { id: 26, text: "If you have been mistreated or served less fairly in a place of business because of your race or ethnicity, take one step back.", dir: -1 },
  { id: 27, text: "If you never worry about crime, drugs, rape, or any other violence threats in your neighborhood, take one step forward.", dir: 1 },
  { id: 28, text: "If you have ever skipped a meal or went away hungry because there was not enough money to buy food, take one step back.", dir: -1 },
  { id: 29, text: "If anyone in your immediate family has ever served time in a state or federal penitentiary, take one step back.", dir: -1 },
  { id: 30, text: "If anyone in your immediate family has ever been addicted to drugs or alcohol, take one step back.", dir: -1 },
];

const BOARD_SIZE = 15; // columns: 0–14, start at 7
const START_POS = 7;
const PIECE_ICONS = ["♟","♜","♞","♝","♛","♚","🏰","⚔️","🛡️","🌟"];
const PIECE_NAMES = ["Pawn","Rook","Knight","Bishop","Queen","King","Castle","Warrior","Guardian","Champion"];
const PIECE_COLORS = [
  "#e63946","#457b9d","#2a9d8f","#e9c46a","#f4a261","#a8dadc","#c77dff","#06d6a0","#ffd166","#ef476f"
];
const ANON_LABELS = ["Shadow","Ghost","Phantom","Specter","Echo","Wraith","Mist","Veil","Shade","Cipher"];

function getPieceEvolution(pos) {
  const delta = pos - START_POS;
  if (delta >= 6) return 5; // King
  if (delta >= 4) return 4; // Queen
  if (delta >= 2) return 3; // Bishop
  if (delta >= 0) return 2; // Knight
  if (delta >= -2) return 1; // Rook
  return 0; // Pawn
}

// ─── Storage helpers ──────────────────────────────────────────────────────────
async function loadState() {
  try {
    const r = await window.storage.get("pw_game_state", true);
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}

async function saveState(state) {
  try {
    await window.storage.set("pw_game_state", JSON.stringify(state), true);
  } catch(e) { console.error(e); }
}

async function resetState() {
  try {
    await window.storage.delete("pw_game_state", true);
  } catch {}
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function PrivilegeWalk() {
  const [phase, setPhase] = useState("join"); // join | lobby | game | results
  const [gameState, setGameState] = useState(null);
  const [myId, setMyId] = useState(null);
  const [myPieceIdx, setMyPieceIdx] = useState(null);
  const [countdown, setCountdown] = useState(5);
  const [answered, setAnswered] = useState(false);
  const [waitingForNext, setWaitingForNext] = useState(false);
  const [flashAnswer, setFlashAnswer] = useState(null);
  const [adminMode, setAdminMode] = useState(false);
  const pollRef = useRef(null);
  const myIdRef = useRef(null);
  const phaseRef = useRef("join");

  phaseRef.current = phase;
  myIdRef.current = myId;

  const uid = useCallback(() => Math.random().toString(36).slice(2, 9), []);

  // Poll shared state
  const poll = useCallback(async () => {
    const state = await loadState();
    if (!state) return;
    setGameState(state);

    const currentPhase = phaseRef.current;
    const id = myIdRef.current;

    if (currentPhase === "lobby" && state.phase === "game") {
      setPhase("game");
      setAnswered(false);
      setWaitingForNext(false);
    }
    if (currentPhase === "game" && state.phase === "results") {
      setPhase("results");
    }

    // Check if I've answered current question
    if (currentPhase === "game" && id && state.players[id]) {
      const myAnswers = state.players[id].answers || {};
      if (myAnswers[state.currentQ] !== undefined) {
        setAnswered(true);
        // Check if all answered
        const all = Object.values(state.players);
        const allAnswered = all.every(p => p.answers && p.answers[state.currentQ] !== undefined);
        setWaitingForNext(!allAnswered);
      }
    }
  }, []);

  useEffect(() => {
    pollRef.current = setInterval(poll, 1500);
    return () => clearInterval(pollRef.current);
  }, [poll]);

  // ── JOIN ──
  const joinGame = async (isAdmin) => {
    const id = uid();
    setMyId(id);
    myIdRef.current = id;
    setAdminMode(isAdmin);

    let state = await loadState();

    if (isAdmin || !state) {
      state = {
        phase: "lobby",
        players: {},
        currentQ: 0,
        lobbyStart: Date.now(),
      };
    }

    const pieceIdx = Object.keys(state.players).length % PIECE_ICONS.length;
    setMyPieceIdx(pieceIdx);

    state.players[id] = {
      pos: START_POS,
      pieceIdx,
      answers: {},
      joinedAt: Date.now(),
    };

    await saveState(state);
    setGameState(state);
    setPhase("lobby");

    // Countdown
    let c = 5;
    setCountdown(c);
    const cInterval = setInterval(() => {
      c--;
      setCountdown(c);
      if (c <= 0) {
        clearInterval(cInterval);
        startGame(id, isAdmin);
      }
    }, 1000);
  };

  const startGame = async (id, isAdmin) => {
    const state = await loadState();
    if (!state) return;
    if (isAdmin || state.phase === "lobby") {
      state.phase = "game";
      state.currentQ = 0;
      await saveState(state);
    }
    setPhase("game");
    setAnswered(false);
  };

  // ── ANSWER ──
  const handleAnswer = async (didStep) => {
    if (answered) return;
    setFlashAnswer(didStep ? "YES" : "NO");
    setTimeout(() => setFlashAnswer(null), 800);

    const state = await loadState();
    if (!state || !state.players[myId]) return;

    const q = QUESTIONS[state.currentQ];
    state.players[myId].answers = state.players[myId].answers || {};
    state.players[myId].answers[state.currentQ] = didStep;

    if (didStep) {
      state.players[myId].pos = Math.max(0, Math.min(BOARD_SIZE - 1,
        state.players[myId].pos + q.dir
      ));
    }

    // Check if all answered → advance
    const allAnswered = Object.values(state.players).every(
      p => p.answers && p.answers[state.currentQ] !== undefined
    );

    if (allAnswered) {
      const nextQ = state.currentQ + 1;
      if (nextQ >= QUESTIONS.length) {
        state.phase = "results";
      } else {
        state.currentQ = nextQ;
      }
    }

    await saveState(state);
    setGameState({ ...state });
    setAnswered(true);

    if (allAnswered) {
      if (state.phase === "results") {
        setPhase("results");
      } else {
        setAnswered(false);
        setWaitingForNext(false);
      }
    } else {
      setWaitingForNext(true);
    }
  };

  const handleReset = async () => {
    await resetState();
    setPhase("join");
    setMyId(null);
    setMyPieceIdx(null);
    setGameState(null);
    setAnswered(false);
    setWaitingForNext(false);
  };

  // ── RENDER ──
  if (phase === "join") return <JoinScreen onJoin={joinGame} />;
  if (phase === "lobby") return <LobbyScreen countdown={countdown} gameState={gameState} myId={myId} />;
  if (phase === "game") return (
    <GameScreen
      gameState={gameState}
      myId={myId}
      myPieceIdx={myPieceIdx}
      onAnswer={handleAnswer}
      answered={answered}
      waitingForNext={waitingForNext}
      flashAnswer={flashAnswer}
      onReset={handleReset}
      adminMode={adminMode}
    />
  );
  if (phase === "results") return <ResultsScreen gameState={gameState} myId={myId} myPieceIdx={myPieceIdx} onReset={handleReset} />;
  return null;
}

// ─── Join Screen ─────────────────────────────────────────────────────────────
function JoinScreen({ onJoin }) {
  return (
    <div style={styles.page}>
      <div style={styles.joinCard}>
        <div style={styles.chessBg} />
        <div style={styles.joinContent}>
          <div style={styles.crownIcon}>♛</div>
          <h1 style={styles.title}>Privilege Walk</h1>
          <p style={styles.subtitle}>
            An anonymous multiplayer reflection on lived experience.<br />
            Your moves are yours alone — others only see a shadow.
          </p>
          <div style={styles.joinBtnRow}>
            <button style={{...styles.btn, ...styles.btnPrimary}} onClick={() => onJoin(false)}>
              Join Game
            </button>
            <button style={{...styles.btn, ...styles.btnSecondary}} onClick={() => onJoin(true)}>
              Start New Game
            </button>
          </div>
          <p style={styles.hint}>You will be anonymous to all other players.</p>
        </div>
      </div>
    </div>
  );
}

// ─── Lobby Screen ────────────────────────────────────────────────────────────
function LobbyScreen({ countdown, gameState, myId }) {
  const players = gameState?.players ? Object.keys(gameState.players) : [];
  return (
    <div style={styles.page}>
      <div style={styles.lobbyCard}>
        <div style={styles.chessBg} />
        <div style={styles.joinContent}>
          <div style={styles.countdownRing}>
            <span style={styles.countdownNum}>{countdown}</span>
          </div>
          <h2 style={styles.lobbyTitle}>Players Joining…</h2>
          <div style={styles.playerPips}>
            {players.map((pid, i) => (
              <div key={pid} style={{
                ...styles.pip,
                background: PIECE_COLORS[i % PIECE_COLORS.length],
                opacity: pid === myId ? 1 : 0.45,
              }}>
                {pid === myId ? "YOU" : ANON_LABELS[i % ANON_LABELS.length]}
              </div>
            ))}
          </div>
          <p style={styles.hint}>{players.length} player{players.length !== 1 ? "s" : ""} in room • Game starts automatically</p>
        </div>
      </div>
    </div>
  );
}

// ─── Game Screen ─────────────────────────────────────────────────────────────
function GameScreen({ gameState, myId, myPieceIdx, onAnswer, answered, waitingForNext, flashAnswer, onReset, adminMode }) {
  if (!gameState) return <div style={styles.page}><p style={{color:"#fff"}}>Loading…</p></div>;

  const { players, currentQ } = gameState;
  const q = QUESTIONS[currentQ] || QUESTIONS[QUESTIONS.length - 1];
  const playerList = Object.entries(players);
  const myPos = players[myId]?.pos ?? START_POS;
  const answeredCount = playerList.filter(([, p]) => p.answers && p.answers[currentQ] !== undefined).length;

  return (
    <div style={styles.page}>
      <div style={styles.gameWrap}>
        {/* Header */}
        <div style={styles.header}>
          <span style={styles.qCount}>Q {currentQ + 1} / {QUESTIONS.length}</span>
          <span style={styles.headerTitle}>Privilege Walk</span>
          {adminMode && <button style={styles.resetBtn} onClick={onReset}>↺ Reset</button>}
        </div>

        {/* Board */}
        <Board players={players} myId={myId} />

        {/* Question Card */}
        <div style={styles.qCard}>
          <div style={{
            ...styles.dirBadge,
            background: q.dir === 1 ? "#2a9d8f" : "#e63946",
          }}>
            {q.dir === 1 ? "▲ STEP FORWARD" : "▼ STEP BACK"}
          </div>
          <p style={styles.qText}>{q.text}</p>
        </div>

        {/* Answer Buttons */}
        {!answered ? (
          <div style={styles.answerRow}>
            <button style={{...styles.ansBtn, background:"#2a9d8f"}} onClick={() => onAnswer(true)}>
              Yes, this applies to me
            </button>
            <button style={{...styles.ansBtn, background:"#555"}} onClick={() => onAnswer(false)}>
              No / Skip
            </button>
          </div>
        ) : (
          <div style={styles.waitBox}>
            {waitingForNext
              ? <><span style={styles.waitIcon}>⏳</span> Waiting for {playerList.length - answeredCount} more player{playerList.length - answeredCount !== 1 ? "s" : ""}…</>
              : <><span style={styles.waitIcon}>✓</span> Moving to next question…</>
            }
          </div>
        )}

        {/* Flash overlay */}
        {flashAnswer && (
          <div style={{
            ...styles.flash,
            background: flashAnswer === "YES" ? "rgba(42,157,143,0.85)" : "rgba(85,85,85,0.85)"
          }}>
            {flashAnswer === "YES" ? (q.dir === 1 ? "▲ Forward" : "▼ Back") : "No change"}
          </div>
        )}

        {/* Your piece info */}
        <div style={styles.myInfo}>
          <span style={{color: PIECE_COLORS[myPieceIdx ?? 0], fontSize:"1.4rem"}}>
            {PIECE_ICONS[getPieceEvolution(myPos)]}
          </span>
          <span style={styles.myLabel}>
            You are a <strong>{PIECE_NAMES[getPieceEvolution(myPos)]}</strong> — Position {myPos - START_POS > 0 ? "+" : ""}{myPos - START_POS}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Board Component ──────────────────────────────────────────────────────────
function Board({ players, myId }) {
  const playerList = Object.entries(players);

  return (
    <div style={styles.boardWrap}>
      <div style={styles.board}>
        {Array.from({ length: BOARD_SIZE }).map((_, col) => {
          const occupants = playerList.filter(([, p]) => p.pos === col);
          const isCenter = col === START_POS;
          const isLight = (col % 2 === 0);
          return (
            <div key={col} style={{
              ...styles.cell,
              background: isCenter
                ? "rgba(255,255,255,0.18)"
                : isLight ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.25)",
              borderLeft: isCenter ? "2px solid rgba(255,255,255,0.4)" : "none",
              borderRight: isCenter ? "2px solid rgba(255,255,255,0.4)" : "none",
            }}>
              {isCenter && <div style={styles.startLine}>START</div>}
              <div style={styles.cellPieces}>
                {occupants.map(([pid, p], i) => {
                  const isMe = pid === myId;
                  const evo = getPieceEvolution(p.pos);
                  const pidx = p.pieceIdx ?? 0;
                  return (
                    <div key={pid} style={{
                      ...styles.piece,
                      color: PIECE_COLORS[pidx % PIECE_COLORS.length],
                      opacity: isMe ? 1 : 0.5,
                      fontSize: isMe ? "1.5rem" : "1.1rem",
                      filter: isMe ? "none" : "blur(1px) grayscale(0.4)",
                      transform: isMe ? "scale(1.15)" : "scale(1)",
                      zIndex: isMe ? 2 : 1,
                    }}>
                      {PIECE_ICONS[evo]}
                    </div>
                  );
                })}
              </div>
              <div style={styles.colNum}>{col - START_POS > 0 ? `+${col - START_POS}` : col - START_POS === 0 ? "0" : col - START_POS}</div>
            </div>
          );
        })}
      </div>
      <div style={styles.boardLabels}>
        <span style={{color:"#e63946"}}>◄ Less Privilege</span>
        <span style={{color:"#2a9d8f"}}>More Privilege ►</span>
      </div>
    </div>
  );
}

// ─── Results Screen ───────────────────────────────────────────────────────────
function ResultsScreen({ gameState, myId, myPieceIdx, onReset }) {
  const players = gameState?.players || {};
  const sorted = Object.entries(players).sort(([,a],[,b]) => b.pos - a.pos);
  const myPos = players[myId]?.pos ?? START_POS;

  return (
    <div style={styles.page}>
      <div style={styles.resultsWrap}>
        <div style={styles.chessBg} />
        <div style={styles.resultsContent}>
          <h1 style={styles.resultsTitle}>Walk Complete</h1>
          <p style={styles.resultsSubtitle}>
            This is where everyone ended up. Reflect on what you see.
          </p>
          <Board players={players} myId={myId} />
          <div style={styles.rankList}>
            {sorted.map(([pid, p], i) => {
              const isMe = pid === myId;
              const evo = getPieceEvolution(p.pos);
              const delta = p.pos - START_POS;
              return (
                <div key={pid} style={{
                  ...styles.rankRow,
                  background: isMe ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)",
                  borderLeft: `4px solid ${PIECE_COLORS[p.pieceIdx % PIECE_COLORS.length]}`,
                }}>
                  <span style={{fontSize:"1.4rem", color: PIECE_COLORS[p.pieceIdx % PIECE_COLORS.length]}}>
                    {PIECE_ICONS[evo]}
                  </span>
                  <span style={styles.rankLabel}>
                    {isMe ? "You" : ANON_LABELS[(p.pieceIdx ?? i) % ANON_LABELS.length]}
                    {isMe && " (you)"}
                  </span>
                  <span style={{
                    ...styles.rankDelta,
                    color: delta > 0 ? "#2a9d8f" : delta < 0 ? "#e63946" : "#aaa"
                  }}>
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                  <span style={styles.rankPiece}>{PIECE_NAMES[evo]}</span>
                </div>
              );
            })}
          </div>
          <div style={styles.reflection}>
            <h3 style={{color:"#e9c46a", marginBottom:"0.5rem"}}>Reflection</h3>
            <p>What do you notice about where people ended up? What might these positions say about the different journeys we take?</p>
          </div>
          <button style={{...styles.btn, ...styles.btnPrimary, marginTop:"1.5rem"}} onClick={onReset}>
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0d0d0d 0%, #1a1a2e 50%, #16213e 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Georgia', serif",
    color: "#f0f0f0",
    padding: "1rem",
    boxSizing: "border-box",
  },
  chessBg: {
    position: "absolute", inset: 0, opacity: 0.04,
    backgroundImage: "repeating-conic-gradient(#fff 0% 25%, transparent 0% 50%)",
    backgroundSize: "40px 40px",
    zIndex: 0,
  },
  joinCard: {
    position: "relative", overflow: "hidden",
    background: "rgba(255,255,255,0.05)",
    backdropFilter: "blur(12px)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "16px",
    padding: "3rem",
    maxWidth: "480px", width: "100%",
    textAlign: "center",
  },
  joinContent: { position: "relative", zIndex: 1 },
  crownIcon: { fontSize: "3.5rem", marginBottom: "0.5rem", display: "block" },
  title: {
    fontSize: "2.4rem", fontWeight: "bold", margin: "0 0 0.5rem",
    letterSpacing: "0.04em", color: "#e9c46a",
  },
  subtitle: { color: "#aaa", lineHeight: 1.6, margin: "0 0 2rem", fontSize: "0.95rem" },
  joinBtnRow: { display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" },
  btn: {
    padding: "0.75rem 1.75rem", borderRadius: "8px", border: "none",
    fontSize: "1rem", cursor: "pointer", fontFamily: "inherit",
    transition: "transform 0.15s, opacity 0.15s",
    letterSpacing: "0.03em",
  },
  btnPrimary: { background: "#e9c46a", color: "#1a1a2e", fontWeight: "bold" },
  btnSecondary: { background: "rgba(255,255,255,0.1)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)" },
  hint: { color: "#666", fontSize: "0.8rem", marginTop: "1.5rem" },
  lobbyCard: {
    position: "relative", overflow: "hidden",
    background: "rgba(255,255,255,0.05)",
    backdropFilter: "blur(12px)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "16px", padding: "3rem",
    maxWidth: "480px", width: "100%", textAlign: "center",
  },
  countdownRing: {
    width: "80px", height: "80px", borderRadius: "50%",
    border: "4px solid #e9c46a", display: "flex",
    alignItems: "center", justifyContent: "center",
    margin: "0 auto 1.5rem",
    boxShadow: "0 0 20px rgba(233,196,106,0.4)",
  },
  countdownNum: { fontSize: "2.2rem", fontWeight: "bold", color: "#e9c46a" },
  lobbyTitle: { fontSize: "1.6rem", marginBottom: "1.5rem", color: "#fff" },
  playerPips: { display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center", marginBottom: "1rem" },
  pip: {
    padding: "0.3rem 0.75rem", borderRadius: "20px", fontSize: "0.75rem",
    fontWeight: "bold", color: "#fff", letterSpacing: "0.05em",
  },
  gameWrap: {
    width: "100%", maxWidth: "900px",
    display: "flex", flexDirection: "column", gap: "1rem",
    padding: "1rem 0",
  },
  header: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 0.5rem",
  },
  qCount: { color: "#e9c46a", fontWeight: "bold", fontSize: "0.9rem" },
  headerTitle: { color: "#aaa", fontSize: "0.85rem", letterSpacing: "0.1em" },
  resetBtn: {
    background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
    color: "#fff", borderRadius: "6px", padding: "0.3rem 0.75rem",
    cursor: "pointer", fontSize: "0.8rem",
  },
  boardWrap: { width: "100%" },
  board: {
    display: "flex", width: "100%", height: "100px",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: "8px", overflow: "hidden",
  },
  cell: {
    flex: 1, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
    position: "relative", minWidth: 0,
    transition: "background 0.3s",
  },
  startLine: {
    position: "absolute", top: "2px",
    fontSize: "0.45rem", color: "rgba(255,255,255,0.4)",
    letterSpacing: "0.05em", textTransform: "uppercase",
  },
  cellPieces: {
    display: "flex", flexWrap: "wrap", justifyContent: "center",
    alignItems: "center", gap: "1px", flex: 1,
    alignContent: "center",
  },
  piece: {
    cursor: "default", lineHeight: 1,
    transition: "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
  },
  colNum: {
    fontSize: "0.5rem", color: "rgba(255,255,255,0.25)", padding: "2px 0",
  },
  boardLabels: {
    display: "flex", justifyContent: "space-between",
    fontSize: "0.75rem", marginTop: "0.4rem", opacity: 0.7,
    padding: "0 0.25rem",
  },
  qCard: {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "12px", padding: "1.25rem 1.5rem",
    position: "relative", overflow: "hidden",
  },
  dirBadge: {
    display: "inline-block", fontSize: "0.7rem", fontWeight: "bold",
    padding: "0.2rem 0.6rem", borderRadius: "4px", marginBottom: "0.75rem",
    letterSpacing: "0.08em", color: "#fff",
  },
  qText: { fontSize: "1.05rem", lineHeight: 1.6, margin: 0, color: "#f0f0f0" },
  answerRow: { display: "flex", gap: "0.75rem", flexWrap: "wrap" },
  ansBtn: {
    flex: 1, minWidth: "160px", padding: "0.9rem",
    border: "none", borderRadius: "10px", color: "#fff",
    fontSize: "0.95rem", cursor: "pointer", fontFamily: "inherit",
    fontWeight: "bold", transition: "transform 0.15s, opacity 0.15s",
    letterSpacing: "0.02em",
  },
  waitBox: {
    background: "rgba(255,255,255,0.05)", borderRadius: "10px",
    padding: "1rem 1.5rem", textAlign: "center", color: "#aaa",
    fontSize: "0.9rem", display: "flex", alignItems: "center",
    justifyContent: "center", gap: "0.5rem",
  },
  waitIcon: { fontSize: "1.1rem" },
  flash: {
    position: "fixed", inset: 0, display: "flex",
    alignItems: "center", justifyContent: "center",
    fontSize: "2.5rem", fontWeight: "bold", color: "#fff",
    zIndex: 100, pointerEvents: "none",
    animation: "fadeFlash 0.8s forwards",
    borderRadius: "0",
  },
  myInfo: {
    display: "flex", alignItems: "center", gap: "0.75rem",
    background: "rgba(255,255,255,0.04)", borderRadius: "8px",
    padding: "0.6rem 1rem",
  },
  myLabel: { fontSize: "0.85rem", color: "#aaa" },
  resultsWrap: {
    position: "relative", overflow: "hidden",
    width: "100%", maxWidth: "900px",
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "16px", padding: "2rem",
  },
  resultsContent: { position: "relative", zIndex: 1 },
  resultsTitle: { color: "#e9c46a", fontSize: "2rem", margin: "0 0 0.5rem", textAlign: "center" },
  resultsSubtitle: { color: "#aaa", textAlign: "center", marginBottom: "1.5rem", fontSize: "0.9rem" },
  rankList: { display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1.5rem" },
  rankRow: {
    display: "flex", alignItems: "center", gap: "1rem",
    padding: "0.6rem 1rem", borderRadius: "8px",
  },
  rankLabel: { flex: 1, fontSize: "0.9rem" },
  rankDelta: { fontWeight: "bold", fontSize: "1.1rem", minWidth: "40px", textAlign: "right" },
  rankPiece: { color: "#888", fontSize: "0.8rem", minWidth: "70px" },
  reflection: {
    marginTop: "2rem", background: "rgba(233,196,106,0.06)",
    border: "1px solid rgba(233,196,106,0.2)",
    borderRadius: "10px", padding: "1.25rem",
    color: "#ccc", fontSize: "0.9rem", lineHeight: 1.7,
  },
};