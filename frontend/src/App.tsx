import { FormEvent, Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  Clock3,
  Expand,
  Gem,
  KeyRound,
  LockKeyhole,
  LogOut,
  Play,
  Radar,
  RefreshCw,
  Shield,
  Sparkles,
  Terminal,
  Ticket,
  UnlockKeyhole,
  X
} from 'lucide-react';
import { api, postJson, putJson } from './api';
import type { AdminDashboard, GameState, Mission } from './types';
import tutorialHQ from '../../Documentacao/TutorialHQ.png';
import tutorialPoster from '../../Documentacao/CapaVideoTutorial.svg';
import tutorialVideo from '../../Documentacao/VideoTutorial.mp4';

type Screen = 'hub' | 'mission' | 'guide' | 'login' | 'admin';
const MISSION_MAPS = import.meta.glob<string>('../../Documentacao/Mapas/*.png', { eager: true, import: 'default', query: '?url' });
const MISSION_ORDER = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6'];
const MISSION_RELEASE_AT = new Date('2026-12-15T20:00:00-03:00').getTime();
const MOVIE_RELEASE_AT = new Date('2026-12-16T00:00:00-03:00').getTime();
const TRAIL_LABELS: Record<Mission['trail'], string> = {
  alpha: 'X-Men',
  beta: 'Quarteto Fantástico',
  gamma: 'Vingadores'
};
const TRAILS = [
  { id: 'alpha', theme: 'xmen', label: TRAIL_LABELS.alpha, detail: 'EQUIPE MUTANTE', route: 'M1 → M4' },
  { id: 'beta', theme: 'fantastic-four', label: TRAIL_LABELS.beta, detail: 'EXPLORAÇÃO CÓSMICA', route: 'M2 → M5' },
  { id: 'gamma', theme: 'avengers', label: TRAIL_LABELS.gamma, detail: 'DEFESA GLOBAL', route: 'M3 → M6' }
] as const;
const TRAILS_BY_ID = {
  alpha: TRAILS[0],
  beta: TRAILS[1],
  gamma: TRAILS[2]
} satisfies Record<Mission['trail'], (typeof TRAILS)[number]>;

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

function floorLabel(floor: string): string {
  return {
    L1: '1º andar',
    L2: '2º andar',
    L3: '3º andar'
  }[floor] ?? floor;
}

function floorName(floor: string): string {
  return {
    L1: 'primeiro andar',
    L2: 'segundo andar',
    L3: 'terceiro andar'
  }[floor] ?? floor;
}

function stoneColor(mission: Pick<Mission, 'stoneName' | 'stoneColor'>): string {
  if (mission.stoneName === 'Poder') return '#7e22ce';
  if (mission.stoneName === 'Realidade') return '#b91c1c';
  if (mission.stoneName === 'Alma') return '#c2410c';
  if (mission.stoneName === 'Espaço') return '#1d4ed8';
  return mission.stoneColor;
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
  const [snapEffectActive, setSnapEffectActive] = useState(false);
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
    firstTipDelaySeconds: 900,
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
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
    const passwords = MISSION_ORDER.map((id) =>
      finalPasswords[id] ?? state?.vault.keys.find((key) => key.missionId === id)?.code ?? ''
    );
    if (passwords.some((value) => value.length < 1 || value.length > 32)) {
      toastMessage('Preencha as seis chaves com valores de 1 a 32 caracteres.');
      return;
    }
    setBusy(true);
    try {
      const result = await api<{ redemptionCode: string }>('/vault/consolidate', postJson({ passwords }));
      await refreshState();
      setSnapEffectActive(true);
      window.setTimeout(() => setSnapEffectActive(false), 2400);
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
    return <main className="loading-screen"><div className="loader" /><p>Conectando à central…</p></main>;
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
            snapEffectActive={snapEffectActive}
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
        {screen === 'guide' && <GuidePage />}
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
        <button className={screen === 'hub' ? 'active' : ''} aria-current={screen === 'hub' ? 'page' : undefined} onClick={() => setScreen('hub')}><Radar size={19} /><span>HUB</span></button>
        <button className={screen === 'mission' ? 'active' : ''} aria-current={screen === 'mission' ? 'page' : undefined} onClick={() => setScreen('mission')}><ArrowDownRight size={19} /><span>MISSÕES</span></button>
        <button className={screen === 'guide' ? 'active' : ''} aria-current={screen === 'guide' ? 'page' : undefined} onClick={() => setScreen('guide')}><BookOpen size={19} /><span>GUIA</span></button>
        <button className={screen === 'login' || screen === 'admin' ? 'active' : ''} aria-current={screen === 'login' || screen === 'admin' ? 'page' : undefined} onClick={() => setScreen(token ? 'admin' : 'login')}><Shield size={19} /><span>ADMIN</span></button>
      </nav>
    </div>
  );
}

