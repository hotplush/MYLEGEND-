import React from 'react';
import type { CharacterId, PaletteId } from '../../types/game';
import { getExpressionSrc, type FighterExpression } from '../../data/fighterExpressions';
import { PixelPortrait } from './PixelPortrait';

interface ExpressionPortraitProps {
  characterId: CharacterId;
  expression: FighterExpression;
  palette?: PaletteId;
}

/** Retrato com expressão, olhando para a direita. Quem ainda não tem arte aparece com o sprite. */
export const ExpressionPortrait: React.FC<ExpressionPortraitProps> = ({
  characterId,
  expression,
  palette = 'original',
}) => {
  const src = getExpressionSrc(characterId, expression);
  return src ? (
    <img src={src} alt="" draggable={false} />
  ) : (
    <PixelPortrait
      characterId={characterId}
      palette={palette}
      facing={1}
      width={300}
      height={300}
      scale={5}
      showFloor={false}
    />
  );
};
