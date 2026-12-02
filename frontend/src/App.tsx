import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Gem,
  KeyRound,
  LockKeyhole,
  LogOut,
  Radar,
  RefreshCw,
  Shield,
  Sparkles,
  Terminal,
  Ticket,
  UnlockKeyhole
} from 'lucide-react';
import { api, postJson, putJson } from './api';
import type { AdminDashboard, GameState, Mission } from './types';

type Screen = 'hub' | 'mission' | 'login' | 'admin';
const MISSION_ORDER = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6'];
const TRAILS = [
  { id: 'alpha', label: 'Trilha Alpha', route: 'M1 → M4' },
  { id: 'beta', label: 'Trilha Beta', route: 'M2 → M5' },
  { id: 'gamma', label: 'Trilha Gamma', route: 'M3 → M6' }
] as const;

function countdown(target: string | null, offset: number, now: number): string | null {
  if (!target) return null;
  const remaining = new Date(target).getTime() - (now + offset);
  if (remaining <= 0) return null;
  const seconds = Math.ceil(remaining / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function elapsed(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainder = safe % 60;
  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function statusLabel(status: Mission['status']): string {
  return {
    locked: 'Bloqueada',
    available: 'Disponível',
    active: 'Em andamento',
    completed: 'Concluída'
  }[status];
}

function App() {
  const [state, setState] = useState<GameState | null>(null);
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [screen, setScreen] = useState<Screen>('hub');
  const [selectedMissionId, setSelectedMissionId] = useState('M1');
  const [loading, setLoading] = useState(true);
  const [networkError, setNetworkError] = useState('');
  const [toast, setToast] = useState('');
  const [token, setToken] = useState(() => sessionStorage.getItem('doomsday-admin-token'));
  const [serverOffset, setServerOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [finalPasswords, setFinalPasswords] = useState<Record<string, string>>({});
  const [username, setUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const adminFormInitialized = useRef(false);
  const [settingsForm, setSettingsForm] = useState({
    scheduledStartTime: '',
    maxAttemptsBeforeCooldown: 2,
    cooldownSeconds: 120,
    tipAttemptsThreshold: 10,
    tipIntervalSeconds: 600,
    unlimitedAfterSeconds: 3600,
    autoAnswerAfterSeconds: 0,
    unlimitedAttemptsEnabled: false
  });
  const [noticeForm, setNoticeForm] = useState('');

  const refreshState = useCallback(async () => {
    const data = await api<GameState>('/state');
    setState(data);
    setServerOffset(new Date(data.serverTime).getTime() - Date.now());
    setNetworkError('');
    setLoading(false);
    return data;
  }, []);

  const refreshDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api<AdminDashboard>('/admin/dashboard', {}, token);
      setDashboard(data);
      setState(data.state);
      setServerOffset(new Date(data.state.serverTime).getTime() - Date.now());
      if (!adminFormInitialized.current) {
        setSettingsForm((current) => ({
          ...current,
          ...data.state.config,
          scheduledStartTime: data.state.scheduledStartTime
            ? new Date(new Date(data.state.scheduledStartTime).getTime() -
              new Date(data.state.scheduledStartTime).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
            : ''
        }));
        setNoticeForm(data.state.globalNotice.message ?? '');
        adminFormInitialized.current = true;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Falha ao carregar painel.';
      setToast(message);
      if (message.includes('expirada') || message.includes('Autenticação')) {
        sessionStorage.removeItem('doomsday-admin-token');
        setToken(null);
        setScreen('login');
      }
    }
  }, [token]);

  useEffect(() => {
    if (screen === 'admin' && token) void refreshDashboard();
  }, [screen, token, refreshDashboard]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await api<GameState>('/state');
        if (!active) return;
        setState(data);
        setServerOffset(new Date(data.serverTime).getTime() - Date.now());
        setNetworkError('');
      } catch {
        if (active) setNetworkError('Não foi possível conectar à central de comando. Verifique a conexão e tente atualizar.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    const poll = window.setInterval(() => {
      if (screen === 'admin' && token) void refreshDashboard();
      else void load();
    }, Math.max(5000, (state?.config.pollIntervalSeconds ?? 15) * 1000));
    const ticker = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      window.clearInterval(poll);
      window.clearInterval(ticker);
    };
  }, [refreshDashboard, screen, state?.config.pollIntervalSeconds, token]);

  const selectedMission = useMemo(
    () => state?.missions.find((mission) => mission.id === selectedMissionId) ?? state?.missions[0] ?? null,
    [selectedMissionId, state]
  );
  const toastMessage = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 4500);
  };

  const run = async (action: () => Promise<unknown>, successMessage?: string) => {
    setBusy(true);
    try {
      await action();
      await refreshState();
      if (token) await refreshDashboard();
      if (successMessage) toastMessage(successMessage);
    } catch (error) {
      toastMessage(error instanceof Error ? error.message : 'A operação falhou. Tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  const chooseMission = (mission: Mission) => {
    setSelectedMissionId(mission.id);
    setPassword('');
    setScreen('mission');
  };

  const startGame = () => run(() => api('/game/start', postJson({})), 'Operação iniciada. O estado foi sincronizado para todos.');

  const startMission = (missionId: string) => run(
    () => api(`/missions/${missionId}/start`, postJson({})),
    `${missionId} ativada.`
  );

  const submitMission = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedMission || !password.trim()) {
      toastMessage('Digite uma senha para validar.');
      return;
    }
    setBusy(true);
    try {
      const result = await api<{ valid: boolean; message: string }>(
        `/missions/${selectedMission.id}/submit`,
        postJson({ password })
      );
      await refreshState();
      if (result.valid) {
        setPassword('');
        toastMessage(result.message);
      } else {
        toastMessage(result.message);
      }
    } catch (error) {
      toastMessage(error instanceof Error ? error.message : 'Falha ao enviar. Sua resposta foi mantida.');
    } finally {
      setBusy(false);
    }
  };

  const consolidate = async (event: FormEvent) => {
    event.preventDefault();
    const passwords = MISSION_ORDER.map((id) => finalPasswords[id] ?? '');
    setBusy(true);
    try {
      const result = await api<{ redemptionCode: string }>('/vault/consolidate', postJson({ passwords }));
      await refreshState();
      toastMessage(`ESTALO! Código de resgate liberado: ${result.redemptionCode}`);
    } catch (error) {
      toastMessage(error instanceof Error ? error.message : 'Não foi possível validar as chaves.');
    } finally {
      setBusy(false);
    }
  };

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await api<{ accessToken: string }>('/admin/login', postJson({
        username,
        password: adminPassword
      }));
      sessionStorage.setItem('doomsday-admin-token', result.accessToken);
      setToken(result.accessToken);
      setAdminPassword('');
      setScreen('admin');
      toastMessage('Acesso autorizado.');
    } catch (error) {
      toastMessage(error instanceof Error ? error.message : 'Falha na autenticação.');
    } finally {
      setBusy(false);
    }
  };

  const adminAction = (path: string, method: 'POST' | 'PUT', body?: unknown, success?: string) =>
    run(() => api(path, method === 'POST' ? postJson(body ?? {}) : putJson(body ?? {}), token), success);

  const logout = () => {
    sessionStorage.removeItem('doomsday-admin-token');
    setToken(null);
    setDashboard(null);
    adminFormInitialized.current = false;
    setScreen('hub');
    toastMessage('Sessão encerrada.');
  };

  if (loading && !state) {
    return <main className="loading-screen"><div className="loader" /><p>Conectando à TVA-Net…</p></main>;
  }

  if (!state) {
    return <main className="loading-screen"><AlertTriangle size={32} /><p>{networkError || 'Serviço indisponível.'}</p><button className="button primary" onClick={() => void refreshState()}>Tentar novamente</button></main>;
  }

  const completedMissions = state.missions.filter((mission) => mission.status === 'completed').length;
  const readyToStart = state.gameStatus === 'ready' || state.gameStatus === 'open';
  const clock = new Date(now + serverOffset).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setScreen('hub'); }}>
          <span className="brand-mark"><Shield size={20} /></span>
          <span><strong>PROTOCOLO DOOMSDAY</strong><small>ASSALTO NO TEMPO · 6 JOIAS</small></span>
        </a>
        <div className="topbar-meta"><span className="live-dot" /> CENTRAL ONLINE <span className="meta-divider" /> {clock} <span className="meta-divider" /> SYNC {state.config.pollIntervalSeconds}s</div>
        <button className="icon-button refresh-button" aria-label="Atualizar estado" onClick={() => void refreshState()}><RefreshCw size={17} /></button>
      </header>

      {networkError && <div className="network-banner"><AlertTriangle size={16} />{networkError}<button onClick={() => void refreshState()}>Reconectar</button></div>}
      {state.globalNotice.active && <div className="global-notice"><Terminal size={18} /><div><strong>AVISO DA CENTRAL</strong><p>{state.globalNotice.message}</p></div></div>}
      {toast && <div className="toast" role="status">{toast}</div>}

      <main className="main-content">
        {screen === 'hub' && (
          <Hub
            state={state}
            readyToStart={readyToStart}
            completedMissions={completedMissions}
            onStart={startGame}
            onSelect={chooseMission}
            now={now}
            serverOffset={serverOffset}
            finalPasswords={finalPasswords}
            setFinalPasswords={setFinalPasswords}
            onConsolidate={consolidate}
            busy={busy}
            onGoAdmin={() => setScreen(token ? 'admin' : 'login')}
          />
        )}
        {screen === 'mission' && selectedMission && (
          <MissionPage
            mission={selectedMission}
            gameStatus={state.gameStatus}
            now={now}
            serverOffset={serverOffset}
            busy={busy}
            password={password}
            setPassword={setPassword}
            onSubmit={submitMission}
            onStart={() => startMission(selectedMission.id)}
            onSelect={chooseMission}
            missions={state.missions}
          />
        )}
        {screen === 'login' && (
          <LoginPage
            username={username}
            setUsername={setUsername}
            password={adminPassword}
            setPassword={setAdminPassword}
            busy={busy}
            onSubmit={login}
            onCancel={() => setScreen('hub')}
          />
        )}
        {screen === 'admin' && token && (
          <AdminPage
            dashboard={dashboard}
            now={now}
            serverOffset={serverOffset}
            settingsForm={settingsForm}
            setSettingsForm={setSettingsForm}
            noticeForm={noticeForm}
            setNoticeForm={setNoticeForm}
            busy={busy}
            onReload={() => void refreshDashboard()}
            onAction={adminAction}
            onLogout={logout}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Navegação principal">
        <button className={screen === 'hub' ? 'active' : ''} onClick={() => setScreen('hub')}><Radar size={19} /><span>HUB</span></button>
        <button className={screen === 'mission' ? 'active' : ''} onClick={() => setScreen('mission')}><ArrowDownRight size={19} /><span>MISSÕES</span></button>
        <button className={screen === 'login' ? 'active' : ''} onClick={() => setScreen(token ? 'admin' : 'login')}><Shield size={19} /><span>ADMIN</span></button>
        <button className={screen === 'admin' ? 'active' : ''} onClick={() => setScreen(token ? 'admin' : 'login')}><Terminal size={19} /><span>PAINEL</span></button>
      </nav>
    </div>
  );
}