function Hub(props: {
  state: GameState;
  readyToStart: boolean;
  completedMissions: number;
  snapEffectActive: boolean;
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
  const countdowns = [
    { id: 'missions', title: 'LIBERAÇÃO DAS MISSÕES', date: '15 DEZ 2026', time: '20:00', target: MISSION_RELEASE_AT, arrivedText: 'MISSÕES LIBERADAS' },
    { id: 'movie', title: 'ESTREIA DO FILME', date: '16 DEZ 2026', time: '00:00', target: MOVIE_RELEASE_AT, arrivedText: 'A ESTREIA CHEGOU' }
  ];
  const missionsReleased = state.missions.some((mission) => mission.status !== 'locked');

  return (
    <div className="page-stack hub-stack">
      <section className="hub-intro">
        <div className="hub-intro-top"><span className="eyebrow"><span className="live-dot" /> CENTRAL DO PROTOCOLO</span><button className="text-button" onClick={props.onGoAdmin}><LockKeyhole size={15} /> Acesso do agente</button></div>
        <div className="hub-hero-content">
          <div className="hub-title"><div className="hub-title-copy"><h1>PROTOCOLO<br />DOOMSDAY</h1><p>Seis joias. Três trilhas. Um último estalo.</p><div className="hub-progress"><div className="hub-progress-label"><span>JOIAS RECUPERADAS</span><strong>{props.completedMissions}<small> / 6</small></strong></div><div className="progress-track"><span style={{ width: `${props.completedMissions / 6 * 100}%` }} /></div></div></div></div>
        </div>
        <div className="hub-countdowns">
          {countdowns.filter((timer) => timer.id !== 'missions' || (!missionsReleased && props.now + props.serverOffset < timer.target)).map((timer) => {
            const remaining = Math.max(0, timer.target - (props.now + props.serverOffset));
            const parts = [
              { value: Math.floor(remaining / 86_400_000), label: 'DIAS' },
              { value: Math.floor((remaining % 86_400_000) / 3_600_000), label: 'HORAS' },
              { value: Math.floor((remaining % 3_600_000) / 60_000), label: 'MIN' },
              { value: Math.floor((remaining % 60_000) / 1000), label: 'SEG' }
            ];
            return <section className={`movie-countdown ${timer.id === 'missions' ? 'mission-countdown' : ''}`} key={timer.id} aria-label={`Contagem regressiva: ${timer.title}, ${timer.date} às ${timer.time}, horário de Brasília`}>
              <div className="countdown-heading"><span>{timer.title}</span><strong>{timer.date} <i /> {timer.time}</strong></div>
              {remaining > 0
                ? <div className="countdown-digits">{parts.map((part) => <div className="countdown-unit" key={part.label}><strong>{String(part.value).padStart(2, '0')}</strong><span>{part.label}</span></div>)}</div>
                : <p className="countdown-arrived">{timer.arrivedText}</p>}
              <span className="countdown-timezone">HORÁRIO DE BRASÍLIA</span>
            </section>;
          })}
        </div>
        <div className="hub-hero-footer">
          <div className="hub-status-line"><span className={`status-chip ${state.gameStatus}`}><span className="status-dot" />{statusText}</span>{state.scheduledStartTime && <span className="schedule-label"><Clock3 size={14} /> {new Date(state.scheduledStartTime).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>}</div>
          {state.gameStatus !== 'open' && <button className="button primary hub-start-button" disabled={!props.readyToStart || props.busy} onClick={props.onStart}>{props.busy ? 'SINCRONIZANDO…' : 'INICIAR OPERAÇÃO'} <ArrowRight size={17} /></button>}
        </div>
      </section>

      <div className="hub-columns">
        <section className="section-block gauntlet-section">
          <div className="gauntlet-heading"><div><span className="eyebrow">COFRE DIMENSIONAL</span><h2>Manopla do Infinito</h2></div><span className="counter-pill"><Gem size={13} /> {props.completedMissions}/6 ENCAIXADAS</span></div>
          <div className={`gauntlet-frame ${props.completedMissions === 6 ? 'fully-charged' : ''} ${props.snapEffectActive ? 'snap-active' : ''}`}>
            <span className="gem-border-flow" aria-hidden="true" />
            {props.snapEffectActive && <div className="snap-impact" aria-hidden="true"><span /><span /><span /></div>}
            <div className="gauntlet-crown" aria-hidden="true"><span /><strong>INFINITY GAUNTLET</strong><span /></div>
            <div className="gauntlet-grid">
              {state.missions.map((mission) => {
                const collected = mission.status === 'completed';
                const color = stoneColor(mission);
                return <button key={mission.id} data-stone={mission.stoneName} className={`mold-card ${collected ? 'filled' : ''} ${mission.status === 'active' ? 'in-progress' : ''} ${mission.status === 'available' ? 'available' : ''} ${mission.status === 'locked' ? 'sealed' : ''}`} style={{ '--stone': color } as React.CSSProperties} onClick={() => props.onSelect(mission)} aria-label={`${mission.id}, Joia ${mission.stoneName}, ${statusLabel(mission.status)}`}>
                  <span className="infinity-socket"><span className="stone-aura" aria-hidden="true" /><svg className="infinity-stone" viewBox="0 0 72 92" aria-hidden="true">
                    <path className="stone-body" d="M36 4C20 4 8 19 8 41c0 23 13 46 28 48 15-2 28-25 28-48C64 19 52 4 36 4Z" />
                    <path className="stone-facet facet-left" d="M36 7C22 8 12 22 12 41c0 18 10 37 24 44-7-17-9-33-8-49 1-13 4-23 8-29Z" />
                    <path className="stone-facet facet-right" d="M36 7c14 1 24 15 24 34 0 18-10 37-24 44 7-17 9-33 8-49-1-13-4-23-8-29Z" />
                    <path className="stone-facet facet-crown-left" d="M36 8c-8 0-15 4-20 11 7-3 14-4 21-4 7 0 14 1 20 4-5-7-12-11-21-11Z" />
                    <path className="stone-highlight" d="M20 20c6-9 16-13 26-11-10 3-17 10-21 20-4 10-5 23-2 34-8-10-10-27-6-37 1-2 2-4 3-6Z" />
                    <path className="stone-edges" d="M36 8c-13 1-22 14-22 33 0 17 9 34 22 41m0-74c13 1 22 14 22 33 0 17-9 34-22 41" />
                    <path className="stone-glint" d="M20 18c5-6 12-9 20-9-7 3-12 8-16 15-3 6-5 13-5 20-4-9-3-19 1-26Z" />
                  </svg></span>
                  <strong>{mission.id}</strong><span className="mold-label">{mission.stoneName}</span>
                  <span className={`mold-status ${mission.status}`}>{mission.status === 'completed' ? 'CONCLUÍDA' : mission.status === 'active' ? 'ATIVA' : mission.status === 'available' ? 'DESBLOQUEADA' : 'BLOQUEADA'}</span>
                  {mission.status === 'locked' && <LockKeyhole className="mold-lock" size={12} />}
                </button>;
              })}
            </div>
            <FinalVault {...props} />
            <div className="gauntlet-clasp" aria-hidden="true"><span>✦</span><span className="clasp-mark">∞</span><span>✦</span></div>
          </div>
        </section>

        <section className="section-block trail-section">
          <div className="section-heading"><div><span className="eyebrow">OPERAÇÃO TÁTICA</span><h2>Trilhas paralelas</h2></div><span className="subtle-copy">Cada rota revela a próxima missão</span></div>
          <div className="trails-list">
            {TRAILS.map((trail) => {
              const trailMissions = state.missions.filter((mission) => mission.trail === trail.id);
              return <div className={`trail-card trail-${trail.theme}`} key={trail.id}>
                <div className="trail-header"><div><span className={`trail-target trail-emblem ${trail.theme}`} aria-hidden="true" /><span className="trail-title"><strong>{trail.label}</strong><small>{trail.detail}</small></span></div><span>{trail.route}</span></div>
                <div className="trail-missions">
                  {trailMissions.map((mission, index) => <Fragment key={mission.id}>
                    {index > 0 && <span className="route-connector"><ArrowRight size={16} /></span>}
                    <div className={`trail-mission ${mission.status}`}>
                      <button className="trail-mission-main" onClick={() => props.onSelect(mission)} aria-label={`${mission.id}, ${statusLabel(mission.status)}, ${mission.currentPart === 1 ? 'parte 1' : 'parte 2'}`}>
                        <span className="mission-dot" style={{ background: stoneColor(mission) }} />
                        <span className="trail-mission-id">{mission.id}<small>{mission.currentPart === 1 ? 'Parte 1' : 'Parte 2'}</small></span>
                        <span className={`mission-status ${mission.status}`}>{mission.status === 'completed' ? <Check size={12} /> : mission.status === 'locked' ? <LockKeyhole size={11} /> : mission.status === 'active' ? <Sparkles size={11} /> : null}{mission.status === 'active' ? 'ATIVA' : statusLabel(mission.status)}</span>
                        <ChevronRight className="trail-chevron" size={16} />
                      </button>
                    </div>
                  </Fragment>)}
                </div>
              </div>;
            })}
          </div>
          <p className="trail-attribution">Símbolos por <a href="https://icons8.com" target="_blank" rel="noopener noreferrer">Icons8</a>.</p>
        </section>
      </div>
    </div>
  );
}

function FinalVault(props: {
  state: GameState;
  finalPasswords: Record<string, string>;
  setFinalPasswords: (passwords: Record<string, string>) => void;
  onConsolidate: (event: FormEvent) => void;
  busy: boolean;
  snapEffectActive: boolean;
}) {
  const { state } = props;
  const [snapCompletedThisSession, setSnapCompletedThisSession] = useState(false);
  useEffect(() => {
    if (props.snapEffectActive) setSnapCompletedThisSession(true);
  }, [props.snapEffectActive]);
  if (state.vault.consolidated && snapCompletedThisSession) {
    return <section className="vault-success snap-flash">
      <div className="snap-burst"><Sparkles size={26} /></div>
      <div className="vault-success-heading"><span className="eyebrow">ESTALO CONFIRMADO · 6 JOIAS ATIVAS</span><h3>Protocolo concluído</h3></div>
      <div className="redemption-instructions"><Ticket size={21} /><div><strong>SEU RESGATE ESTÁ PRONTO</strong><p>Apresente o código no totem para retirar seu prêmio, ou procure o Max se tiver alguma dúvida.</p></div></div>
      <div className="redemption-code"><span>CÓDIGO DE RESGATE</span><strong>{state.vault.redemptionCode ?? 'Código indisponível. Procure um agente no 3º andar / Cinemark.'}</strong></div>
    </section>;
  }
  if (!state.vault.consolidationReady && !state.vault.consolidated) {
    return <div className="snap-console snap-locked"><div className="snap-console-label"><LockKeyhole size={17} /><span>PROTOCOLO DE CONSOLIDAÇÃO</span><strong>{state.vault.collectedCount} / 6</strong></div><button className="snap-console-button" type="button" disabled><LockKeyhole size={18} /><span>Realizar Estalo</span></button><p>Preencha os seis moldes com as Joias para liberar o estalo.</p></div>;
  }
  return <form className="vault-form" onSubmit={props.onConsolidate}>
    <div className="vault-form-heading"><div className="snap-icon"><Sparkles size={18} /></div><div><span className="eyebrow">6 JOIAS PRONTAS · SEQUÊNCIA FINAL</span><h3>Confirme as chaves</h3><p>Informe os códigos na ordem das missões para dar o estalo.</p></div></div>
    <div className="key-input-grid">
      {MISSION_ORDER.map((id) => {
        const key = state.vault.keys.find((entry) => entry.missionId === id);
        return <label key={id}><span>{id}</span><input aria-label={`Chave ${id}`} value={props.finalPasswords[id] ?? key?.code ?? ''} autoComplete="off" onChange={(event) => props.setFinalPasswords({ ...props.finalPasswords, [id]: event.target.value })} placeholder="CHAVE" /></label>;
      })}
    </div>
    <button className="snap-console-button snap-ready-button" disabled={props.busy}><Sparkles size={18} /><span>{props.busy ? 'VALIDANDO…' : 'Realizar Estalo'}</span><ArrowRight size={17} /></button>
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
  const trail = TRAILS_BY_ID[mission.trail];
  const part = mission.partState;
  const [mapExpanded, setMapExpanded] = useState(false);
  const mapCloseButtonRef = useRef<HTMLButtonElement>(null);
  const cooldown = countdown(part?.cooldownUntil ?? null, props.serverOffset, props.now);
  const nextTip = countdown(part?.nextTipAt ?? null, props.serverOffset, props.now);
  const progress = mission.status === 'completed' ? 100 : mission.currentPart === 2 ? 55 : mission.status === 'active' ? 15 : 0;
  const mapSrc = part ? MISSION_MAPS[`../../Documentacao/Mapas/${mission.id}P${part.part}.png`] : undefined;

  useEffect(() => {
    if (!mapExpanded) return;

    const previousFocus = document.activeElement;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMapExpanded(false);
      if (event.key === 'Tab') {
        event.preventDefault();
        mapCloseButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    mapCloseButtonRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [mapExpanded]);

  return <div className={`page-stack mission-page trail-${trail.theme}`}>
    <div className="page-title-row">
      <div className="mission-identity">
        <span className={`trail-target trail-emblem ${trail.theme}`} aria-hidden="true" />
        <div><span className="eyebrow">{trail.label} · {trail.detail}</span><h1>Missão {mission.id}</h1></div>
      </div>
      <span className={`status-chip ${mission.status}`}><span className="status-dot" />{statusLabel(mission.status)}</span>
    </div>
    <div className="mission-switcher" aria-label="Selecionar missão">{props.missions.map((entry) => <button key={entry.id} className={entry.id === mission.id ? 'selected' : ''} disabled={entry.status === 'locked'} onClick={() => props.onSelect(entry)}>{entry.id}<span className={`switch-dot ${entry.status}`} style={{ '--stone': stoneColor(entry) } as React.CSSProperties} /></button>)}</div>
    <section className="mission-brief" style={{ '--stone': stoneColor(mission) } as React.CSSProperties}>
      <div className="mission-brief-top"><span className="mission-brief-gem"><Gem size={23} /></span><div><span className="eyebrow">JOIA DO {mission.stoneName.toUpperCase()}</span><h2>{mission.id} <span>·</span> {mission.currentPart === 1 ? 'Ponto de partida' : mission.status === 'completed' ? 'Missão concluída' : 'Etapa final'}</h2></div></div>
      <div className="mission-progress"><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><span>{mission.currentPart}/2 ETAPAS</span></div>
    </section>

    {mission.status === 'locked' && <div className="empty-state"><LockKeyhole size={25} /><h3>Missão bloqueada</h3><p>Conclua a missão anterior da trilha para liberar este ponto.</p></div>}
    {mission.status === 'completed' && <div className="completed-panel"><span className="completed-check"><Check size={21} /></span><div><span className="eyebrow">JOIA RECUPERADA</span><h3>Missão concluída</h3><p>A joia já está encaixada no molde do HUB.</p></div></div>}
    {mission.status === 'available' && <section className="mission-start-card">
      <div className="mission-start-icon"><Radar size={24} /></div>
      <div className="mission-start-copy"><span className="eyebrow">MISSÃO PRONTA</span><h3>Sua busca começa aqui</h3><p>Inicie a missão para revelar o mapa da zona de busca e receber a primeira dica.</p></div>
      {props.gameStatus !== 'open' && <p className="mission-start-notice">Aguardando liberação da central.</p>}
      <button className="button primary mission-start-button" disabled={props.busy || props.gameStatus !== 'open'} onClick={props.onStart}>{props.busy ? 'INICIANDO…' : 'INICIAR MISSÃO'} <ArrowRight size={17} /></button>
    </section>}
    {mission.status === 'active' && part && (
      <>
        <section className="map-panel">
          <div className="map-panel-head">
            <div><span className="eyebrow">MAPA DA MISSÃO · PARTE {part.part}</span><h3>Zona de busca</h3></div>
            <div className="map-actions">
              <span className="floor-badge">{floorLabel(part.floor)}</span>
              {mapSrc && <a className="map-download-button" href={mapSrc} download={`${mission.id}-parte-${part.part}.png`}><Download size={15} /> Baixar</a>}
            </div>
          </div>
          {mapSrc ? <button type="button" className="map-preview-button" onClick={() => setMapExpanded(true)} aria-label={`Ampliar mapa da missão ${mission.id}, parte ${part.part}`}>
            <img src={mapSrc} alt={`Mapa da missão ${mission.id}, parte ${part.part}`} />
            <span><Expand size={15} /> Ampliar mapa</span>
          </button> : <p className="map-missing">O mapa desta etapa não está disponível.</p>}
          <p className="map-floor-note">Mapa do <strong>{floorName(part.floor)}</strong>.</p>
        </section>

        <section className="clue-panel">
          <div className="clue-heading"><span className="clue-number">01</span><div><span className="eyebrow">DICA PRINCIPAL · PARTE {mission.currentPart}</span><h3>Decifre a pista</h3></div></div>
          <p className="main-clue">{part.mainTip}</p>
          {part.unlockedTips.length > 0 && <div className="tips-list">{part.unlockedTips.map((tip) => <div className="tip-item" key={tip.level}><span>DICA {tip.level}</span><p>{tip.text}</p></div>)}</div>}
        </section>

        <section className="telemetry-grid">
          <div className="telemetry-card"><span>TENTATIVAS</span><strong>{part.totalAttempts}</strong><small>{part.unlimitedAttempts ? 'Ilimitadas' : `${part.attemptsUntilCooldown} até o próximo bloqueio`}</small></div>
          <div className={`telemetry-card ${cooldown ? 'cooldown' : ''}`}><span>{cooldown ? 'EM COOLDOWN' : 'TEMPO DE ETAPA'}</span><strong>{cooldown ?? elapsed(part.elapsedSeconds)}</strong><small>{cooldown ? 'Aguarde para tentar novamente' : 'Cronômetro do servidor'}</small></div>
          <div className="telemetry-card"><span>PRÓXIMA DICA</span><strong>{part.unlockedTips.length >= 3 ? '—' : nextTip ?? 'A cada erro'}</strong><small>{part.unlockedTips.length >= 3 ? 'Todas as dicas liberadas' : `${part.attemptsUntilNextTip} tentativas restantes`}</small></div>
        </section>

        <form className="password-form" onSubmit={props.onSubmit}>
          <label htmlFor="mission-password"><span className="eyebrow">VALIDAÇÃO DE SENHA · PARTE {mission.currentPart}</span><span className="password-input-wrap"><KeyRound size={17} /><input id="mission-password" value={props.password} onChange={(event) => props.setPassword(event.target.value)} placeholder="Digite a senha encontrada" autoComplete="off" disabled={props.busy || Boolean(cooldown)} /></span></label>
          <p>As respostas não diferenciam maiúsculas, acentos ou espaços.</p>
          <button className="button primary full-button" disabled={props.busy || Boolean(cooldown) || !props.password.trim()}>{props.busy ? 'VALIDANDO…' : cooldown ? `AGUARDE ${cooldown}` : 'VALIDAR SENHA'} <ArrowRight size={16} /></button>
        </form>
      </>
    )}
    <section className="mission-route-footer"><span>ROTA DA TRILHA</span><strong>{TRAIL_LABELS[mission.trail]} <ArrowRight size={14} /> {mission.id} → {mission.id === 'M1' ? 'M4' : mission.id === 'M2' ? 'M5' : mission.id === 'M3' ? 'M6' : 'COFRE'}</strong></section>
    {mapExpanded && mapSrc && <div className="tutorial-viewer map-viewer" role="dialog" aria-modal="true" aria-label={`Mapa ampliado da missão ${mission.id}, parte ${part?.part}`} onClick={(event) => {
      if (event.target === event.currentTarget) setMapExpanded(false);
    }}>
      <button ref={mapCloseButtonRef} type="button" className="tutorial-viewer-exit" onClick={() => setMapExpanded(false)}><X size={18} /> Fechar mapa</button>
      <div className="tutorial-viewer-content map-viewer-content">
        <div><span className="eyebrow">MISSÃO {mission.id} · PARTE {part?.part}</span><h2>Mapa da zona de busca</h2><span className="floor-badge">{part ? floorLabel(part.floor) : ''}</span></div>
        <img src={mapSrc} alt={`Mapa ampliado da missão ${mission.id}, parte ${part?.part}`} />
      </div>
    </div>}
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
    <div className="login-icon"><Shield size={26} /></div><span className="eyebrow">ACESSO RESTRITO</span><h1>Identificação<br />do agente</h1><p>Entre para acessar controles de missão e telemetria operacional.</p>
    <label>Usuário<input value={props.username} onChange={(event) => props.setUsername(event.target.value)} autoComplete="username" required /></label>
    <label>Senha<input type="password" value={props.password} onChange={(event) => props.setPassword(event.target.value)} autoComplete="current-password" required /></label>
    <button className="button primary full-button" disabled={props.busy}>{props.busy ? 'AUTENTICANDO…' : 'AUTENTICAR'} <ArrowRight size={16} /></button>
    <button type="button" className="text-button center-button" onClick={props.onCancel}>Voltar ao HUB</button>
  </form></div>;
}

function GuidePage() {
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const exitButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!tutorialOpen) return;

    const previousFocus = document.activeElement;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTutorialOpen(false);
      if (event.key === 'Tab') {
        event.preventDefault();
        exitButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    exitButtonRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [tutorialOpen]);

  return <>
    <div className="page-stack guide-page">
    <div className="page-title-row">
      <div><span className="eyebrow">ACESSO PÚBLICO · ORIENTAÇÕES</span><h1>Instruções e dicas</h1></div>
      <BookOpen size={23} aria-hidden="true" />
    </div>

    <section className="guide-intro">
      <span className="eyebrow">AGENTE, SUA JORNADA COMEÇA AQUI</span>
      <p>Explore as trilhas, decifre as pistas e recupere as seis joias. Acompanhe sempre as informações exibidas no HUB e na tela da missão.</p>
    </section>

    <section className="guide-card">
      <div className="guide-card-heading"><Radar size={18} /><h2>Como jogar</h2></div>
      <ol className="guide-steps">
        <li><span>01</span><p>Aguarde a liberação da operação pela central. Quando estiver disponível, inicie pelo HUB.</p></li>
        <li><span>02</span><p>Escolha uma missão disponível. Cada trilha começa com uma missão e libera a seguinte quando você conclui a anterior.</p></li>
        <li><span>03</span><p>Inicie a missão para ver a zona de busca no radar e ler a dica principal.</p></li>
        <li><span>04</span><p>Investigue o local indicado e envie a senha encontrada. Algumas missões têm duas etapas; acompanhe a tela para continuar.</p></li>
        <li><span>05</span><p>Recupere as seis joias e informe as chaves na ordem das missões para concluir o protocolo.</p></li>
      </ol>
    </section>

    <section className="guide-card">
      <div className="guide-card-heading"><KeyRound size={18} /><h2>Dicas para avançar</h2></div>
      <ul className="guide-tips">
        <li>Use a zona marcada no radar como referência e observe os detalhes descritos na pista.</li>
        <li>As dicas complementares são liberadas gradualmente. Acompanhe na tela da missão o contador e o tempo para a próxima dica.</li>
        <li>A senha pode ser uma palavra, um número ou uma combinação de letras e números. Ela não diferencia maiúsculas de minúsculas, acentos ou espaços.</li>
        <li>Se entrar em período de espera, aguarde o cronômetro terminar antes de tentar novamente.</li>
      </ul>
    </section>

    <section className="guide-card">
      <div className="guide-card-heading"><Play size={18} /><h2>Vídeo tutorial</h2></div>
      <figure className="guide-tutorial">
        <div className="guide-video-frame">
          <video className="guide-video" controls preload="metadata" poster={tutorialPoster} playsInline aria-label="Vídeo tutorial do jogo">
            <source src={tutorialVideo} type="video/mp4" />
            Seu navegador não oferece suporte à reprodução de vídeo.
          </video>
        </div>
        <figcaption>Assista ao vídeo para entender o fluxo das missões e acompanhar a jornada.</figcaption>
      </figure>
    </section>

    <section className="guide-card">
      <div className="guide-card-heading"><Sparkles size={18} /><h2>Tutorial visual</h2></div>
      <figure className="guide-tutorial">
        <button type="button" className="guide-tutorial-open" onClick={() => setTutorialOpen(true)} aria-label="Abrir o tutorial visual em tela inteira">
          <img src={tutorialHQ} alt="Tutorial ilustrado do jogo: iniciar uma missão pelo celular, observar o ambiente e as pistas, inserir a senha, concluir etapas e acompanhar as joias recuperadas." loading="lazy" decoding="async" />
          <span><Expand size={16} /> Abrir em tela inteira</span>
        </button>
        <figcaption>Acompanhe o fluxo da missão: observe o ambiente, use as dicas, confirme a senha e veja seu progresso no HUB.</figcaption>
      </figure>
    </section>

    <section className="guide-note">
      <LockKeyhole size={18} />
      <p>As pistas específicas aparecem dentro de cada missão. Para manter o desafio, este guia não revela senhas nem respostas.</p>
    </section>
    </div>
    {tutorialOpen && <div className="tutorial-viewer" role="dialog" aria-modal="true" aria-label="Tutorial visual em tela inteira" onClick={(event) => {
      if (event.target === event.currentTarget) setTutorialOpen(false);
    }}>
      <button ref={exitButtonRef} type="button" className="tutorial-viewer-exit" onClick={() => setTutorialOpen(false)}><X size={18} /> Sair</button>
      <div className="tutorial-viewer-content">
        <img src={tutorialHQ} alt="Tutorial ilustrado do jogo em tamanho ampliado." />
      </div>
    </div>}
  </>;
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
    firstTipDelaySeconds: number;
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
          return <div className="admin-mission-row" key={mission.id}><span className="mission-dot" style={{ background: stoneColor(mission) }} /><div className="admin-mission-name"><strong>{mission.id} · {mission.stoneName}</strong><span>{TRAIL_LABELS[mission.trail]} · {total} tentativas · dica máx. {maxTip || '—'}</span></div><span className={`mission-status ${mission.status}`}>{statusLabel(mission.status)}</span></div>;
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
        <div className="field-grid"><NumberField label="Erros por cooldown" value={props.settingsForm.maxAttemptsBeforeCooldown} min={1} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, maxAttemptsBeforeCooldown: value })} /><NumberField label="Cooldown (segundos)" value={props.settingsForm.cooldownSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, cooldownSeconds: value })} /><NumberField label="Erros por dica" value={props.settingsForm.tipAttemptsThreshold} min={1} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, tipAttemptsThreshold: value })} /><NumberField label="Primeira dica extra após (seg.; 0 desliga)" value={props.settingsForm.firstTipDelaySeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, firstTipDelaySeconds: value })} /><NumberField label="Intervalo das próximas dicas (seg.; 0 desliga)" value={props.settingsForm.tipIntervalSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, tipIntervalSeconds: value })} /><NumberField label="Tentativas ilimitadas após (seg.; 0 desliga)" value={props.settingsForm.unlimitedAfterSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, unlimitedAfterSeconds: value })} /><NumberField label="Liberar resposta após (seg.; 0 desliga)" value={props.settingsForm.autoAnswerAfterSeconds} min={0} onChange={(value) => props.setSettingsForm({ ...props.settingsForm, autoAnswerAfterSeconds: value })} /></div>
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
