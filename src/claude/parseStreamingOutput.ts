import { formatToolDetail } from './formatToolDetail';

/**
 * Represents a parsed streaming event from Claude CLI.
 */
export type StreamingEvent =
  | { type: 'assistant'; message?: { content?: ContentBlock[] } }
  | { type: 'result'; result?: string }
  | { type: 'unknown' };

/**
 * Content block from an assistant message.
 */
interface ContentBlock {
  type: string;
  text?: string;
  name?: string;
  input?: Record<string, string | undefined>;
}

/**
 * Result of processing a streaming line.
 */
export interface ProcessLineResult {
  /** Messages to display to the user */
  messages: string[];
  /** The final result if this was a result event */
  finalResult?: string;
}

/**
 * Safely parses a JSON line into a streaming event.
 * Returns undefined if parsing fails.
 */
export const parseStreamingEvent = (
  line: string
): StreamingEvent | undefined => {
  try {
    const event = JSON.parse(line) as StreamingEvent;
    if (event.type === 'assistant' || event.type === 'result') {
      return event;
    }
    return { type: 'unknown' };
  } catch {
    return undefined;
  }
};

/**
 * Processes content blocks from an assistant message.
 * Extracts text content and formats tool usage for display.
 */
export const processContentBlocks = (
  blocks: ContentBlock[] | undefined
): string[] => {
  if (!blocks) {
    return [];
  }

  const messages: string[] = [];

  for (const block of blocks) {
    if (block.type === 'text' && block.text) {
      messages.push(block.text);
    } else if (block.type === 'tool_use' && block.name) {
      messages.push(formatToolDetail(block.name, block.input));
    }
  }

  return messages;
};

/**
 * Processes a single line of streaming output from Claude CLI.
 * Handles JSON events and falls back to raw line display.
 */
export const processStreamingLine = (line: string): ProcessLineResult => {
  const event = parseStreamingEvent(line);

  if (!event) {
    // Not valid JSON - display raw line if non-empty
    const trimmed = line.trim();
    return {
      messages: trimmed ? [line] : [],
    };
  }

  if (event.type === 'assistant') {
    return {
      messages: processContentBlocks(event.message?.content),
    };
  }

  if (event.type === 'result') {
    return {
      messages: [],
      finalResult: event.result ?? '',
    };
  }

  // Unknown event type - ignore
  return { messages: [] };
};
