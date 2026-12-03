// vue-i18n choice index for plural messages written as `one | few | many | other`.
export const czechPluralRule = (choice: number, choicesLength: number): number => {
  const index = choice === 1 ? 0 : choice >= 2 && choice <= 4 ? 1 : Number.isInteger(choice) ? 3 : 2
  return Math.min(index, choicesLength - 1)
}
