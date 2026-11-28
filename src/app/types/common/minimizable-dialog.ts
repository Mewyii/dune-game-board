/**
 * Dialogs opened through the immediate effects component close with this result to be minimized.
 * The player reward choices component then shows them as pending decisions to open them again.
 */
export const dialogMinimizedResult = 'dialog-minimized';

export type DialogMinimizedResult = typeof dialogMinimizedResult;
