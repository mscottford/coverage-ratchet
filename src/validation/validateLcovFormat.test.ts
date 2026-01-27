import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateLcovFormat } from './validateLcovFormat.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateLcovFormat', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return error when file does not exist', () => {
    expect(validateLcovFormat('/non-existent-file.info')).toBeError(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return error when file is empty', () => {
    vol.writeFileSync('/empty.info', '');

    expect(validateLcovFormat('/empty.info')).toBeError(
      'The file is empty. Please provide a valid LCOV file.'
    );
  });

  it('should return error when file does not contain LCOV markers', () => {
    vol.writeFileSync(
      '/not-lcov.txt',
      'This is not an LCOV file\nJust some text'
    );

    expect(validateLcovFormat('/not-lcov.txt')).toBeError(
      'The file does not appear to be in LCOV format. LCOV files should contain SF: (source file) markers.'
    );
  });

  it('should return valid for a basic LCOV file', () => {
    const lcovContent = `SF:src/index.ts
DA:1,1
DA:2,1
DA:3,0
LF:3
LH:2
end_of_record
`;
    vol.writeFileSync('/coverage.info', lcovContent);

    expect(validateLcovFormat('/coverage.info')).toBeValid();
  });

  it('should return valid for LCOV file with multiple source files', () => {
    const lcovContent = `SF:src/index.ts
DA:1,1
DA:2,1
LF:2
LH:2
end_of_record
SF:src/utils.ts
DA:1,1
DA:2,0
LF:2
LH:1
end_of_record
`;
    vol.writeFileSync('/coverage.info', lcovContent);

    expect(validateLcovFormat('/coverage.info')).toBeValid();
  });

  it('should return valid for LCOV file with branch coverage', () => {
    const lcovContent = `SF:src/index.ts
DA:1,1
DA:2,1
BRDA:2,0,0,1
BRDA:2,0,1,0
BRF:2
BRH:1
LF:2
LH:2
end_of_record
`;
    vol.writeFileSync('/coverage.info', lcovContent);

    expect(validateLcovFormat('/coverage.info')).toBeValid();
  });

  it('should return valid for LCOV file with function coverage', () => {
    const lcovContent = `SF:src/index.ts
FN:1,myFunction
FNDA:5,myFunction
FNF:1
FNH:1
DA:1,5
LF:1
LH:1
end_of_record
`;
    vol.writeFileSync('/coverage.info', lcovContent);

    expect(validateLcovFormat('/coverage.info')).toBeValid();
  });

  it('should return error for JSON coverage format', () => {
    const jsonContent = '{"total":{"lines":{"total":100,"covered":80}}}';
    vol.writeFileSync('/coverage.json', jsonContent);

    expect(validateLcovFormat('/coverage.json')).toBeError(
      'The file does not appear to be in LCOV format. LCOV files should contain SF: (source file) markers.'
    );
  });

  it('should return error for XML coverage format', () => {
    const xmlContent =
      '<?xml version="1.0"?><coverage><package name="src"></package></coverage>';
    vol.writeFileSync('/coverage.xml', xmlContent);

    expect(validateLcovFormat('/coverage.xml')).toBeError(
      'The file does not appear to be in LCOV format. LCOV files should contain SF: (source file) markers.'
    );
  });

  it('should handle LCOV file with TN (test name) marker', () => {
    const lcovContent = `TN:My Test Suite
SF:src/index.ts
DA:1,1
LF:1
LH:1
end_of_record
`;
    vol.writeFileSync('/coverage.info', lcovContent);

    expect(validateLcovFormat('/coverage.info')).toBeValid();
  });

  it('should be case-sensitive for LCOV markers', () => {
    const lcovContent = `sf:src/index.ts
da:1,1
lf:1
lh:1
end_of_record
`;
    vol.writeFileSync('/lowercase.info', lcovContent);

    expect(validateLcovFormat('/lowercase.info')).toBeError(
      'The file does not appear to be in LCOV format. LCOV files should contain SF: (source file) markers.'
    );
  });
});
