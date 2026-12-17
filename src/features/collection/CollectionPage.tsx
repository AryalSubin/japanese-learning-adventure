import { useState, type ReactNode } from 'react';
import { ACCESSORIES, COLLECTIBLES, DECORATIONS, ENVIRONMENTS, OUTFITS, RARITY_ORDER } from '../../game/shop/catalog';
import { COMPANIONS, friendshipProgress, getCompanion } from '../../game/companions/definitions';
import { ACHIEVEMENTS } from '../../game/achievements/definitions';
import { emblemFor } from '../../game/shop/itemIcons';
import {
  equipOnCompanion,
  MAX_DECORATIONS,
  purchaseItem,
  renameCompanion,
  setActiveCompanion,
  setEnvironment,
  toggleDecoration,
} from '../../game/shop/shopService';
import { getChapter, getLesson } from '../../curriculum/registry';
import { useActiveCompanion, useCompanions, useGameState, useOwnedItemIds } from '../../hooks/useLiveData';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useUiStore } from '../../stores/uiStore';
import { audioService } from '../../services/audioService';
import { CompanionScene } from '../../components/companion/CompanionScene';
import { CompanionAvatar } from '../../components/companion/CompanionAvatar';
import { DecorationArt, EnvironmentBackdrop } from '../../components/companion/SceneArt';
import { Dialog } from '../../components/shared/Dialog';
import { Icon } from '../../components/shared/Icon';
import { Coins, Loading, PageHeader, ProgressBar, RarityLabel } from '../../components/shared/Bits';
import type { CatalogItem } from '../../types/game';
import './collection.css';

type Tab = 'companions' | 'wardrobe' | 'garden' | 'cards' | 'shop';
const TABS: { id: Tab; label: string }[] = [
  { id: 'companions', label: 'Pets' },
  { id: 'wardrobe', label: 'Wardrobe' },
  { id: 'garden', label: 'Garden' },
  { id: 'cards', label: 'Cards' },
  { id: 'shop', label: 'Shop' },
];

/** Plain-language description of how an item is obtained. */
function howToGet(item: CatalogItem): string {
  const parts = item.unlocks.map((u) => {
    switch (u.type) {
      case 'starter':
        return 'Starter item';
      case 'shop':
        return `Shop: ${item.price} coins`;
      case 'achievement':
        return `Achievement: ${ACHIEVEMENTS.find((a) => a.id === u.achievementId)?.title ?? u.achievementId}`;
      case 'chapter':
        return `Complete ${getChapter(u.chapterId)?.region ?? 'a region'}`;
      case 'map':
        return `Found on the map after “${getLesson(u.afterLessonId)?.title ?? 'a lesson'}”`;
    }
  });
  return parts.join(' · or ');
}

const byRarityThenPrice = (a: CatalogItem, b: CatalogItem) =>
  RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) || (a.price ?? 0) - (b.price ?? 0);

