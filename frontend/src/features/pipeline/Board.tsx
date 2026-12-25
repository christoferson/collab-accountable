import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type Over,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlarmClock, Plus, Target, TrendingUp, type LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StageChip } from '../../components/Chips';
import { Money } from '../../components/Money';
import { formatMoney } from '../../utils/money';
import { boardTotals, dealsInStage } from '../../utils/board';
import { isLate } from '../../utils/late';
import { STAGES, stageByKey, type StageKey } from '../../utils/stages';
import { STAGE_STYLE } from '../../utils/stageStyle';
import type { Deal } from './api';
import { BoardCard } from './BoardCard';

type Items = Record<StageKey, number[]>;

function SummaryTile({
  icon: Icon,
  tone,
  label,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-panel bg-white px-5 py-4 shadow-panel">
      <span className={`grid size-11 place-items-center rounded-xl ${tone}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <p className="text-sm font-medium text-ink-2">{label}</p>
        {children}
      </div>
    </div>
  );
}

const columnId = (stage: StageKey) => `column-${stage}`;
const isColumnId = (id: UniqueIdentifier): id is string => typeof id === 'string' && id.startsWith('column-');

function groupByStage(deals: Deal[]): Items {
  const items = Object.fromEntries(STAGES.map((stage) => [stage.key, [] as number[]])) as Items;
  for (const stage of STAGES) items[stage.key] = dealsInStage(deals, stage.key).map((deal) => deal.id);
  return items;
}

function findStage(items: Items, id: UniqueIdentifier): StageKey | undefined {
  if (isColumnId(id)) return id.slice('column-'.length) as StageKey;
  return STAGES.find((stage) => items[stage.key].includes(id as number))?.key;
}

/** The cards with the held card taken out of `from` and put in `to`: at the end of an empty column, or at the place of the card it is over. */
function placeInColumn(items: Items, from: StageKey, to: StageKey, active: DragOverEvent['active'], over: Over): Items {
  const target = items[to];
  let index = target.length;
  if (!isColumnId(over.id)) {
    const overIndex = target.indexOf(over.id as number);
    const translated = active.rect.current.translated;
    const below = translated ? translated.top > over.rect.top + over.rect.height : false;
    index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : target.length;
  }
  return {
    ...items,
    [from]: items[from].filter((id) => id !== active.id),
    [to]: [...target.slice(0, index), active.id as number, ...target.slice(index)],
  };
}

/** The column and place where the held card was dropped. */
function dropPlace(items: Items, active: DragEndEvent['active'], over: Over) {
  const dealId = active.id as number;
  let stage = findStage(items, dealId);
  if (!stage) return undefined;
  let next = items;

  // A drop can come before the board has taken up the last "over" report (the guard in handleDragOver skips reports
  // for one frame after a move). Then the card is still in its old column, so place it where it was dropped.
  const overStage = findStage(items, over.id);
  if (overStage && overStage !== stage) {
    next = placeInColumn(items, stage, overStage, active, over);
    stage = overStage;
  }

  if (!isColumnId(over.id) && overStage === stage) {
    const from = next[stage].indexOf(dealId);
    const to = next[stage].indexOf(over.id as number);
    if (from !== to && to >= 0) next = { ...next, [stage]: arrayMove(next[stage], from, to) };
  }

  return { stage, index: next[stage].indexOf(dealId) };
}

function SortableCard({ deal, today }: { deal: Deal; today: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={`${deal.name}, ${deal.organization_name}`}
      className="touch-none rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cerulean"
    >
      {isDragging ? (
        <div className="h-24 rounded-card bg-sea-green/20" aria-hidden />
      ) : (
        <BoardCard deal={deal} today={today} />
      )}
    </div>
  );
}

function Column({
  stage,
  ids,
  dealsById,
  today,
  totals,
  onAdd,
}: {
  stage: StageKey;
  ids: number[];
  dealsById: Map<number, Deal>;
  today: string;
  totals: ReturnType<typeof boardTotals>['columns'][number];
  onAdd: (stage: StageKey) => void;
}) {
  const { setNodeRef } = useDroppable({ id: columnId(stage) });
  const name = stageByKey(stage).name;
  return (
    <section aria-label={name} className="flex flex-col gap-2.5 rounded-panel bg-column p-3">
      <header className="flex flex-col gap-1 px-0.5 pb-1.5">
        <div className="flex items-center gap-2">
          <StageChip stage={stage} />
          <span className="text-sm font-semibold text-ink-2" aria-label={`${totals.count} deals`}>
            {totals.count}
          </span>
          <button
            type="button"
            onClick={() => onAdd(stage)}
            aria-label={`Add a deal to ${name}`}
            title={`Add a deal to ${name}`}
            className="ml-auto grid size-[30px] place-items-center rounded-[10px] bg-white hover:bg-sea-mist"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        <Money amount={totals.value} className="mt-1 text-sm font-semibold" />
        {totals.expectedRevenue !== null ? (
          <span className="text-[11px] whitespace-nowrap text-ink-2">
            Expected <span className="font-mono">{formatMoney(totals.expectedRevenue)}</span>
          </span>
        ) : (
          <span className="text-[11px] text-ink-2">Closed deals</span>
        )}
      </header>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex min-h-24 flex-col gap-2.5" data-column={stage}>
          {ids.map((id) => {
            const deal = dealsById.get(id);
            return deal ? <SortableCard key={id} deal={deal} today={today} /> : null;
          })}
        </div>
      </SortableContext>
    </section>
  );
}

/** Six columns of cards that can be dragged with the mouse or the keyboard, to another column or within one. */
export function Board({
  deals,
  today,
  onMove,
  onAdd,
}: {
  deals: Deal[];
  today: string;
  onMove: (deal: Deal, stage: StageKey, index: number) => void;
  onAdd: (stage: StageKey) => void;
}) {
  const dealsById = useMemo(() => new Map(deals.map((deal) => [deal.id, deal])), [deals]);
  const totals = useMemo(() => boardTotals(deals), [deals]);
  const openStages = totals.columns
    .filter((column) => column.expectedRevenue !== null)
    .map((column) => ({ key: column.stage, name: stageByKey(column.stage).name, value: column.value }));
  const savedItems = useMemo(() => groupByStage(deals), [deals]);
  const [heldItems, setHeldItems] = useState<Items>(savedItems);
  const [activeId, setActiveId] = useState<number | null>(null);
  // While no card is held, the board shows exactly what the cached deals say.
  const items = activeId === null ? savedItems : heldItems;

  // The keyboard getter needs the current columns, and a drag keeps the getter it started with.
  const itemsRef = useRef(items);
  useLayoutEffect(() => {
    itemsRef.current = items;
  }, [items]);

  /**
   * Up and down move between the cards of a column, as the library does. Left and right jump to the same place in
   * the next column, or to its empty space, which the library's own rule does not do across separate columns.
   */
  const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return sortableKeyboardCoordinates(event, args);
    event.preventDefault();
    const { active, over, droppableRects } = args.context;
    if (!active) return undefined;

    const current = itemsRef.current;
    const here = findStage(current, over?.id ?? active.id);
    if (!here) return undefined;
    const target = STAGES.findIndex((stage) => stage.key === here) + (event.code === 'ArrowRight' ? 1 : -1);
    if (target < 0 || target >= STAGES.length) return undefined;

    const nextStage = STAGES[target].key;
    const cards = current[nextStage].filter((id) => id !== active.id);
    const place = over && !isColumnId(over.id) ? current[here].indexOf(over.id as number) : 0;
    const destination = cards.length > 0 ? cards[Math.min(Math.max(place, 0), cards.length - 1)] : columnId(nextStage);
    const rect = droppableRects.get(destination);
    return rect ? { x: rect.left, y: rect.top } : undefined;
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  );

  function handleDragStart(event: DragStartEvent) {
    setHeldItems(savedItems);
    setActiveId(event.active.id as number);
  }

  // Moving a card into a column shifts the cards under the pointer, which can make the drag library report the old
  // column as "over" again, then the new one, in a loop that React stops with an error. After a move to another
  // column, wait for the board to be drawn before reacting to the next "over" report.
  const justMoved = useRef(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      justMoved.current = false;
    });
    return () => cancelAnimationFrame(frame);
  }, [items]);

  function handleDragOver({ active, over, activatorEvent }: DragOverEvent) {
    // The keyboard moves one step per key press and cannot loop, so only the mouse waits.
    const byKeyboard = activatorEvent instanceof KeyboardEvent;
    if (!over || (justMoved.current && !byKeyboard)) return;
    const from = findStage(items, active.id);
    const to = findStage(items, over.id);
    if (!from || !to || from === to) return;
    justMoved.current = true;

    setHeldItems((previous) => placeInColumn(previous, from, to, active, over));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const deal = dealsById.get(active.id as number);
    const place = over ? dropPlace(items, active, over) : undefined;
    if (deal && place && (deal.stage !== place.stage || deal.position !== place.index))
      onMove(deal, place.stage, place.index);
    setActiveId(null);
  }

  function handleDragCancel() {
    setActiveId(null);
  }

  const nameOf = (id: UniqueIdentifier) => dealsById.get(id as number)?.name ?? 'Deal';
  const stageName = (id: UniqueIdentifier | undefined) => {
    const stage = id === undefined ? undefined : findStage(items, id);
    return stage ? stageByKey(stage).name : '';
  };
  // The place a card would take if dropped now: the place of the card it is over, or the end of an empty column.
  const placeOf = (over: UniqueIdentifier | undefined) => {
    if (over === undefined) return '';
    const stage = findStage(items, over);
    if (!stage) return '';
    const count = items[stage].length;
    const place = isColumnId(over) ? count : items[stage].indexOf(over as number) + 1;
    return ` at place ${place} of ${count}`;
  };

  const active = activeId === null ? null : (dealsById.get(activeId) ?? null);

  return (
    <div>
      <div className="mb-5 grid grid-cols-[repeat(3,auto)_1fr] gap-5">
        <SummaryTile icon={Target} tone="bg-sea-green text-midnight" label="Open pipeline">
          <Money amount={totals.openValue} className="text-[22px] font-semibold" />
        </SummaryTile>
        <SummaryTile icon={TrendingUp} tone="bg-marigold text-midnight" label="Expected revenue">
          <Money amount={totals.openExpectedRevenue} className="text-[22px] font-semibold" />
        </SummaryTile>
        <SummaryTile icon={AlarmClock} tone="bg-raspberry text-white" label="Late deals">
          <span className="font-mono text-[22px] font-semibold" data-testid="late-deals">
            {deals.filter((deal) => isLate(deal, today)).length}
          </span>
        </SummaryTile>
        <div className="rounded-panel bg-white px-5 py-4 shadow-panel">
          <p className="mb-2.5 text-sm font-medium text-ink-2">Open value by stage</p>
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {openStages.map((stage) => (
              <span
                key={stage.key}
                className={STAGE_STYLE[stage.key].bg}
                style={{ flexGrow: Math.max(stage.value, 0.0001) }}
              />
            ))}
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
            {openStages.map((stage) => (
              <li key={stage.key} className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${STAGE_STYLE[stage.key].bg}`} aria-hidden />
                {stage.name}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
            onDragOver: ({ active, over }) =>
              over ? `${nameOf(active.id)} is over ${stageName(over.id)}${placeOf(over.id)}.` : '',
            onDragEnd: ({ active, over }) =>
              over
                ? `Dropped ${nameOf(active.id)} in ${stageName(over.id)}${placeOf(over.id)}.`
                : `${nameOf(active.id)} was dropped outside a column.`,
            onDragCancel: ({ active }) => `Moving ${nameOf(active.id)} was cancelled. It is back where it was.`,
          },
          screenReaderInstructions: {
            draggable:
              'To pick up a deal, press space or enter. Use the arrow keys to move it to another place or column, then press space or enter to drop it. Press escape to cancel.',
          },
        }}
      >
        <div className="grid grid-cols-[repeat(6,minmax(176px,1fr))] items-start gap-3 overflow-x-auto pb-2">
          {STAGES.map((stage, index) => (
            <Column
              key={stage.key}
              stage={stage.key}
              ids={items[stage.key]}
              dealsById={dealsById}
              today={today}
              totals={totals.columns[index]}
              onAdd={onAdd}
            />
          ))}
        </div>
        <DragOverlay>{active ? <BoardCard deal={active} today={today} lifted /> : null}</DragOverlay>
      </DndContext>
    </div>
  );
}
