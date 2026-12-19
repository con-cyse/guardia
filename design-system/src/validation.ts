/** Mirrors the SRS alias contract, including SQLite's Unicode code-point limit. */
export function validateAlias(value:string):string|null {
  const alias=value.trim();
  if(!alias) return 'Enter a nickname to continue.';
  if(/[\u0000-\u001f\u007f-\u009f]/u.test(alias)) return 'Remove control characters from the nickname.';
  if(Array.from(alias).length>40) return 'Use 40 characters or fewer.';
  return null;
}