export default function CollectionPage() {
  const [tab, setTab] = useState<Tab>('companions');
  const owned = useOwnedItemIds();
  const game = useGameState();
  const companions = useCompanions();
  const active = useActiveCompanion();
  const [confirm, setConfirm] = useState<CatalogItem | null>(null);
  const toast = useUiStore((s) => s.toast);

  const act = useAsyncAction(async (fn: () => Promise<void>, success?: string) => {
    await fn();
    audioService.play('tap');
    if (success) toast(success);
  });
  const buy = useAsyncAction(async (item: CatalogItem) => {
    await purchaseItem(item.id);
    audioService.play('unlock');
    toast(`Bought ${item.name}.`);
    setConfirm(null);
  });

  if (!owned || !game || !companions) return <Loading />;

  const buyButton = (item: CatalogItem) =>
    item.price !== undefined && item.unlocks.some((u) => u.type === 'shop') ? (
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirm(item)}>
        Buy · <Coins amount={item.price} />
      </button>
    ) : null;

  return (
    <div className="page">
      <PageHeader title="Pets & items" ja="なかま">
        Pets keep you company and grow friendlier as you study together. Everything here is cosmetic: it never changes how lessons work, and every item has a fixed price or a clear way to earn it, with no random draws.
      </PageHeader>

      <div className="collection-top">
        <div className="collection-scene">
          <CompanionScene height={240} />
        </div>
        <div className="collection-summary stack">
          <div className="stat">
            <span className="value">
              <Coins amount={game.coins} />
            </span>
            <span className="label">Coins to spend · {game.totalCoinsEarned.toLocaleString()} earned in total</span>
          </div>
          {active && <CompanionNameEditor key={active.companionId} companionId={active.companionId} nickname={active.nickname} onSave={(name) => act.run(() => renameCompanion(active.companionId, name), 'Name saved.')} />}
          <p className="small text-soft">Earn coins by finishing lessons, revision, missions and achievements.</p>
        </div>
      </div>

      <div className="segmented collection-tabs" role="tablist" aria-label="Collection sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {tab === 'companions' && (
          <div className="item-grid">
            {COMPANIONS.map((def) => {
              const rec = companions.find((c) => c.companionId === def.id);
              const isActive = game.activeCompanionId === def.id;
              return (
                <ItemTile
                  key={def.id}
                  item={def}
                  owned={Boolean(rec)}
                  art={<CompanionAvatar companionId={def.id} size={96} still mood={rec ? 'idle' : 'sleepy'} />}
                  subtitle={`${def.species} · ${def.personalityNote}`}
                  extra={
                    rec ? (
                      <FriendshipMeter affection={rec.affection} />
                    ) : null
                  }
                  action={
                    rec ? (
                      isActive ? (
                        <span className="chip chip-matcha">With you now</span>
                      ) : (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void act.run(() => setActiveCompanion(def.id), `${def.name} is now your companion.`)}>
                          Choose
                        </button>
                      )
                    ) : (
                      buyButton(def)
                    )
                  }
                />
              );
            })}
          </div>
        )}

        {tab === 'wardrobe' && active && (
          <div className="stack" style={{ gap: 'var(--s-6)' }}>
            {(
              [
                ['outfit', 'Outfits', OUTFITS],
                ['accessory', 'Accessories', ACCESSORIES],
              ] as const
            ).map(([slot, heading, items]) => (
              <section key={slot}>
                <h2 className="collection-h">{heading}</h2>
                <div className="item-grid">
                  {[...items].sort(byRarityThenPrice).map((item) => {
                    const has = owned.has(item.id);
                    const worn = slot === 'outfit' ? active.outfitId === item.id : active.accessoryId === item.id;
                    return (
                      <ItemTile
                        key={item.id}
                        item={item}
                        owned={has}
                        art={
                          <CompanionAvatar
                            companionId={active.companionId}
                            size={96}
                            still
                            {...(slot === 'outfit' ? { outfitId: item.id, accessoryId: active.accessoryId } : { accessoryId: item.id, outfitId: active.outfitId })}
                          />
                        }
                        action={
                          has ? (
                            <button
                              type="button"
                              className={`btn btn-sm ${worn ? 'btn-ghost' : 'btn-primary'}`}
                              onClick={() => void act.run(() => equipOnCompanion(active.companionId, slot, worn ? null : item.id))}
                            >
                              {worn ? 'Take off' : 'Wear'}
                            </button>
                          ) : (
                            buyButton(item)
                          )
                        }
                      />
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {tab === 'garden' && (
          <div className="stack" style={{ gap: 'var(--s-6)' }}>
            <section>
              <h2 className="collection-h">Scenes</h2>
              <div className="item-grid">
                {ENVIRONMENTS.map((item) => {
                  const has = owned.has(item.id);
                  const current = game.environmentId === item.id;
                  return (
                    <ItemTile
                      key={item.id}
                      item={item}
                      owned={has}
                      art={
                        <div className="env-thumb">
                          <EnvironmentBackdrop environmentId={item.id} />
                        </div>
                      }
                      action={
                        has ? (
                          current ? (
                            <span className="chip chip-matcha">In use</span>
                          ) : (
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => void act.run(() => setEnvironment(item.id))}>
                              Use scene
                            </button>
                          )
                        ) : (
                          buyButton(item)
                        )
                      }
                    />
                  );
                })}
              </div>
            </section>
            <section>
              <h2 className="collection-h">
                Decorations{' '}
                <span className="small text-soft">
                  ({game.decorationIds.length}/{MAX_DECORATIONS} placed)
                </span>
              </h2>
              <div className="item-grid">
                {DECORATIONS.map((item) => {
                  const has = owned.has(item.id);
                  const placed = game.decorationIds.includes(item.id);
                  return (
                    <ItemTile
                      key={item.id}
                      item={item}
                      owned={has}
                      art={<DecorationArt id={item.id} size={80} />}
                      action={
                        has ? (
                          <button type="button" className={`btn btn-sm ${placed ? 'btn-ghost' : 'btn-primary'}`} onClick={() => void act.run(() => toggleDecoration(item.id))}>
                            {placed ? 'Remove' : 'Place'}
                          </button>
                        ) : (
                          buyButton(item)
                        )
                      }
                    />
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {tab === 'cards' && (
          <>
            <p className="text-soft" style={{ marginBottom: 'var(--s-4)' }}>
              {COLLECTIBLES.filter((c) => owned.has(c.id)).length} of {COLLECTIBLES.length} cards collected.
            </p>
            <div className="card-grid">
              {COLLECTIBLES.map((item) => {
                const has = owned.has(item.id);
                return (
                  <article key={item.id} className={`collect-card rarity-frame-${item.rarity} ${has ? 'owned' : 'missing'}`}>
                    <span className="collect-emblem" aria-hidden="true">
                      {has ? emblemFor(item.id) : '？'}
                    </span>
                    <strong>{has ? item.name : '???'}</strong>
                    <RarityLabel rarity={item.rarity} />
                    <span className="small text-soft">{has ? item.description : howToGet(item)}</span>
                    {!has && buyButton(item)}
                  </article>
                );
              })}
            </div>
          </>
        )}

        {tab === 'shop' && (
          <>
            <p className="notice info" style={{ marginBottom: 'var(--s-4)' }}>
              Prices are fixed and you always know exactly what you are buying. Some items can't be bought: they are earned through lessons, regions and achievements.
            </p>
            <div className="item-grid">
              {[...COMPANIONS, ...OUTFITS, ...ACCESSORIES, ...ENVIRONMENTS, ...DECORATIONS, ...COLLECTIBLES]
                .filter((i) => i.price !== undefined && i.unlocks.some((u) => u.type === 'shop') && !owned.has(i.id))
                .sort((a, b) => (a.price ?? 0) - (b.price ?? 0))
                .map((item) => (
                  <ItemTile key={item.id} item={item} owned={false} art={<ShopArt item={item} companionId={active?.companionId} />} action={buyButton(item)} showHow={false} />
                ))}
            </div>
          </>
        )}
      </div>

      <Dialog
        open={Boolean(confirm)}
        title={confirm ? `Buy ${confirm.name}?` : ''}
        onClose={() => setConfirm(null)}
        actions={
          confirm && (
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" data-autofocus disabled={buy.pending || game.coins < (confirm.price ?? 0)} onClick={() => void buy.run(confirm)}>
                Buy for {confirm.price} coins
              </button>
            </>
          )
        }
      >
        {confirm && (
          <div className="stack">
            <p>{confirm.description}</p>
            <p className="small text-soft">
              You have {game.coins.toLocaleString()} coins.{' '}
              {game.coins < (confirm.price ?? 0) ? `You need ${(confirm.price ?? 0) - game.coins} more.` : `You'll have ${(game.coins - (confirm.price ?? 0)).toLocaleString()} left.`}
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function ShopArt({ item, companionId }: { item: CatalogItem; companionId: string | undefined }) {
  switch (item.category) {
    case 'companion':
      return <CompanionAvatar companionId={item.id} size={96} still />;
    case 'outfit':
      return companionId ? <CompanionAvatar companionId={companionId} outfitId={item.id} size={96} still /> : null;
    case 'accessory':
      return companionId ? <CompanionAvatar companionId={companionId} accessoryId={item.id} size={96} still /> : null;
    case 'environment':
      return (
        <div className="env-thumb">
          <EnvironmentBackdrop environmentId={item.id} />
        </div>
      );
    case 'decoration':
      return <DecorationArt id={item.id} size={80} />;
    default:
      return (
        <span className="collect-emblem" aria-hidden="true">
          {emblemFor(item.id)}
        </span>
      );
  }
}

function ItemTile({
  item,
  owned,
  art,
  action,
  subtitle,
  extra,
  showHow = true,
}: {
  item: CatalogItem;
  owned: boolean;
  art: ReactNode;
  action: ReactNode;
  subtitle?: string;
  extra?: ReactNode;
  showHow?: boolean;
}) {
  return (
    <article className={`item-tile ${owned ? 'owned' : 'not-owned'}`}>
      <div className="item-art">{art}</div>
      <div className="item-info">
        <div className="row" style={{ gap: 'var(--s-2)' }}>
          <strong>{item.name}</strong>
          <RarityLabel rarity={item.rarity} />
        </div>
        {subtitle && <span className="small text-soft">{subtitle}</span>}
        <span className="small text-soft">{item.description}</span>
        {extra}
        {!owned && showHow && <span className="small item-how">{howToGet(item)}</span>}
      </div>
      <div className="item-action">{action}</div>
    </article>
  );
}

function CompanionNameEditor({ companionId, nickname, onSave }: { companionId: string; nickname: string | undefined; onSave: (name: string) => void }) {
  const def = getCompanion(companionId);
  const [value, setValue] = useState(nickname ?? '');
  return (
    <form
      className="field"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(value);
      }}
    >
      <label className="field-label" htmlFor="companion-name">
        Companion name
      </label>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input id="companion-name" className="input" value={value} maxLength={20} placeholder={def?.name} onChange={(e) => setValue(e.target.value)} />
        <button type="submit" className="btn btn-secondary" disabled={(nickname ?? '') === value.trim()}>
          Save
        </button>
      </div>
      <span className="field-hint">Leave empty to use “{def?.name}”.</span>
    </form>
  );
}

function FriendshipMeter({ affection }: { affection: number }) {
  const f = friendshipProgress(affection);
  return (
    <span className="stack" style={{ gap: 2 }}>
      <span className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <Icon name="heart" size={14} /> {f.title}
        {f.next !== null ? ` · ${f.current}/${f.next}` : ''}
      </span>
      {f.next !== null && <ProgressBar value={f.current} max={f.next} label="Friendship" />}
    </span>
  );
}
