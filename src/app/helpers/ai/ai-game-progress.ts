import { GameState } from 'src/app/types/ai';

export interface GameProgressCurvePoint {
  progress: number;
  value: number;
}

// Not every player reaches the finale trigger, so the expected total at game end is lower than playersCount * trigger.
const EXPECTED_AVERAGE_SHARE_OF_FINALE_TRIGGER_AT_GAME_END = 0.75;

/**
 * Estimates the game progress between 0 (game start) and 1 (game end).
 * Uses the victory points of all players combined, because they (almost) never decrease:
 * a lost location or alliance victory point is gained by another player.
 */
export function getEstimatedGameProgress(
  gameState: Pick<GameState, 'isFinale' | 'gameSettings' | 'playersCount' | 'playerScore' | 'enemyScore'>,
) {
  if (gameState.isFinale) {
    return 1;
  }
  if (!gameState.gameSettings.finaleTrigger) {
    return 0;
  }

  const enemyVictoryPoints = gameState.enemyScore.reduce((sum, score) => sum + score.victoryPoints, 0);
  const totalVictoryPoints = gameState.playerScore.victoryPoints + enemyVictoryPoints;
  const expectedTotalVictoryPointsAtGameEnd =
    gameState.playersCount * gameState.gameSettings.finaleTrigger * EXPECTED_AVERAGE_SHARE_OF_FINALE_TRIGGER_AT_GAME_END;

  return Math.min(1, totalVictoryPoints / expectedTotalVictoryPointsAtGameEnd);
}

/**
 * Linearly interpolates between the curve points. The points have to be sorted by progress.
 */
export function getValueOnGameProgressCurve(progress: number, curve: GameProgressCurvePoint[]) {
  const nextPointIndex = curve.findIndex((point) => point.progress >= progress);
  if (nextPointIndex === -1) {
    return curve[curve.length - 1].value;
  }
  if (nextPointIndex === 0) {
    return curve[0].value;
  }

  const previousPoint = curve[nextPointIndex - 1];
  const nextPoint = curve[nextPointIndex];
  const progressBetweenPoints = (progress - previousPoint.progress) / (nextPoint.progress - previousPoint.progress);

  return previousPoint.value + progressBetweenPoints * (nextPoint.value - previousPoint.value);
}
