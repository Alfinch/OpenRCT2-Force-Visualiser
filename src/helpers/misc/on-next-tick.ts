/**
 * Perform an action as soon as the current callback has finished, even if the game is paused.
 *
 * This deliberately uses a timeout rather than an "interval.tick" subscription, as some versions of
 * OpenRCT2 can crash if hooks are subscribed to or disposed of from within a hook callback.
 * @param action The action to perform.
 */
export function onNextTick(action: () => void): void {
  context.setTimeout(action, 0);
}
