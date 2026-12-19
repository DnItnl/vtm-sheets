// Preserve the existing JSON format, including older multiline entries.
export function listLines(value: string) {
  return value === '' ? [] : value.split(/\r\n?|\n/)
}
