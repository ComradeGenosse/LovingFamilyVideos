// Koba's numbers. What is not written here is the same as Prana's.
export * from '../../config.js';
import { COAT as PRANA } from '../../config.js';
export const NAME = 'Koba', COLLAR_ON = false; // no photograph shows him with a collar
export const COAT = { ...PRANA };
export const BODY = { longer: 0.135 };          // shorter in the back than Prana (0.19), measured in the kitchen where both stand on the same floor
export const FUR = { density: 420000, width: 0.00033 };
