import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertCircle, BadgeCheck, Castle, ChevronDown, ClipboardList, Crown, Dices, Download, ExternalLink, Flame, Gauge, Info, Pickaxe, Plus, RefreshCw, Search, Settings2, Shield, Sparkles, Trash2, Trophy, Users, X } from 'lucide-react';
import './styles.css';
import './icon-overrides.css';

const API = 'https://api.wiseoldman.net/v2/players';
const ASSET_BASE = import.meta.env.BASE_URL;
const METRIC_ICONS = {
  combat: `${ASSET_BASE}metrics/combat.png`,
  overall: `${ASSET_BASE}metrics/overall.png`,
  ehb: `${ASSET_BASE}metrics/ehb.png`,
  inferno: `${ASSET_BASE}metrics/tzkal_zuk.png`,
  solHeredit: `${ASSET_BASE}metrics/sol_heredit.png`,
  toaExpert: `${ASSET_BASE}metrics/tombs_of_amascut_expert.png`,
  toa: `${ASSET_BASE}metrics/tombs_of_amascut.png`,
  cox: `${ASSET_BASE}metrics/chambers_of_xeric.png`,
  coxCm: `${ASSET_BASE}metrics/chambers_of_xeric_challenge_mode.png`,
  tob: `${ASSET_BASE}metrics/theatre_of_blood.png`,
  tobHm: `${ASSET_BASE}metrics/theatre_of_blood_hard_mode.png`,
  fractured: `${ASSET_BASE}metrics/the_fractured_archive.png`
};
const initialPlayers = [];
const starterTeams = [{ id: 1, name: 'Team A', color: 'orange', captain: '', players: [] }, { id: 2, name: 'Team B', color: 'blue', captain: '', players: [] }];