function Hub(props: {
  state: GameState;
  readyToStart: boolean;
  completedMissions: number;
  onStart: () => void;
  onSelect: (mission: Mission) => void;
  now: number;
  serverOffset: number;
  finalPasswords: Record<string, string>;
  setFinalPasswords: (passwords: Record<string, string>) => void;
  onConsolidate: (event: FormEvent) => void;
  busy: boolean;
  onGoAdmin: () => void;
}) {
  const { state } = props;
  const statusText = state.gameStatus === 'open'
    ? 'OPERAÇÃO EM ANDAMENTO'
    : state.gameStatus === 'ready'
      ? 'PRONTO PARA INICIAR'
      : state.gameStatus === 'scheduled'
        ? 'ABERTURA PROGRAMADA'
        : 'AGUARDANDO LIBERAÇÃO';

  return (
    <div className="page-stack">
      <section className="hero-panel">
        <div className="hero-top"><span className="eyebrow"><span className="live-dot" /> TVA-NET · 10 AGENTES</span><button className="text-button" onClick={props.onGoAdmin}><LockKeyhole size={14} /> Acesso do agente</button></div>
        <div className="hero-title"><div className="hero-emblem"><Shield size={31} /></div><div><h1>Protocolo<br className="mobile-break" /> Doomsday</h1><p>Recupere as seis Joias do Infinito. Encontre o caminho, decifre as senhas e impeça o estalo do Doutor Destino.</p></div></div>
        <div className="hero-status"><span className={`status-chip ${state.gameStatus}`}><span className="status-dot" />{statusText}</span>
          {state.scheduledStartTime && <span className="schedule-label"><Clock3 size={14} /> Abertura: {new Date(state.scheduledStartTime).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>}
        </div>
        {state.gameStatus !== 'open' && <button className="button primary start-button" disabled={!props.readyToStart || props.busy} onClick={props.onStart}>{props.busy ? 'SINCRONIZANDO…' : 'INICIAR OPERAÇÃO'} <ArrowRight size={17} /></button>}
        <div className="hero-progress"><span>PROGRESSO DA OPERAÇÃO</span><strong>{props.completedMissions}<small> / 6 JOIAS</small></strong><div className="progress-track"><span style={{ width: `${props.completedMissions / 6 * 100}%` }} /></div></div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">COFRE DIMENSIONAL</span><h2>Manopla do Infinito</h2></div><span className="counter-pill">{props.completedMissions}/6 COLETADAS</span></div>
        <div className="stones-grid">
          {state.missions.map((mission) => (
            <button key={mission.id} className={`stone-card ${mission.status === 'completed' ? 'collected' : ''}`} style={{ '--stone': mission.stoneColor } as React.CSSProperties} onClick={() => props.onSelect(mission)} aria-label={`${mission.id}, Joia do ${mission.stoneName}, ${statusLabel(mission.status)}`}>
              <span className="stone-icon"><Gem size={25} /></span><strong>{mission.id}</strong><span className="stone-label">{mission.status === 'completed' ? mission.key.code : mission.stoneName}</span>
              {mission.status !== 'completed' && <LockKeyhole className="stone-lock" size={14} />}
            </button>
          ))}
        </div>
        <FinalVault {...props} />
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">OPERAÇÃO TÁTICA</span><h2>Trilhas paralelas</h2></div><span className="subtle-copy">Conclua cada rota para revelar a próxima</span></div>
        <div className="trails-list">
          {TRAILS.map((trail) => {
            const trailMissions = state.missions.filter((mission) => mission.trail === trail.id);
            return <div className="trail-card" key={trail.id}>
              <div className="trail-header"><div><span className="trail-target"><Radar size={17} /></span><strong>{trail.label}</strong></div><span>{trail.route}</span></div>
              <div className="trail-missions">
                {trailMissions.map((mission, index) => <div key={mission.id} className={`trail-mission ${mission.status}`}>
                  <button className="trail-mission-main" onClick={() => props.onSelect(mission)}>
                    <span className="mission-dot" style={{ background: mission.stoneColor }} />
                    <span className="trail-mission-id">{mission.id}<small>{mission.currentPart === 1 ? 'Parte 1' : 'Parte 2'}</small></span>
                    <span className={`mission-status ${mission.status}`}>{mission.status === 'completed' ? <Check size={12} /> : mission.status === 'locked' ? <LockKeyhole size={11} /> : null}{statusLabel(mission.status)}</span>
                    <ChevronRight className="trail-chevron" size={16} />
                  </button>
                  {index === 0 && <span className="route-connector"><ArrowRight size={16} /></span>}
                </div>)}
              </div>
            </div>;
          })}
        </div>
      </section>
    </div>
  );
}

function FinalVault(props: {
  state: GameState;
  finalPasswords: Record<string, string>;
  setFinalPasswords: (passwords: Record<string, string>) => void;
  onConsolidate: (event: FormEvent) => void;
  busy: boolean;
}) {
  const { state } = props;
  if (state.vault.consolidated) {
    return <div className="vault-success snap-flash"><div className="snap-burst"><Sparkles size={26} /></div><div><span className="eyebrow">ESTALO CONFIRMADO</span><h3>Protocolo concluído</h3><p>Resgate os ingressos no totem ou diretamente com o administrador no piso L3 / Cinemark.</p></div><div className="redemption-code"><Ticket size={17} /><strong>{state.vault.redemptionCode}</strong></div></div>;
  }
  if (!state.vault.consolidationReady) {
    return <div className="vault-locked"><LockKeyhole size={18} /><div><strong>Consolidação bloqueada</strong><span>Conquiste as seis joias para acessar o protocolo final.</span></div><span className="vault-count">{state.vault.collectedCount} / 6</span></div>;
  }
  return <form className="vault-form" onSubmit={props.onConsolidate}>
    <div className="vault-form-heading"><div className="snap-icon"><Sparkles size={18} /></div><div><span className="eyebrow">SEQUÊNCIA FINAL DESBLOQUEADA</span><h3>Consolidação · Estalo</h3><p>Confirme as seis chaves na ordem das missões.</p></div></div>
    <div className="key-input-grid">
      {MISSION_ORDER.map((id) => <label key={id}><span>{id}</span><input aria-label={`Chave ${id}`} value={props.finalPasswords[id] ?? ''} autoComplete="off" onChange={(event) => props.setFinalPasswords({ ...props.finalPasswords, [id]: event.target.value })} placeholder={state.vault.keys.find((key) => key.missionId === id)?.code ?? 'CHAVE'} /></label>)}
    </div>
    <button className="button snap-button" disabled={props.busy}><Sparkles size={16} />{props.busy ? 'VALIDANDO…' : 'CONFIRMAR E DAR O ESTALO'}</button>
  </form>;
}

function MissionPage(props: {
  mission: Mission;
  gameStatus: GameState['gameStatus'];
  now: number;
  serverOffset: number;
  busy: boolean;
  password: string;
  setPassword: (password: string) => void;
  onSubmit: (event: FormEvent) => void;
  onStart: () => void;
  onSelect: (mission: Mission) => void;
  missions: Mission[];
}) {
  const { mission } = props;
  const part = mission.partState;
  const cooldown = countdown(part?.cooldownUntil ?? null, props.serverOffset, props.now);
  const nextTip = countdown(part?.nextTipAt ?? null, props.serverOffset, props.now);
  const progress = mission.status === 'completed' ? 100 : mission.currentPart === 2 ? 55 : mission.status === 'active' ? 15 : 0;
  return <div className="page-stack">
    <div className="page-title-row"><div><span className="eyebrow">SALA DE OPERAÇÕES · {mission.id}</span><h1>Missão {mission.id}</h1></div><span className={`status-chip ${mission.status}`}><span className="status-dot" />{statusLabel(mission.status)}</span></div>
    <div className="mission-switcher" aria-label="Selecionar missão">{props.missions.map((entry) => <button key={entry.id} className={entry.id === mission.id ? 'selected' : ''} disabled={entry.status === 'locked'} onClick={() => props.onSelect(entry)}>{entry.id}<span className={`switch-dot ${entry.status}`} style={{ '--stone': entry.stoneColor } as React.CSSProperties} /></button>)}</div>
    <section className="mission-brief" style={{ '--stone': mission.stoneColor } as React.CSSProperties}>
      <div className="mission-brief-top"><span className="mission-brief-gem"><Gem size={23} /></span><div><span className="eyebrow">JOIA DO {mission.stoneName.toUpperCase()}</span><h2>{mission.id} <span>·</span> {mission.currentPart === 1 ? 'Ponto de partida' : mission.status === 'completed' ? 'Missão concluída' : 'Etapa final'}</h2></div></div>
      <div className="mission-progress"><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><span>{mission.currentPart}/2 ETAPAS</span></div>
    </section>

    {mission.status === 'locked' && <div className="empty-state"><LockKeyhole size={25} /><h3>Missão bloqueada</h3><p>Conclua a missão anterior da trilha para liberar este ponto.</p></div>}
    {mission.status === 'completed' && <div className="completed-panel"><span className="completed-check"><Check size={21} /></span><div><span className="eyebrow">JOIA RECUPERADA</span><h3>Chave {mission.id}: <strong>{mission.key.code}</strong></h3><p>A joia já está encaixada no molde do HUB.</p></div></div>}
    {mission.status !== 'locked' && mission.status !== 'completed' && part && (
      <>
        <section className="map-panel">
          <div className="map-panel-head"><div><span className="eyebrow">RADAR TÁTICO</span><h3>Zona de busca</h3></div><span className="floor-badge">PISO {part.floor}</span></div>
          <div className="map-visual">
            <div className="radar-rings"><span /><span /><span /><i /></div>
            <div className="map-grid-lines" />
            <span className="map-zone map-zone-a">ZONA DE BUSCA</span><span className="map-pin"><Radar size={20} /></span><span className="map-coordinate">P{part.floor.replace(/\D/g, '') || '0'} · COORD {mission.id.slice(1).padStart(2, '0')}</span>
          </div>
          <p className="location-caption"><Radar size={15} />{part.location}</p>
        </section>

        <section className="clue-panel">
          <div className="clue-heading"><span className="clue-number">01</span><div><span className="eyebrow">DICA PRINCIPAL · PARTE {mission.currentPart}</span><h3>Decifre a pista</h3></div></div>
          <p className="main-clue">{part.mainTip}</p>
          {part.unlockedTips.length > 0 && <div className="tips-list">{part.unlockedTips.map((tip) => <div className="tip-item" key={tip.level}><span>DICA {tip.level}</span><p>{tip.text}</p></div>)}</div>}
          {part.answerReleased && <div className="answer-reveal"><UnlockKeyhole size={17} /><div><span>RESPOSTA OFICIAL LIBERADA</span><strong>{part.releasedAnswer}</strong>{part.answerPhotoUrl && <a href={part.answerPhotoUrl} target="_blank" rel="noreferrer">Abrir foto de referência <ArrowRight size={13} /></a>}</div></div>}
        </section>

        <section className="telemetry-grid">
          <div className="telemetry-card"><span>TENTATIVAS</span><strong>{part.totalAttempts}</strong><small>{part.unlimitedAttempts ? 'Ilimitadas' : `${part.attemptsUntilCooldown} até o próximo bloqueio`}</small></div>
          <div className={`telemetry-card ${cooldown ? 'cooldown' : ''}`}><span>{cooldown ? 'EM COOLDOWN' : 'TEMPO DE ETAPA'}</span><strong>{cooldown ?? elapsed(part.elapsedSeconds)}</strong><small>{cooldown ? 'Aguarde para tentar novamente' : 'Cronômetro do servidor'}</small></div>
          <div className="telemetry-card"><span>PRÓXIMA DICA</span><strong>{part.unlockedTips.length >= 3 ? '—' : nextTip ?? 'A cada erro'}</strong><small>{part.unlockedTips.length >= 3 ? 'Todas as dicas liberadas' : `${part.attemptsUntilNextTip} tentativas restantes`}</small></div>
        </section>

        {mission.status === 'available' && <div className="start-mission-callout"><div><strong>Canal de missão disponível</strong><span>Inicie para compartilhar esta etapa com a equipe.</span></div><button className="button primary" disabled={props.busy || props.gameStatus !== 'open'} onClick={props.onStart}>INICIAR <ArrowRight size={15} /></button></div>}
        {mission.status === 'active' && <form className="password-form" onSubmit={props.onSubmit}>
          <label htmlFor="mission-password"><span className="eyebrow">VALIDAÇÃO DE SENHA · PARTE {mission.currentPart}</span><span className="password-input-wrap"><KeyRound size={17} /><input id="mission-password" value={props.password} onChange={(event) => props.setPassword(event.target.value)} placeholder="Digite a senha encontrada" autoComplete="off" disabled={props.busy || Boolean(cooldown)} /></span></label>
          <p>As respostas não diferenciam maiúsculas, acentos ou espaços.</p>
          <button className="button primary full-button" disabled={props.busy || Boolean(cooldown) || !props.password.trim()}>{props.busy ? 'VALIDANDO…' : cooldown ? `AGUARDE ${cooldown}` : 'VALIDAR SENHA'} <ArrowRight size={16} /></button>
        </form>}
      </>
    )}
    <section className="mission-route-footer"><span>ROTA DA TRILHA</span><strong>{mission.trail.toUpperCase()} <ArrowRight size={14} /> {mission.id} → {mission.id === 'M1' ? 'M4' : mission.id === 'M2' ? 'M5' : mission.id === 'M3' ? 'M6' : 'COFRE'}</strong></section>
  </div>;
}

function LoginPage(props: {
  username: string;
  setUsername: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  busy: boolean;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}) {
  return <div className="login-wrap"><form className="login-card" onSubmit={props.onSubmit}>
    <div className="login-icon"><Shield size={26} /></div><span className="eyebrow">ACESSO RESTRITO · TVA-NET</span><h1>Identificação<br />do agente</h1><p>Entre para acessar controles de missão e telemetria operacional.</p>
    <label>Usuário<input value={props.username} onChange={(event) => props.setUsername(event.target.value)} autoComplete="username" required /></label>
    <label>Senha<input type="password" value={props.password} onChange={(event) => props.setPassword(event.target.value)} autoComplete="current-password" required /></label>
    <button className="button primary full-button" disabled={props.busy}>{props.busy ? 'AUTENTICANDO…' : 'AUTENTICAR'} <ArrowRight size={16} /></button>
    <button type="button" className="text-button center-button" onClick={props.onCancel}>Voltar ao HUB</button>
  </form></div>;
}

function AdminPage(props: {
  dashboard: AdminDashboard | null;
  now: number;
  serverOffset: number;
  settingsForm: {
    scheduledStartTime: string;
    maxAttemptsBeforeCooldown: number;
    cooldownSeconds: number;
    tipAttemptsThreshold: number;
    tipIntervalSeconds: number;
    unlimitedAfterSeconds: number;
    autoAnswerAfterSeconds: number;
    unlimitedAttemptsEnabled: boolean;
  };
  setSettingsForm: (settings: AdminPageProps['settingsForm']) => void;
  noticeForm: string;
  setNoticeForm: (value: string) => void;
  busy: boolean;
  onReload: () => void;
  onAction: (path: string, method: 'POST' | 'PUT', body?: unknown, success?: string) => void;
  onLogout: () => void;
}) {
  const dashboard = props.dashboard;
  const [activeTab, setActiveTab] = useState<'overview' | 'controls' | 'rules'>('overview');
  const [missionAction, setMissionAction] = useState('M1');
  const [partAction, setPartAction] = useState(1);
  const [tipAction, setTipAction] = useState(1);
  if (!dashboard) return <div className="loading-panel"><div className="loader" /><p>Carregando telemetria segura…</p><button className="text-button" onClick={props.onReload}>Atualizar</button></div>;
  const state = dashboard.state;

  return <div className="page-stack admin-page">
    <div className="admin-title-row"><div><span className="eyebrow">CENTRAL DE OPERAÇÕES · AUTENTICADO</span><h1>Painel do agente</h1></div><button className="icon-button" title="Sair" onClick={props.onLogout}><LogOut size={17} /></button></div>
    <div className="admin-tabs"><button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>VISÃO GERAL</button><button className={activeTab === 'controls' ? 'active' : ''} onClick={() => setActiveTab('controls')}>CONTROLES</button><button className={activeTab === 'rules' ? 'active' : ''} onClick={() => setActiveTab('rules')}>REGRAS</button></div>
    {activeTab === 'overview' && <>
      <section className="admin-kpis"><div><span>PROGRESSO</span><strong>{dashboard.metrics.completionPercent}%</strong><small>{state.vault.collectedCount}/6 joias</small></div><div><span>TENTATIVAS</span><strong>{dashboard.metrics.totalAttempts}</strong><small>envios registrados</small></div><div><span>ESTALO</span><strong className={state.vault.consolidated ? 'good-text' : ''}>{state.vault.consolidated ? 'ATIVO' : 'BLOQUEADO'}</strong><small>consolidação final</small></div></section>
      <section className="admin-panel"><div className="panel-title"><div><span className="eyebrow">ESTADO GLOBAL</span><h2>Trilhas e missões</h2></div><button className="icon-button" onClick={props.onReload} aria-label="Atualizar painel"><RefreshCw size={15} /></button></div>
        <div className="admin-mission-list">{state.missions.map((mission) => {
          const stages = dashboard.metrics.stages.filter((stage) => stage.missionId === mission.id);
          const maxTip = Math.max(0, ...stages.map((stage) => stage.maximumTipLevel));
          const total = stages.reduce((sum, stage) => sum + stage.totalAttempts, 0);
          return <div className="admin-mission-row" key={mission.id}><span className="mission-dot" style={{ background: mission.stoneColor }} /><div className="admin-mission-name"><strong>{mission.id} · {mission.stoneName}</strong><span>{mission.trail.toUpperCase()} · {total} tentativas · dica máx. {maxTip || '—'}</span></div><span className={`mission-status ${mission.status}`}>{statusLabel(mission.status)}</span></div>;
        })}</div>
      </section>
      <section className="admin-panel"><div className="panel-title"><div><span className="eyebrow">EXPOSIÇÃO DE DICAS</span><h2>Uso e dicas preservadas</h2></div></div>
        <div className="tip-stats">{dashboard.metrics.tipExposure.map((level) => <div key={level.level}><span>DICA {level.level}</span><strong>{level.stages}</strong><small>etapas alcançaram</small></div>)}</div>
        <p className="muted-copy">{dashboard.metrics.unusedTips.length} dicas complementares ainda não foram expostas.</p>
        <details className="unused-list"><summary>Ver dicas não utilizadas</summary><div>{dashboard.metrics.unusedTips.map((tip) => <span key={`${tip.missionId}-${tip.part}-${tip.level}`}><strong>{tip.missionId} · P{tip.part} · Dica {tip.level}</strong>{tip.text}</span>)}</div></details>
      </section>
      <section className="admin-panel"><div className="panel-title"><div><span className="eyebrow">TELEMETRIA DETALHADA</span><h2>Estatísticas por etapa</h2></div></div>
        <div className="stage-metrics">{dashboard.metrics.stages.map((stage) => <div className="stage-metric-row" key={`${stage.missionId}-${stage.part}`}>
          <div className="stage-metric-title"><strong>{stage.missionId} · Parte {stage.part}</strong><span>{stage.status}</span></div>
          <div><span>TEMPO</span><strong>{elapsed(stage.elapsedSeconds)}</strong></div>
          <div><span>TENTATIVAS</span><strong>{stage.totalAttempts}</strong></div>
          <div><span>DICAS / MODO</span><strong>{stage.maximumTipLevel ? `D${stage.maximumTipLevel}` : '—'}{stage.unlimitedAttempts ? ' · ∞' : ''}</strong></div>
          <div><span>COOLDOWN</span><strong>{countdown(stage.cooldownUntil, props.serverOffset, props.now) ?? '—'}</strong></div>
        </div>)}</div>
      </section>
    </>}
    {activeTab === 'controls' && <>
      <section className="admin-panel">
        <div className="panel-title"><div><span className="eyebrow">CONTINGÊNCIA</span><h2>Abertura da operação</h2></div></div>
        <p className="muted-copy">Estado atual: <strong>{state.gameStatus === 'open' ? 'operação em andamento' : 'aguardando início'}</strong></p>
        <button className="button primary full-button" disabled={props.busy || state.gameStatus === 'open'} onClick={() => props.onAction('/admin/open', 'POST', {}, 'Operação liberada imediatamente.')}>LIBERAR AGORA <UnlockKeyhole size={16} /></button>
      </section>
      <section className="admin-panel">
        <div className="panel-title"><div><span className="eyebrow">COMUNICAÇÃO GLOBAL</span><h2>Aviso para jogadores</h2></div></div>
        <textarea value={props.noticeForm} onChange={(event) => props.setNoticeForm(event.target.value)} maxLength={500} placeholder="Digite um aviso para todos os dispositivos…" />
        <button className="button secondary full-button" disabled={props.busy} onClick={() => props.onAction('/admin/notice', 'PUT', { message: props.noticeForm || null }, 'Aviso global atualizado.')}>PUBLICAR AVISO</button>
      </section>
      <section className="admin-panel">
        <div className="panel-title"><div><span className="eyebrow">AÇÕES POR ETAPA</span><h2>Operação de campo</h2></div></div>
        <div className="field-grid"><label>Missão<select value={missionAction} onChange={(event) => setMissionAction(event.target.value)}>{MISSION_ORDER.map((id) => <option key={id}>{id}</option>)}</select></label><label>Parte<select value={partAction} onChange={(event) => setPartAction(Number(event.target.value))}><option value={1}>Parte 1</option><option value={2}>Parte 2</option></select></label></div>
        <label className="form-field">Dica para liberar<select value={tipAction} onChange={(event) => setTipAction(Number(event.target.value))}><option value={1}>Dica complementar 1</option><option value={2}>Dica complementar 2</option><option value={3}>Dica complementar 3</option></select></label>
        <div className="action-buttons">
          <button className="button secondary" disabled={props.busy} onClick={() => props.onAction(`/admin/missions/${missionAction}/parts/${partAction}/tips/${tipAction}/release`, 'POST', {}, `Dica ${tipAction} liberada para ${missionAction}.`)}>LIBERAR DICA</button>
          <button className="button secondary" disabled={props.busy} onClick={() => props.onAction(`/admin/missions/${missionAction}/parts/${partAction}/answer`, 'POST', {}, `Resposta e foto liberadas para ${missionAction}.`)}>RESPOSTA + FOTO</button>
          <button className="button secondary" disabled={props.busy} onClick={() => props.onAction(`/admin/missions/${missionAction}/parts/${partAction}/reset`, 'POST', {}, `Tentativas e cooldown resetados para ${missionAction}.`)}>RESETAR TENTATIVAS</button>
          <button className="button warning" disabled={props.busy} onClick={() => props.onAction(`/admin/missions/${missionAction}/parts/${partAction}/force-complete`, 'POST', {}, `${missionAction} · Parte ${partAction} concluída manualmente.`)}>FORÇAR CONCLUSÃO</button>
        </div>
      </section>
    </>}
    {activeTab === 'rules' && <section className="admin-panel">
      <div className="panel-title"><div><span className="eyebrow">PARÂMETROS DO SERVIDOR</span><h2>Ritmo e escalonamento</h2></div></div>
      <form className="settings-form" onSubmit={(event) => { event.preventDefault(); const scheduledStartTime = props.settingsForm.scheduledStartTime ? new Date(props.settingsForm.scheduledStartTime).toISOString() : null; props.onAction('/admin/settings', 'PUT', { ...props.settingsForm, scheduledStartTime }, 'Parâmetros do jogo salvos.'); }}>
        <label className="form-field">Horário programado<input type="datetime-local" value={props.settingsForm.scheduledStartTime} onChange={(event) => props.setSettingsForm({ ...props.settingsForm, scheduledStartTime: event.target.value })} /></label>
        <div className="field-grid"><NumberField label="Erros por cooldown" value={props.settingsForm.maxAttemptsBeforeCooldown} min={1} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, maxAttemptsBeforeCooldown: value })} /><NumberField label="Cooldown (segundos)" value={props.settingsForm.cooldownSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, cooldownSeconds: value })} /><NumberField label="Erros por dica" value={props.settingsForm.tipAttemptsThreshold} min={1} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, tipAttemptsThreshold: value })} /><NumberField label="Intervalo de dica (seg.; 0 desliga)" value={props.settingsForm.tipIntervalSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, tipIntervalSeconds: value })} /><NumberField label="Tentativas ilimitadas após (seg.; 0 desliga)" value={props.settingsForm.unlimitedAfterSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, unlimitedAfterSeconds: value })} /><NumberField label="Liberar resposta após (seg.; 0 desliga)" value={props.settingsForm.autoAnswerAfterSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, autoAnswerAfterSeconds: value })} /></div>
        <label className="toggle-row"><span><strong>Tentativas ilimitadas imediatamente</strong><small>Ignora cooldown em todas as etapas.</small></span><input type="checkbox" checked={props.settingsForm.unlimitedAttemptsEnabled} onChange={(event) => props.setSettingsForm({ ...props.settingsForm, unlimitedAttemptsEnabled: event.target.checked })} /></label>
        <button className="button primary full-button" disabled={props.busy}>SALVAR PARÂMETROS <Check size={16} /></button>
      </form>
    </section>}
  </div>;
}

type AdminPageProps = Parameters<typeof AdminPage>[0];

function NumberField(props: { label: string; value: number; min: number; onChange: (value: number) => void }) {
  return <label className="form-field">{props.label}<input type="number" min={props.min} value={props.value} onChange={(event) => props.onChange(Number(event.target.value))} /></label>;
}

export default App;
