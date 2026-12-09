/**
 * Incremental NDJSON reader. A network chunk may hold half a record, or several records:
 * keep the unfinished tail until its newline arrives.
 */
export function createNdjsonParser() {
  let buffer = "";

  function parseLines(lines: string[]): unknown[] {
    return lines.filter((line) => line.trim().length > 0).map((line) => JSON.parse(line) as unknown);
  }

  return {
    /** Feed one decoded chunk; returns every record completed by it. */
    push(chunk: string): unknown[] {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      return parseLines(lines);
    },
    /** Call once the stream ends: returns a final record that had no trailing newline. */
    flush(): unknown[] {
      const rest = buffer;
      buffer = "";
      return parseLines([rest]);
    },
  };
}