function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function formatNumber(value) { const numeric = Number(value) || 0; return numeric >= 1000000 ? `${Math.round(numeric / 1000000)}M` : new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }).format(numeric); }
function formatWhole(value) { return new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }).format(Number(value) || 0); }
function formatMillions(value) { return `${Math.round((Number(value) || 0) / 1000000)}M`; }
function titleCase(value) { return value.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); }
function bossValue(bosses, names) {
  const normalized = names.map(name => name.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const item = Object.entries(bosses || {}).find(([key]) => normalized.includes(key.toLowerCase().replace(/[^a-z0-9]/g, '')))?.[1];
  return item?.kills ?? item?.killCount ?? item?.score ?? item?.count ?? 0;
}
function normalizePlayer(data, fallbackName) {
  const snapshot = data.latestSnapshot?.data || data.snapshot?.data || data;
  const bosses = snapshot.bosses || data.bosses || {};
  const activities = snapshot.activities || data.activities || {};
  const overall = snapshot.skills?.overall || data.skills?.overall || {};
  const count = names => bossValue(bosses, names) || bossValue(activities, names);
  const username = data.displayName || data.player?.displayName || snapshot.displayName || data.username || data.player?.username || snapshot.username || fallbackName;
  return { id: username.toLowerCase().replace(/[^a-z0-9]/g, '-'), username, combatLevel: data.combatLevel || 0, totalLevel: overall.level || data.levels?.total || data.totalLevel || 0, experience: overall.experience || data.experience || data.exp || 0, efficientHours: data.efficientHours ?? data.ehb ?? data.efficientHoursBossed ?? 0, inferno: count(['TzKal-Zuk', 'tzkal-zuk', 'inferno']), colosseum: count(['Sol Heredit', 'sol-heredit', 'colosseum']), chambers: count(['Chambers of Xeric', 'chambers-of-xeric', 'chambers_of_xeric']), chambersChallenge: count(['Chambers of Xeric Challenge Mode', 'chambers-of-xeric-challenge-mode', 'chambers_of_xeric_challenge_mode']), theatre: count(['Theatre of Blood', 'theatre-of-blood', 'theatre_of_blood']), theatreHard: count(['Theatre of Blood Hard Mode', 'theatre-of-blood-hard-mode', 'theatre_of_blood_hard_mode']), tombs: count(['Tombs of Amascut', 'tombs-of-amascut', 'tombs_of_amascut']), tombsExpert: count(['Tombs of Amascut Expert', 'tombs-of-amascut-expert', 'tombs_of_amascut_expert']), fractured: count(['The Fractured Archive', 'the-fractured-archive', 'the_fractured_archive']) };
}

function App() {
  const [players, setPlayers] = useState(() => read('osrs-players', initialPlayers));
  const [teams, setTeams] = useState(() => read('osrs-teams', starterTeams));
  const [teamSize, setTeamSize] = useState(() => read('osrs-team-size', 4));
  const [draftOrder, setDraftOrder] = useState(() => read('osrs-draft-order', ['1', '2']));
  const [search, setSearch] = useState('');
  const [lookup, setLookup] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [activeTab, setActiveTab] = useState('setup');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => localStorage.setItem('osrs-players', JSON.stringify(players)), [players]);
  useEffect(() => localStorage.setItem('osrs-teams', JSON.stringify(teams)), [teams]);
  useEffect(() => localStorage.setItem('osrs-team-size', JSON.stringify(teamSize)), [teamSize]);
  useEffect(() => localStorage.setItem('osrs-draft-order', JSON.stringify(draftOrder)), [draftOrder]);

  const filteredPlayers = useMemo(() => players.filter(p => p.username.toLowerCase().includes(search.toLowerCase())), [players, search]);
  const unassigned = players.filter(p => !teams.some(t => t.players.includes(p.id)));
  const totalSlots = teams.length * teamSize;

  async function addPlayer(event) {
    event.preventDefault(); if (!lookup.trim()) return;
    setLoading(true); setNotice('');
    try {
      const response = await fetch(`${API}/${encodeURIComponent(lookup.trim())}`);
      if (!response.ok) throw new Error(response.status === 404 ? 'Player not found on Wise Old Man.' : 'Wise Old Man could not be reached.');
      const player = normalizePlayer(await response.json(), lookup.trim());
      if (players.some(p => p.id === player.id)) throw new Error('That player is already on the roster.');
      setPlayers(current => [...current, player]); setLookup(''); setNotice(`${player.username} added to the roster.`);
    } catch (error) { setNotice(error.message); } finally { setLoading(false); }
  }
  function removePlayer(id) { setPlayers(current => current.filter(p => p.id !== id)); setTeams(current => current.map(t => ({ ...t, players: t.players.filter(p => p !== id), captain: t.captain === id ? '' : t.captain }))); }
  function updateTeam(id, field, value) { setTeams(current => current.map(t => t.id === id ? { ...t, [field]: value } : t)); }
  function assignPlayer(playerId, teamId) { setTeams(current => current.map(t => ({ ...t, players: t.id === teamId ? [...t.players.filter(p => p !== playerId), playerId] : t.players.filter(p => p !== playerId) }))); }
  function addTeam() { const id = Math.max(...teams.map(t => t.id), 0) + 1; setTeams([...teams, { id, name: `Team ${String.fromCharCode(64 + id)}`, color: id % 2 ? 'orange' : 'blue', captain: '', players: [] }]); setDraftOrder(order => [...order, String(id)]); }
  function removeTeam(id) { if (teams.length <= 2) return; setTeams(teams.filter(t => t.id !== id)); setDraftOrder(order => order.filter(x => x !== String(id))); }
  function cycleOrder(index, direction) { const next = [...draftOrder]; const target = index + direction; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; setDraftOrder(next); }
  function exportRoster() { const blob = new Blob([JSON.stringify({ players, teams, teamSize, draftOrder }, null, 2)], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'osrs-bingo-draft.json'; link.click(); URL.revokeObjectURL(link.href); }

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div><div className="brand-name">BINGO <span>DRAFTER</span></div><div className="brand-sub">OSRS TEAM BUILDER</div></div></div><div className="header-actions"><span className="saved"><span className="dot" /> Autosaved</span><button className="icon-button" onClick={exportRoster} title="Export draft"><Download size={18} /></button><button className="icon-button" onClick={() => setShowSettings(!showSettings)} title="Draft settings"><Settings2 size={18} /></button></div></header>
    <main>
      <nav className="tabs"><button className={activeTab === 'setup' ? 'active' : ''} onClick={() => setActiveTab('setup')}><Settings2 size={16} /> Setup <span className="count">{players.length}</span></button><button className={activeTab === 'draft' ? 'active' : ''} onClick={() => setActiveTab('draft')}><Dices size={16} /> Draft board</button></nav>
      {notice && <div className={`notice ${notice.includes('added') ? 'success' : ''}`}><Info size={16} /> {notice}<button onClick={() => setNotice('')}><X size={15} /></button></div>}
      {activeTab === 'setup' && <section className="content-grid"><div className="main-panel"><div className="panel-heading"><div><h2>Player roster</h2><p>Pull a player’s latest stats from Wise Old Man.</p></div><span className="capacity">{players.length} PLAYERS</span></div><form className="add-form" onSubmit={addPlayer}><div className="input-wrap"><Search size={17} /><input value={lookup} onChange={e => setLookup(e.target.value)} placeholder="Enter RuneScape username" /></div><button className="primary" disabled={loading}>{loading ? <><RefreshCw className="spin" size={16} /> Fetching</> : <><Plus size={17} /> Add player</>}</button></form><div className="table-tools"><div className="search-small"><Search size={15} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter roster..." /></div><span className="muted">Click a row to view stats</span></div><div className="player-table"><div className="table-head"><span>PLAYER</span><span>COMBAT PROFILE</span><span>RAID EXPERIENCE</span><span>EFF. HOURS</span><span /></div>{filteredPlayers.map((p, i) => <PlayerRow key={p.id} player={p} index={i} onRemove={removePlayer} />)}{filteredPlayers.length === 0 && <div className="empty">No players match that search.</div>}</div></div><aside className="side-panel"><div className="panel-heading"><div><h2>Draft settings</h2><p>Shape your draft before picking.</p></div><Gauge size={21} className="orange-icon" /></div><label className="field-label">TEAM SIZE <span>PLAYERS EACH</span></label><div className="stepper"><button onClick={() => setTeamSize(Math.max(2, teamSize - 1))}>−</button><strong>{teamSize}</strong><button onClick={() => setTeamSize(Math.min(10, teamSize + 1))}>+</button></div><label className="field-label">NUMBER OF TEAMS</label><div className="team-count"><strong>{teams.length}</strong><span>teams created</span><button onClick={addTeam}><Plus size={15} /> Add team</button></div><label className="field-label">CAPTAINS</label><div className="captain-settings">{teams.map(team => <div className="captain-setting" key={team.id}><span>{team.name}</span><select value={team.captain} onChange={e => updateTeam(team.id, 'captain', e.target.value)}><option value="">Select captain...</option>{players.map(player => <option value={player.id} key={player.id}>{player.username}</option>)}</select></div>)}</div><div className="rule"><Info size={15} /><span>Draft capacity is <b>{totalSlots} player slots</b>. You have <b>{unassigned.length} unassigned</b>.</span></div><button className="outline full" onClick={() => setActiveTab('draft')}><Dices size={16} /> Open draft board <ChevronDown size={15} /></button></aside></section>}
      {activeTab === 'draft' && <DraftView teams={teams} players={players} draftOrder={draftOrder} cycleOrder={cycleOrder} assignPlayer={assignPlayer} unassigned={unassigned} teamSize={teamSize} />}
      {showSettings && <div className="settings-popover"><b>Draft room settings</b><p>Your roster is saved locally in this browser. Export a JSON backup anytime.</p><button onClick={exportRoster}><Download size={15} /> Export backup</button></div>}
    </main><footer><a href="https://docs.wiseoldman.net/api/players/player-endpoints" target="_blank" rel="noreferrer">Wise Old Man API <ExternalLink size={12} /></a></footer>
  </div>;
}

function StatIcon({ icon: Icon, value, label, completed = false }) { return <span className="stat-pill" title={`${label}: ${formatNumber(value)} KC`}><Icon size={13} /><b>{formatNumber(value)}</b>{completed && <BadgeCheck className="completion-check" size={13} />}</span>; }
function MetricIcon({ src, alt }) { return <img className="metric-icon" src={src} alt={alt} />; }
function PlayerRow({ player: p, index, onRemove }) { return <div className="player-row roster-player-card"><div className="compact-card-head"><div><b>{p.username}</b><small>#{String(index + 1).padStart(2, '0')} ON ROSTER</small></div><button className="delete-button" onClick={() => onRemove(p.id)} title={`Remove ${p.username}`}><Trash2 size={15} /></button></div><div className="compact-card-metrics"><span title="Combat level"><MetricIcon src={METRIC_ICONS.combat} alt="Combat" /> CB: {formatNumber(p.combatLevel)}</span><span title="Efficient Hours Bossed"><MetricIcon src={METRIC_ICONS.ehb} alt="Efficient Hours Bossed" /> EHB: {formatWhole(p.efficientHours)}</span><span title="Total XP"><MetricIcon src={METRIC_ICONS.overall} alt="Total XP" /> XP: {formatMillions(p.experience)}</span></div><div className="compact-raid-line"><span title="Inferno KC"><MetricIcon src={METRIC_ICONS.inferno} alt="Inferno" /> {formatNumber(p.inferno)}{p.inferno >= 1 && <BadgeCheck className="completion-check" size={11} />}</span><span title="Colosseum KC"><MetricIcon src={METRIC_ICONS.solHeredit} alt="Colosseum" /> {formatNumber(p.colosseum)}{p.colosseum >= 1 && <BadgeCheck className="completion-check" size={11} />}</span></div><div className="compact-raid-line"><span title="Chambers of Xeric KC"><MetricIcon src={METRIC_ICONS.cox} alt="Chambers of Xeric" /> {formatNumber(p.chambers)}</span><span title="Chambers of Xeric Challenge Mode KC"><MetricIcon src={METRIC_ICONS.coxCm} alt="Chambers of Xeric Challenge Mode" /> {formatNumber(p.chambersChallenge)}</span></div><div className="compact-raid-line"><span title="Theatre of Blood KC"><MetricIcon src={METRIC_ICONS.tob} alt="Theatre of Blood" /> {formatNumber(p.theatre)}</span><span title="Theatre of Blood Hard Mode KC"><MetricIcon src={METRIC_ICONS.tobHm} alt="Theatre of Blood Hard Mode" /> {formatNumber(p.theatreHard)}</span></div><div className="compact-raid-line"><span title="Tombs of Amascut KC"><MetricIcon src={METRIC_ICONS.toa} alt="Tombs of Amascut" /> {formatNumber(p.tombs)}</span><span title="Tombs of Amascut Expert KC"><MetricIcon src={METRIC_ICONS.toaExpert} alt="Tombs of Amascut Expert" /> {formatNumber(p.tombsExpert)}</span></div><div className="compact-raid-line"><span title="The Fractured Archive KC"><MetricIcon src={METRIC_ICONS.fractured} alt="The Fractured Archive" /> {formatNumber(p.fractured)}</span></div></div>; }

function TeamsView({ teams, players, teamSize, updateTeam, assignPlayer, addTeam, removeTeam }) {
  const [dragged, setDragged] = useState(null);
  function movePlayer(playerId, fromTeamId, targetTeamId) {
    if (!targetTeamId || fromTeamId === targetTeamId) return;
    const source = teams.find(team => team.id === fromTeamId);
    const wasCaptain = source?.captain === playerId;
    assignPlayer(playerId, targetTeamId);
    if (wasCaptain) {
      updateTeam(fromTeamId, 'captain', '');
      updateTeam(targetTeamId, 'captain', playerId);
    }
  }
  return <section className="teams-page"><div className="page-heading"><div><div className="eyebrow"><Crown size={13} /> CAPTAINS & COMPOSITION</div><h2>Shape the squads.</h2><p>Drag players between the team lanes. Captains stay pinned at the top.</p></div><button className="primary" onClick={addTeam}><Plus size={17} /> Add team</button></div><div className="lane-board">{teams.map(team => { const captain = players.find(player => player.id === team.captain); const lanePlayers = team.players.filter(id => id !== team.captain).map(id => players.find(player => player.id === id)).filter(Boolean); return <div className={`team-lane ${team.color}`} key={team.id} onDragOver={event => event.preventDefault()} onDrop={() => { if (dragged) { movePlayer(dragged.playerId, dragged.teamId, team.id); setDragged(null); } }}><div className="lane-header"><div><input className="team-name" value={team.name} onChange={e => updateTeam(team.id, 'name', e.target.value)} /><span className="team-sub">{team.players.length} / {teamSize} PLAYERS</span></div><div className="lane-actions"><select value={team.captain} onChange={e => updateTeam(team.id, 'captain', e.target.value)}><option value="">Select captain...</option>{players.map(player => <option value={player.id} key={player.id}>{player.username}</option>)}</select><button className="delete-button" onClick={() => removeTeam(team.id)} title="Remove team"><Trash2 size={16} /></button></div></div><div className="lane-content"><div className="captain-slot"><span className="slot-label"><Crown size={13} /> CAPTAIN</span>{captain ? <PlayerCard player={captain} teamId={team.id} captain onDragStart={setDragged} /> : <div className="empty-slot">Select a captain above</div>}</div><div className="player-slot"><span className="slot-label"><Users size={13} /> PLAYERS · DRAG TO MOVE</span>{lanePlayers.length ? lanePlayers.map(player => <PlayerCard player={player} teamId={team.id} key={player.id} onDragStart={setDragged} />) : <div className="empty-slot">Drop players here</div>}</div></div></div>; })}</div><div className="lane-help"><Info size={15} /> Drag a player card onto another team lane. Moving a captain promotes them to captain of the new team.</div></section>;
}

function PlayerCard({ player, teamId, captain, onDragStart }) { return <div className={`drag-player ${captain ? 'drag-captain' : ''}`} draggable onDragStart={() => onDragStart({ playerId: player.id, teamId })}><div className="player-avatar av-0">{player.username.slice(0, 2).toUpperCase()}</div><div><b>{player.username}</b><small>TL {formatNumber(player.totalLevel)} · {formatNumber(player.efficientHours)} EFF. HRS</small></div><span className="drag-handle">⠿</span></div>; }

function DraftView({ teams, players, draftOrder, cycleOrder, assignPlayer, unassigned, teamSize }) {
  const [draggedPlayer, setDraggedPlayer] = useState(null);
  const [touchDraggedPlayer, setTouchDraggedPlayer] = useState(null);
  const touchDragRef = useRef(null);
  const byId = id => teams.find(team => String(team.id) === String(id));
  const captainIds = new Set(teams.map(team => team.captain).filter(Boolean));
  const draftable = unassigned.filter(player => !captainIds.has(player.id));
  function teamPlayers(team) { return team.players.filter(id => id !== team.captain).map(id => players.find(player => player.id === id)).filter(Boolean); }
  function startTouchDrag(playerId) {
    touchDragRef.current = playerId;
    setTouchDraggedPlayer(playerId);
  }
  useEffect(() => {
    function handleTouchStart(event) {
      const card = event.target.closest?.('.draft-player-card');
      if (!card || card.classList.contains('captain-card')) return;
      const username = card.querySelector('.compact-card-head b')?.textContent;
      const player = players.find(item => item.username === username);
      if (player) startTouchDrag(player.id);
    }
    function finishTouchDrag(event) {
      if (touchDragRef.current === null) return;
      const touch = event.changedTouches[0];
      const target = document.elementFromPoint(touch.clientX, touch.clientY);
      const teamLane = target?.closest('.draft-lane');
      const pool = target?.closest('.draft-pool');
      const laneIndex = teamLane ? Array.from(document.querySelectorAll('.draft-lane')).indexOf(teamLane) : -1;
      if (laneIndex >= 0) assignPlayer(touchDragRef.current, teams[laneIndex].id);
      else if (pool && !captainIds.has(touchDragRef.current)) assignPlayer(touchDragRef.current, null);
      touchDragRef.current = null;
      setTouchDraggedPlayer(null);
    }
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', finishTouchDrag, { passive: false });
    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', finishTouchDrag);
    };
  }, [players, teams, assignPlayer, captainIds]);
  return <section className="draft-page"><div className="page-heading"><div><div className="eyebrow"><Dices size={13} /> LIVE DRAFT BOARD</div><h2>Let’s pick sides.</h2><p>Captains are locked in. Drag the remaining players into a team lane.</p></div><div className="draft-status"><span className="dot orange-dot" /> {draftable.length} players available</div></div><div className="order-strip"><span>DRAFT ORDER</span>{draftOrder.map((id, i) => <React.Fragment key={id}><div className="order-item"><button className="move" onClick={() => cycleOrder(i, -1)}>↑</button><b>{i + 1}</b><span>{byId(id)?.name || 'Team'}</span><button className="move" onClick={() => cycleOrder(i, 1)}>↓</button></div>{i < draftOrder.length - 1 && <span className="arrow">→</span>}</React.Fragment>)}</div><div className="draft-pool" onDragOver={event => event.preventDefault()} onDrop={() => { if (draggedPlayer && !captainIds.has(draggedPlayer)) { assignPlayer(draggedPlayer, null); setDraggedPlayer(null); } }}><div className="available-head"><h3>Available player pool</h3><span>{draftable.length} waiting · captains excluded</span></div>{draftable.length ? <div className="draft-pool-cards">{draftable.map(player => <DraftPlayerCard key={player.id} player={player} teams={teams} teamSize={teamSize} assignPlayer={assignPlayer} draggable onDragStart={() => setDraggedPlayer(player.id)} />)}</div> : <div className="empty">Every non-captain player has been assigned.</div>}</div><div className="draft-lanes">{teams.map(team => { const captain = players.find(player => player.id === team.captain); return <div className={`draft-lane ${team.color}`} key={team.id} onDragOver={event => event.preventDefault()} onDrop={() => { if (draggedPlayer) { assignPlayer(draggedPlayer, team.id); setDraggedPlayer(null); } }}><div className="draft-lane-header"><div><input className="draft-team-name" value={team.name} aria-label={`Name ${team.name}`} onChange={event => updateTeam(team.id, 'name', event.target.value)} /><span>{teamPlayers(team).length} / {Math.max(teamSize - (captain ? 1 : 0), 0)} players</span></div></div><div className="draft-captain"><span className="slot-label"><Crown size={13} /> CAPTAIN · LOCKED</span>{captain ? <DraftPlayerCard player={captain} captain /> : <div className="empty-slot">No captain selected</div>}</div><div className="draft-lane-pool"><span className="slot-label"><Users size={13} /> PLAYER POOL</span>{teamPlayers(team).length ? teamPlayers(team).map(player => <DraftPlayerCard key={player.id} player={player} teamId={team.id} draggable onDragStart={() => setDraggedPlayer(player.id)} />) : <div className="empty-slot">Drop a player here</div>}</div></div>; })}</div></section>;
}

function DraftPlayerCard({ player, teams = [], teamSize, assignPlayer, captain = false, draggable = false, onDragStart }) { return <div className={`draft-player-card ${captain ? 'captain-card' : ''}`} draggable={draggable} onDragStart={onDragStart}><div className="compact-card-head"><b>{player.username}</b><span className="drag-handle">⠿</span></div><div className="compact-card-metrics"><span><MetricIcon src={METRIC_ICONS.combat} alt="Combat" /> CB: {formatNumber(player.combatLevel)}</span><span><MetricIcon src={METRIC_ICONS.ehb} alt="Efficient Hours Bossed" /> EHB: {formatNumber(player.efficientHours)}</span><span><MetricIcon src={METRIC_ICONS.overall} alt="Total XP" /> XP: {formatNumber(player.experience)}</span></div><div className="compact-raid-line"><span title="Inferno KC"><MetricIcon src={METRIC_ICONS.inferno} alt="Inferno" /> {formatNumber(player.inferno)}{player.inferno >= 1 && <BadgeCheck className="completion-check" size={11} />}</span><span title="Colosseum KC"><MetricIcon src={METRIC_ICONS.solHeredit} alt="Colosseum" /> {formatNumber(player.colosseum)}{player.colosseum >= 1 && <BadgeCheck className="completion-check" size={11} />}</span></div><div className="compact-raid-line"><span title="Chambers of Xeric KC"><MetricIcon src={METRIC_ICONS.cox} alt="Chambers of Xeric" /> {formatNumber(player.chambers)}</span><span title="Chambers of Xeric Challenge Mode KC"><MetricIcon src={METRIC_ICONS.coxCm} alt="Chambers of Xeric Challenge Mode" /> {formatNumber(player.chambersChallenge)}</span></div><div className="compact-raid-line"><span title="Theatre of Blood KC"><MetricIcon src={METRIC_ICONS.tob} alt="Theatre of Blood" /> {formatNumber(player.theatre)}</span><span title="Theatre of Blood Hard Mode KC"><MetricIcon src={METRIC_ICONS.tobHm} alt="Theatre of Blood Hard Mode" /> {formatNumber(player.theatreHard)}</span></div><div className="compact-raid-line"><span title="Tombs of Amascut KC"><MetricIcon src={METRIC_ICONS.toa} alt="Tombs of Amascut" /> {formatNumber(player.tombs)}</span><span title="Tombs of Amascut Expert KC"><MetricIcon src={METRIC_ICONS.toaExpert} alt="Tombs of Amascut Expert" /> {formatNumber(player.tombsExpert)}</span></div><div className="compact-raid-line"><span title="The Fractured Archive KC"><MetricIcon src={METRIC_ICONS.fractured} alt="The Fractured Archive" /> {formatNumber(player.fractured)}</span></div></div>; }

createRoot(document.getElementById('root')).render(<App />);
