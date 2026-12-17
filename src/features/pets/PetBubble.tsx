import type { PetLine } from '../../types/game';
import { Jp } from '../../components/japanese/Jp';

/** A pet's speech: Japanese with furigana on top, English underneath. */
export function PetBubble({ line, className = '' }: { line: PetLine; className?: string }) {
  return (
    <span className={`pet-bubble-text ${className}`}>
      {line.ja && <Jp text={line.ja} furigana="all" spaced className="pet-bubble-ja" />}
      <span className={line.ja ? 'pet-bubble-en' : ''}>{line.en}</span>
    </span>
  );
}
