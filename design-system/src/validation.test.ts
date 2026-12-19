import {expect,it} from 'vitest';
import {validateAlias} from './validation';
it('rejects blank and control characters',()=>{
  expect(validateAlias('   ')).not.toBeNull();
  expect(validateAlias('Al\u0000ex')).not.toBeNull();
});
it('counts Unicode code points and trims before validating',()=>{
  expect(validateAlias(' '+ '😀'.repeat(40)+' ')).toBeNull();
  expect(validateAlias('😀'.repeat(41))).not.toBeNull();
});
