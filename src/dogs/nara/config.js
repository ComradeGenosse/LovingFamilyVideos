// Nara's numbers. What is not written here is the same as Prana's.
export * from '../../config.js';
import { COAT as PRANA } from '../../config.js';
export const NAME = 'Nara', COLLAR_ON = false;
export const COAT = { ...PRANA };
export const BODY = { longer: 0.19 };           // back between ribs and hips: as long as Prana's. Measured in walk_behind, sit_plants and sit_mexican_rug, give or take 0.03 (notes/body.md)
export const FUR = { density: 420000, width: 0.00033 };
