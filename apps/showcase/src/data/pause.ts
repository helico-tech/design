/** Long enough to see that something is asked of a server, and too short to wait for in a test. */
export function pause(milliseconds = 350): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
