import { describe, expect, it } from 'vitest';
import {
  classNameOf,
  parseClassList,
  parseForm,
  parseItemAmounts,
  parseNumber,
} from '../../../src/gamedata/ue-strings.js';

describe('classNameOf', () => {
  it('takes the class name from an object path', () => {
    expect(classNameOf('/Game/FactoryGame/Resource/Parts/IronPlate/Desc_IronPlate.Desc_IronPlate_C')).toBe(
      'Desc_IronPlate_C',
    );
  });

  it('takes the class name from a quoted blueprint-class reference', () => {
    expect(
      classNameOf(
        `"/Script/Engine.BlueprintGeneratedClass'/Game/FactoryGame/Resource/Parts/IronIngot/Desc_IronIngot.Desc_IronIngot_C'"`,
      ),
    ).toBe('Desc_IronIngot_C');
  });

  it('takes the class name from a script path', () => {
    expect(classNameOf('/Script/FactoryGame.FGBuildableAutomatedWorkBench')).toBe(
      'FGBuildableAutomatedWorkBench',
    );
  });
});

describe('parseItemAmounts', () => {
  it('reads a list of item amounts', () => {
    const text =
      `((ItemClass="/Script/Engine.BlueprintGeneratedClass'/Game/FactoryGame/Resource/Parts/IronIngot/Desc_IronIngot.Desc_IronIngot_C'",Amount=3),` +
      `(ItemClass="/Script/Engine.BlueprintGeneratedClass'/Game/FactoryGame/Resource/Parts/IronPlate/Desc_IronPlate.Desc_IronPlate_C'",Amount=50))`;
    expect(parseItemAmounts(text)).toEqual([
      { item: 'Desc_IronIngot_C', amount: 3 },
      { item: 'Desc_IronPlate_C', amount: 50 },
    ]);
  });

  it('reads an entry without an amount as the default amount, 0', () => {
    expect(
      parseItemAmounts(
        `((ItemClass="/Script/Engine.BlueprintGeneratedClass'/Game/X/Desc_ResourceSinkCoupon.Desc_ResourceSinkCoupon_C'"))`,
      ),
    ).toEqual([{ item: 'Desc_ResourceSinkCoupon_C', amount: 0 }]);
  });

  it('reads an empty value as no amounts', () => {
    expect(parseItemAmounts('')).toEqual([]);
  });

  it('rejects text it cannot read', () => {
    expect(() => parseItemAmounts('((Nonsense))')).toThrow(/item amounts/);
  });
});

describe('parseClassList', () => {
  it('reads a list of class paths', () => {
    expect(
      parseClassList(
        `("/Game/FactoryGame/Buildable/Factory/ConstructorMk1/Build_ConstructorMk1.Build_ConstructorMk1_C","/Script/FactoryGame.FGBuildableAutomatedWorkBench")`,
      ),
    ).toEqual(['Build_ConstructorMk1_C', 'FGBuildableAutomatedWorkBench']);
  });

  it('reads an empty value as an empty list', () => {
    expect(parseClassList('')).toEqual([]);
  });
});

describe('parseForm', () => {
  it.each([
    ['RF_SOLID', 'solid'],
    ['RF_LIQUID', 'liquid'],
    ['RF_GAS', 'gas'],
    ['RF_INVALID', 'invalid'],
  ] as const)('reads %s', (text, form) => {
    expect(parseForm(text)).toBe(form);
  });

  it('rejects an unknown form', () => {
    expect(() => parseForm('RF_PLASMA')).toThrow(/RF_PLASMA/);
  });
});

describe('parseNumber', () => {
  it('reads decimal text', () => {
    expect(parseNumber('6.000000', 'x')).toBe(6);
  });

  it('rejects text that is not a number, naming the field', () => {
    expect(() => parseNumber('abc', 'mManufactoringDuration')).toThrow(/mManufactoringDuration/);
  });
});
