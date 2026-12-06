import { useEffect, useMemo, useRef, useState } from 'react';
import { useDraft } from '../state.jsx';
import { MapPanel, SegmentEditor } from './MapPanel.jsx';
import { DayGlyph } from './Illustrations.jsx';
import { activityInterval } from '../lib/schedule.js';
import { formatDuration, monthDayLabel, weekdayLabel, zonedParts, nowClock } from '../lib/time.js';
import { CATEGORY_LABEL, MODE_LABEL, ZONE_LABEL, dayColor, dayInk } from '../lib/labels.js';
import { formatAmount } from '../lib/money.js';

const START = 4 * 60;
const END = 26 * 60;
const PX = 0.78;

function hm(mins) {
  const value = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}
function snap(mins) {
  return Math.round(mins / 15) * 15;
}
function project(activity, day) {
  const { start, end } = activityInterval(activity);
  const sp = zonedParts(start, day.timezone);
  const ep = zonedParts(end, day.timezone);
  return {
    offChart: sp.date !== day.date,
    startMin: sp.minutes,
    endMin: ep.minutes + (ep.date > sp.date ? 1440 : 0),
  };
}
function useNow(zone) {
  const [clock, setClock] = useState(() => nowClock(zone));
  useEffect(() => {
    setClock(nowClock(zone));
    const id = setInterval(() => setClock(nowClock(zone)), 15000);
    return () => clearInterval(id);
  }, [zone]);
  return clock;
}
function layout(items) {
  const sorted = [...items].sort((a, b) => a.startMin - b.startMin);
  const ends = [];
  for (const item of sorted) {
    let col = ends.findIndex((end) => end <= item.startMin + 0.1);
    if (col < 0) {
      col = ends.length;
      ends.push(item.endMin);
    } else ends[col] = item.endMin;
    item.col = col;
  }
  for (const item of sorted) {
    const cluster = sorted.filter((other) => other.startMin < item.endMin && item.startMin < other.endMin);
    item.cols = Math.max(...cluster.map((other) => other.col + 1), 1);
  }
  return sorted;
}

