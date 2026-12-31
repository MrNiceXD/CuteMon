'use client';

import { useMemo, useSyncExternalStore } from 'react';
import {
  GameItemIconId,
  getBadgeDataUrl,
  getBallDataUrl,
  getItemDataUrl,
  getLeaderDataUrl,
  getPokeGoldDataUrl,
  getPokemonDataUrl,
  getTmDiscDataUrl,
} from '@/lib/game/sprites';
import { BallType, PokemonType } from '@/lib/game/types';

const emptySubscribe = () => () => {};
function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function PokemonSprite({
  slug,
  isShiny = false,
  alt,
  size = 56,
  className = '',
}: {
  slug: string;
  isShiny?: boolean;
  alt: string;
  size?: number;
  className?: string;
}) {
  const isClient = useIsClient();
  const src = useMemo(
    () => (isClient ? getPokemonDataUrl(slug, isShiny) : ''),
    [isClient, slug, isShiny]
  );

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-md bg-white/5 shrink-0 ${className}`}
        aria-label={alt}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 ${className}`}
    />
  );
}

export function BallSprite({
  ball,
  size = 24,
  className = '',
}: {
  ball: BallType;
  size?: number;
  className?: string;
}) {
  const isClient = useIsClient();
  const src = useMemo(() => (isClient ? getBallDataUrl(ball) : ''), [isClient, ball]);

  if (!src) {
    return <div style={{ width: size, height: size }} className={`shrink-0 ${className}`} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={ball}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 ${className}`}
    />
  );
}

export function ItemSprite({
  item,
  alt,
  size = 28,
  className = '',
}: {
  item: GameItemIconId;
  alt?: string;
  size?: number;
  className?: string;
}) {
  const isClient = useIsClient();
  const src = useMemo(() => (isClient ? getItemDataUrl(item) : ''), [isClient, item]);

  if (!src) {
    return <div style={{ width: size, height: size }} className={`shrink-0 ${className}`} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? item}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 ${className}`}
    />
  );
}

export function BadgeSprite({
  badgeId,
  alt,
  size = 36,
  className = '',
}: {
  badgeId: string;
  alt?: string;
  size?: number;
  className?: string;
}) {
  const isClient = useIsClient();
  const src = useMemo(() => (isClient ? getBadgeDataUrl(badgeId) : ''), [isClient, badgeId]);

  if (!src) {
    return <div style={{ width: size, height: size }} className={`shrink-0 ${className}`} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? badgeId}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 ${className}`}
    />
  );
}

export function LeaderSprite({
  leaderId,
  alt,
  size = 44,
  className = '',
}: {
  leaderId: string;
  alt?: string;
  size?: number;
  className?: string;
}) {
  const isClient = useIsClient();
  const src = useMemo(() => (isClient ? getLeaderDataUrl(leaderId) : ''), [isClient, leaderId]);

  if (!src) {
    return <div style={{ width: size, height: size }} className={`shrink-0 ${className}`} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? leaderId}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 rounded-full ${className}`}
    />
  );
}

export function PokeGoldIcon({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const isClient = useIsClient();
  const src = useMemo(() => (isClient ? getPokeGoldDataUrl() : ''), [isClient]);

  if (!src) {
    return <div style={{ width: size, height: size }} className={`shrink-0 ${className}`} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="PokéGold"
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 ${className}`}
    />
  );
}

export function TmDiscSprite({
  type,
  isHm = false,
  alt,
  size = 36,
  className = '',
}: {
  type: PokemonType;
  isHm?: boolean;
  alt?: string;
  size?: number;
  className?: string;
}) {
  const isClient = useIsClient();
  const src = useMemo(
    () => (isClient ? getTmDiscDataUrl(type, isHm) : ''),
    [isClient, type, isHm]
  );

  if (!src) {
    return <div style={{ width: size, height: size }} className={`shrink-0 ${className}`} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? `${isHm ? 'HM' : 'TM'} ${type}`}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 ${className}`}
    />
  );
}
