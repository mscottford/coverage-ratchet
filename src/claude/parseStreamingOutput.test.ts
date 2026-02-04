import { describe, expect, it } from 'vitest';
import {
  parseStreamingEvent,
  processContentBlocks,
  processStreamingLine,
} from './parseStreamingOutput';

describe.concurrent('parseStreamingEvent', () => {
  it('should parse assistant event', () => {
    const line = JSON.stringify({
      type: 'assistant',
      message: { content: [] },
    });
    expect(parseStreamingEvent(line)).toEqual({
      type: 'assistant',
      message: { content: [] },
    });
  });

  it('should parse result event', () => {
    const line = JSON.stringify({
      type: 'result',
      result: 'Final output',
    });
    expect(parseStreamingEvent(line)).toEqual({
      type: 'result',
      result: 'Final output',
    });
  });

  it('should return unknown for other event types', () => {
    const line = JSON.stringify({ type: 'system', data: 'something' });
    expect(parseStreamingEvent(line)).toEqual({ type: 'unknown' });
  });

  it('should return undefined for invalid JSON', () => {
    expect(parseStreamingEvent('not valid json')).toBeUndefined();
  });

  it('should return undefined for empty string', () => {
    expect(parseStreamingEvent('')).toBeUndefined();
  });
});

describe.concurrent('processContentBlocks', () => {
  it('should return empty array for undefined blocks', () => {
    expect(processContentBlocks(undefined)).toEqual([]);
  });

  it('should return empty array for empty blocks', () => {
    expect(processContentBlocks([])).toEqual([]);
  });

  it('should extract text from text blocks', () => {
    const blocks = [{ type: 'text', text: 'Hello world' }];
    expect(processContentBlocks(blocks)).toEqual(['Hello world']);
  });

  it('should skip text blocks without text', () => {
    const blocks = [{ type: 'text' }];
    expect(processContentBlocks(blocks)).toEqual([]);
  });

  it('should format tool_use blocks', () => {
    const blocks = [
      { type: 'tool_use', name: 'Read', input: { file_path: '/test.ts' } },
    ];
    expect(processContentBlocks(blocks)).toEqual(['Read: /test.ts']);
  });

  it('should skip tool_use blocks without name', () => {
    const blocks = [{ type: 'tool_use', input: { file_path: '/test.ts' } }];
    expect(processContentBlocks(blocks)).toEqual([]);
  });

  it('should process multiple blocks', () => {
    const blocks = [
      { type: 'text', text: 'Reading file' },
      { type: 'tool_use', name: 'Read', input: { file_path: '/test.ts' } },
      { type: 'text', text: 'Done' },
    ];
    expect(processContentBlocks(blocks)).toEqual([
      'Reading file',
      'Read: /test.ts',
      'Done',
    ]);
  });

  it('should skip unknown block types', () => {
    const blocks = [
      { type: 'text', text: 'Hello' },
      { type: 'thinking', text: 'Internal thought' },
      { type: 'text', text: 'World' },
    ];
    expect(processContentBlocks(blocks)).toEqual(['Hello', 'World']);
  });
});

describe.concurrent('processStreamingLine', () => {
  describe('assistant events', () => {
    it('should extract messages from assistant event with text', () => {
      const line = JSON.stringify({
        type: 'assistant',
        message: { content: [{ type: 'text', text: 'Hello' }] },
      });
      expect(processStreamingLine(line)).toEqual({
        messages: ['Hello'],
      });
    });

    it('should extract messages from assistant event with tool use', () => {
      const line = JSON.stringify({
        type: 'assistant',
        message: {
          content: [
            { type: 'tool_use', name: 'Bash', input: { command: 'npm test' } },
          ],
        },
      });
      expect(processStreamingLine(line)).toEqual({
        messages: ['Bash: npm test'],
      });
    });

    it('should handle assistant event without content', () => {
      const line = JSON.stringify({
        type: 'assistant',
        message: {},
      });
      expect(processStreamingLine(line)).toEqual({
        messages: [],
      });
    });

    it('should handle assistant event without message', () => {
      const line = JSON.stringify({
        type: 'assistant',
      });
      expect(processStreamingLine(line)).toEqual({
        messages: [],
      });
    });
  });

  describe('result events', () => {
    it('should capture final result', () => {
      const line = JSON.stringify({
        type: 'result',
        result: 'Final output from Claude',
      });
      expect(processStreamingLine(line)).toEqual({
        messages: [],
        finalResult: 'Final output from Claude',
      });
    });

    it('should handle null result', () => {
      const line = JSON.stringify({
        type: 'result',
        result: null,
      });
      expect(processStreamingLine(line)).toEqual({
        messages: [],
        finalResult: '',
      });
    });

    it('should handle missing result', () => {
      const line = JSON.stringify({
        type: 'result',
      });
      expect(processStreamingLine(line)).toEqual({
        messages: [],
        finalResult: '',
      });
    });
  });

  describe('invalid input', () => {
    it('should display raw line for invalid JSON', () => {
      expect(processStreamingLine('this is not json')).toEqual({
        messages: ['this is not json'],
      });
    });

    it('should not display empty lines', () => {
      expect(processStreamingLine('')).toEqual({
        messages: [],
      });
    });

    it('should not display whitespace-only lines', () => {
      expect(processStreamingLine('   ')).toEqual({
        messages: [],
      });
    });
  });

  describe('unknown events', () => {
    it('should ignore unknown event types', () => {
      const line = JSON.stringify({
        type: 'system',
        data: 'something',
      });
      expect(processStreamingLine(line)).toEqual({
        messages: [],
      });
    });
  });
});