function EventCard({ activity, top, height, startMin, zone, col, cols, live, holding, warnings, onPreview, onEdit, onCommit }) {
  const suppress = useRef(false);
  const clickTimer = useRef(0);
  const shownDur = live?.durationMin ?? activity.durationMin;
  function down(event) {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth >= 900;
    if (!fine || activity.locked || activity.timezone !== zone || event.button !== 0) return;
    const resize = event.target.closest('[data-resize]');
    const originY = event.clientY;
    const originStart = live?.startMin ?? startMin;
    const originDur = shownDur;
    let phase = resize ? 'resize' : 'wait';
    const liveBox = { startMin: originStart, durationMin: originDur };
    let timer = 0;
    if (!resize) {
      holding.set(activity.id);
      timer = window.setTimeout(() => { phase = 'drag'; holding.set(null); }, 3000);
    }
    const move = (ev) => {
      const dy = ev.clientY - originY;
      if (phase === 'wait' && Math.abs(dy) > 8) {
        clearTimeout(timer);
        holding.set(null);
        phase = 'cancel';
      }
      if (phase === 'drag') {
        liveBox.startMin = Math.min(23 * 60 + 45, Math.max(START, snap(originStart + dy / PX)));
        holding.live({ id: activity.id, ...liveBox });
      }
      if (phase === 'resize') {
        liveBox.durationMin = Math.max(15, snap(originDur + dy / PX));
        holding.live({ id: activity.id, ...liveBox });
      }
    };
    const up = () => {
      clearTimeout(timer);
      holding.set(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (phase === 'drag' || phase === 'resize') {
        suppress.current = true;
        onCommit(activity, phase === 'drag' ? { start: hm(liveBox.startMin) } : { durationMin: liveBox.durationMin });
      }
      holding.live(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
  const startLabel = live ? hm(live.startMin) : activity.start;
  return (
    <article
      className={`event cat-${activity.category} ${activity.locked ? 'is-locked' : ''} ${activity.optional ? 'is-optional' : ''} ${warnings.length ? 'is-warn' : ''} ${holding.current === activity.id ? 'is-holding' : ''}`}
      style={{ top, height: Math.max(height, 28), left: `${(col / cols) * 100}%`, width: `${100 / cols}%` }}
      onPointerDown={down}
      onClick={(event) => {
        if (suppress.current) { suppress.current = false; return; }
        if (event.detail > 1) return;
        clearTimeout(clickTimer.current);
        clickTimer.current = setTimeout(() => onPreview(activity), 220);
      }}
      onDoubleClick={() => { clearTimeout(clickTimer.current); onEdit(activity); }}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => { if (event.key === 'Enter') onPreview(activity); }}
    >
      <span className="event-time">{startLabel}</span>
      <span className="event-name">{activity.name}</span>
      {height > 52 ? <span className="event-dur">{formatDuration(shownDur)}</span> : null}
      {warnings[0] ? <span className="event-warn">{warnings[0].text}</span> : null}
      <span className="resize-handle" data-resize="1" />
    </article>
  );
}

export function Planner({ onEdit, onCreate }) {
  const { seed, model, draft, highlightKeys, updateActivity, deleteActivity, setLegOverride, toggleCheck } = useDraft();
  const [dayId, setDayId] = useState(seed.days[1].id);
  const [cal, setCal] = useState('week');
  const [scope, setScope] = useState('trip');
  const [week, setWeek] = useState(0);
  const [preview, setPreview] = useState(null);
  const [segment, setSegment] = useState(null);
  const [holdingId, setHoldingId] = useState(null);
  const [live, setLive] = useState(null);
  const [armedDelete, setArmedDelete] = useState(false);
  const day = seed.days.find((item) => item.id === dayId) || seed.days[0];
  const clock = useNow(day.timezone);
  const days = seed.days.slice(week * 3, week * 3 + 3);
  const previewActivity = model.activities.find((item) => item.id === preview?.id) || null;

  function chooseDay(next) {
    setDayId(next.id);
    setWeek(Math.floor(seed.days.findIndex((item) => item.id === next.id) / 3));
  }

  return (
    <div className="plan" data-testid="plan-page">
      <MapPanel
        activities={model.activities}
        segments={model.segments}
        day={day}
        scope={scope}
        onScope={setScope}
        highlightKeys={highlightKeys}
        onPreview={(activity) => { setPreview(activity); chooseDay(seed.days.find((item) => item.id === activity.dayId) || day); }}
        onEditSegment={setSegment}
        days={seed.days}
        onSelectDay={chooseDay}
      />
      <section className="cal-card">
        <header className="cal-head" style={{ background: dayColor(day.date), color: dayInk(day.date) }}>
          <div key={day.id} className="date-switch">
            <button type="button" onClick={() => chooseDay(seed.days[Math.max(0, seed.days.indexOf(day) - 1)])} aria-label="前一天">‹</button>
            <div>
              <p className="date-pop">{monthDayLabel(day.date)} {weekdayLabel(day.date, day.timezone)} · {day.title}</p>
              <small>{day.summary}</small>
            </div>
            <span className="glyph-slide"><DayGlyph name={day.glyph} label={day.glyphLabel} /></span>
            <button type="button" onClick={() => chooseDay(seed.days[Math.min(seed.days.length - 1, seed.days.indexOf(day) + 1)])} aria-label="後一天">›</button>
          </div>
          <div className="segmented">
            <button type="button" className={cal === 'week' ? 'is-on' : ''} onClick={() => setCal('week')}>週</button>
            <button type="button" className={cal === 'day' ? 'is-on' : ''} onClick={() => setCal('day')}>日</button>
          </div>
        </header>
        <p className="now-chip" data-testid="now-clock">{ZONE_LABEL[day.timezone]}現在 {clock.hhmm}</p>
        {cal === 'week' ? (
          <WeekView
            days={days}
            allDays={seed.days}
            activities={model.activities}
            warnings={model.warnings}
            selected={day}
            clock={clock}
            week={week}
            setWeek={setWeek}
            onPick={chooseDay}
            holding={{ current: holdingId, set: setHoldingId, live: setLive }}
            live={live}
            onPreview={setPreview}
            onEdit={onEdit}
            onCommit={(activity, patch) => updateActivity(activity.id, patch)}
          />
        ) : (
          <DayTimeline
            day={day}
            activities={model.activities.filter((item) => item.dayId === day.id)}
            warnings={model.warnings}
            clock={clock}
            onPreview={setPreview}
            onEdit={onEdit}
          />
        )}
        {previewActivity ? (
          <aside className="preview" data-testid="preview">
            <h3>{previewActivity.name}</h3>
            <p>{previewActivity.start} · {formatDuration(previewActivity.durationMin)} · {CATEGORY_LABEL[previewActivity.category]}</p>
            {previewActivity.timezone !== day.timezone ? <p>{ZONE_LABEL[previewActivity.timezone]}時間</p> : null}
            {previewActivity.place ? <p>{previewActivity.place.name}</p> : null}
            {previewActivity.transport?.from ? <p>{previewActivity.transport.from.name} → {previewActivity.transport.to?.name} · {MODE_LABEL[previewActivity.transport.mode]}</p> : null}
            <p>{previewActivity.cost ? formatAmount(previewActivity.cost.amount, previewActivity.cost.currency) : '費用待確認'}</p>
            <p>{previewActivity.notes}</p>
            {(model.warnings[previewActivity.id] || []).map((item) => <p key={item.text} className="warn-text">{item.text}</p>)}
            <div className="row-actions">
              <button type="button" onClick={() => onEdit(previewActivity)}>編輯</button>
              <button type="button" onClick={() => {
                if (previewActivity.locked && !armedDelete) { setArmedDelete(true); return; }
                deleteActivity(previewActivity.id);
                setPreview(null);
                setArmedDelete(false);
              }}>{previewActivity.locked && !armedDelete ? '鎖定中，再按刪除' : '刪除'}</button>
              <button type="button" onClick={() => setPreview(null)}>關閉</button>
            </div>
          </aside>
        ) : null}
      </section>
      <Films activities={model.activities} days={seed.days} onPick={(item) => { chooseDay(seed.days.find((dayItem) => dayItem.id === item.dayId)); setScope('day'); setCal('day'); setPreview(item); }} />
      <section className="page-card">
        <h2>要提早訂</h2>
        <ul className="check-list">
          {seed.checklist.map((item) => (
            <li key={item.id}>
              <label>
                <input type="checkbox" checked={Boolean(draft.checklistChecked?.[item.id])} onChange={() => toggleCheck(item.id)} />
                <span>{item.text}</span>
              </label>
              <small>{item.meta}</small>
            </li>
          ))}
        </ul>
      </section>
      <details className="page-card">
        <summary>假設與待查（{seed.assumptions.length}）</summary>
        <ul>{seed.assumptions.map((text) => <li key={text}>{text}</li>)}</ul>
        <h3>需要先決定</h3>
        <ul>{seed.openQuestions.map((text) => <li key={text}>{text}</li>)}</ul>
      </details>
      <footer className="links">
        {seed.links.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noreferrer">{link.title}</a>)}
      </footer>
      {segment ? (
        <SegmentEditor segment={segment} onClose={() => setSegment(null)} onSave={(patch) => {
          if (segment.kind === 'activity') {
            const activity = draft.activities.find((item) => item.id === segment.activityId);
            updateActivity(segment.activityId, {
              durationMin: patch.durationMin,
              cost: patch.cost ?? activity?.cost ?? null,
              transport: activity?.transport ? { ...activity.transport, mode: patch.mode, icons: [patch.mode] } : activity?.transport,
            });
          } else {
            setLegOverride({ key: segment.key, mode: patch.mode, durationMin: patch.durationMin, cost: patch.cost, manual: true });
          }
          setSegment(null);
        }} />
      ) : null}
      <button type="button" className="hidden-create" onClick={() => onCreate(day)} hidden>新增</button>
    </div>
  );
}

function WeekView({ days, allDays, activities, warnings, selected, clock, week, setWeek, onPick, holding, live, onPreview, onEdit, onCommit }) {
  const height = (END - START) * PX;
  const showLine = clock.minutes >= START && clock.minutes <= END;
  return (
    <div data-testid="week-view">
      <div className="week-nav">
        <button type="button" disabled={week === 0} onClick={() => setWeek(week - 1)}>上一段</button>
        <span>點一下預覽，點兩下編輯。按住 3 秒可拖。</span>
        <button type="button" disabled={(week + 1) * 3 >= allDays.length} onClick={() => setWeek(week + 1)}>下一段</button>
      </div>
      <div className="week-scroll">
        <div className="week-grid" style={{ gridTemplateColumns: `44px repeat(${days.length}, minmax(0, 1fr))` }}>
          <div className="week-corner" />
          {days.map((day) => (
            <button key={day.id} type="button" className={day.id === selected.id ? 'day-tab is-on' : 'day-tab'} style={day.id === selected.id ? { background: dayColor(day.date), color: dayInk(day.date) } : undefined} onClick={() => onPick(day)}>
              <DayGlyph name={day.glyph} label={day.glyphLabel} />
              <span>{monthDayLabel(day.date)}</span>
              <small>{day.title}</small>
            </button>
          ))}
          <div className="time-gutter" style={{ height }}>
            {Array.from({ length: (END - START) / 60 + 1 }, (_, index) => {
              const mins = START + index * 60;
              return <span key={mins} style={{ top: (mins - START) * PX }}>{hm(mins)}</span>;
            })}
            {showLine ? <strong className="now-label" style={{ top: (clock.minutes - START) * PX }}>{clock.hhmm}</strong> : null}
          </div>
          {days.map((day) => {
            const placed = activities.filter((item) => item.dayId === day.id).map((activity) => ({ activity, ...project(activity, day) })).filter((item) => !item.offChart);
            const off = activities.filter((item) => item.dayId === day.id && project(item, day).offChart);
            const laid = layout(placed.map((item) => ({
              ...item,
              startMin: live?.id === item.activity.id ? live.startMin : item.startMin,
              endMin: live?.id === item.activity.id ? live.startMin + live.durationMin : item.endMin,
            })));
            return (
              <div key={day.id} className="day-col" style={{ height }}>
                {off.map((activity) => <button key={activity.id} type="button" className="offchart" onClick={() => onPreview(activity)}>{activity.start} {activity.name}</button>)}
                {Array.from({ length: (END - START) / 60 }, (_, index) => <i key={index} className="hour-line" style={{ top: index * 60 * PX }} />)}
                {showLine && day.id === selected.id ? <b className="now-line" style={{ top: (clock.minutes - START) * PX }} /> : null}
                {laid.map((item) => (
                  <EventCard
                    key={item.activity.id}
                    activity={item.activity}
                    top={(item.startMin - START) * PX}
                    height={Math.max(18, (item.endMin - item.startMin) * PX)}
                    col={item.col}
                    cols={item.cols}
                    live={live?.id === item.activity.id ? live : null}
                    holding={holding}
                    warnings={warnings[item.activity.id] || []}
                    onPreview={onPreview}
                    onEdit={onEdit}
                    startMin={item.startMin}
                    zone={day.timezone}
                    onCommit={onCommit}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DayTimeline({ day, activities, warnings, clock, onPreview, onEdit }) {
  const scrollRef = useRef(null);
  const axisRef = useRef(null);
  const ordered = useMemo(() => [...activities].sort((a, b) => activityInterval(a).start - activityInterval(b).start), [activities]);
  const onChart = ordered.filter((activity) => !project(activity, day).offChart);
  const off = ordered.filter((activity) => project(activity, day).offChart);
  const spanStart = onChart.length ? Math.min(...onChart.map((activity) => project(activity, day).startMin)) - 20 : START;
  const spanEnd = onChart.length ? Math.max(...onChart.map((activity) => project(activity, day).endMin)) + 20 : END;
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const cards = [...root.querySelectorAll('[data-act]')];
      const mid = root.scrollTop + root.clientHeight / 2;
      let best = null;
      let bestDist = Infinity;
      const viewTop = root.scrollTop;
      const viewBot = viewTop + root.clientHeight;
      const visible = new Set();
      for (const el of cards) {
        const center = el.offsetTop + el.offsetHeight / 2;
        const dist = Math.abs(center - mid);
        if (dist < bestDist) { bestDist = dist; best = el; }
        if (el.offsetTop + el.offsetHeight > viewTop + 8 && el.offsetTop < viewBot - 8) visible.add(el.dataset.act);
        const intensity = Math.min(1, dist / (root.clientHeight * 0.55));
        const focus = false;
        el.style.setProperty('--fade', focus ? '0' : intensity.toFixed(3));
        el.style.setProperty('--blur', focus ? '0px' : `${(0.15 + intensity * 1.6).toFixed(2)}px`);
        el.classList.toggle('is-focus', el === best);
      }
      if (best) {
        best.style.setProperty('--fade', '0');
        best.style.setProperty('--blur', '0px');
      }
      for (const dot of axisRef.current?.querySelectorAll('[data-axis]') || []) {
        dot.classList.toggle('is-on', visible.has(dot.dataset.axis));
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const onWheel = (event) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      let px = event.deltaY;
      if (event.deltaMode === 1) px *= 16;
      if (event.deltaMode === 2) px = Math.sign(event.deltaY) * root.clientHeight;
      root.scrollTop += Math.sign(px) * Math.min(32, Math.abs(px));
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    root.addEventListener('wheel', onWheel, { passive: false });
    update();
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener('scroll', onScroll);
      root.removeEventListener('wheel', onWheel);
    };
  }, [ordered, day.id]);
  const nowTop = ((clock.minutes - spanStart) / (spanEnd - spanStart)) * 100;
  return (
    <div className="day-layout" data-testid="day-timeline">
      <div className="day-axis" ref={axisRef}>
        {onChart.map((activity) => {
          const pos = project(activity, day);
          const top = ((pos.startMin - spanStart) / (spanEnd - spanStart)) * 100;
          return <span key={activity.id} data-axis={activity.id} className="axis-dot" style={{ top: `${top}%`, background: 'transparent' }} />;
        })}
        {nowTop >= 0 && nowTop <= 100 ? <strong className="axis-now" style={{ top: `${nowTop}%` }}>{clock.hhmm}</strong> : <strong className="axis-now edge">{clock.hhmm}</strong>}
      </div>
      <div className="day-scroll" ref={scrollRef}>
        {off.map((activity) => (
          <button key={activity.id} type="button" className="offchart" onClick={() => onPreview(activity)}>{activity.start} {ZONE_LABEL[activity.timezone]} · {activity.name}</button>
        ))}
        {ordered.filter((activity) => !project(activity, day).offChart).map((activity) => (
          <article key={activity.id} data-act={activity.id} className={`day-card cat-${activity.category}`} onClick={() => onPreview(activity)} onDoubleClick={() => onEdit(activity)}>
            <header>
              <time>{activity.start}</time>
              <span>{formatDuration(activity.durationMin)}</span>
              {activity.locked ? <em>鎖定</em> : null}
              {activity.optional ? <em>待決定</em> : null}
              {activity.timeTentative ? <em>時間待查</em> : null}
              {activity.film ? <em>電影</em> : null}
            </header>
            <h3>{activity.name}</h3>
            <p>{CATEGORY_LABEL[activity.category]}{activity.place ? ` · ${activity.place.name}` : ''}</p>
            {activity.transport?.from ? (
              <p className="transport-line">{activity.transport.icons?.map((icon) => MODE_LABEL[icon]).join(' · ')} · {activity.transport.from.name} → {activity.transport.to?.name}</p>
            ) : null}
            <p>{activity.cost?.amount != null ? formatAmount(activity.cost.amount, activity.cost.currency) : '費用待確認'}</p>
            <p className="notes">{activity.notes}</p>
            {(warnings[activity.id] || []).map((item) => <p key={item.text} className="warn-text">{item.text}</p>)}
            {activity.film ? <a href={activity.film.href} target="_blank" rel="noreferrer">{activity.film.source}</a> : null}
          </article>
        ))}
      </div>
    </div>
  );
}

function Films({ activities, days, onPick }) {
  const films = activities.filter((activity) => activity.film);
  if (!films.length) return null;
  return (
    <section className="page-card films" data-testid="films">
      <h2>電影取景地</h2>
      <p className="muted">只連官網，沒有票價。虛線或「待決定」不是預設路線。</p>
      <ul>
        {films.map((activity) => {
          const day = days.find((item) => item.id === activity.dayId);
          return (
            <li key={activity.id}>
              <button type="button" onClick={() => onPick(activity)}>{monthDayLabel(day.date)} {activity.name}</button>
              {activity.optional ? <span className="badge">待決定</span> : null}
              <a href={activity.film.href} target="_blank" rel="noreferrer">{activity.film.source}</a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
