// Every control takes the `lg` size; the 44 px height comes from the slot classes below.
const LARGE = { defaultVariants: { size: 'lg' } } as const

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'teal',
      secondary: 'teal',
      neutral: 'zinc'
    },
    button: {
      // Nuxt UI centres only `block` buttons, so a square (`min-w-11`) or stretched (`flex-1`) one would hug its start.
      slots: { base: 'justify-center min-h-11' },
      ...LARGE,
      compoundVariants: [
        // Icon-only buttons render square; 44 px is the smallest target that works mid-workout.
        { square: true, class: 'min-h-11 min-w-11' }
      ]
    },
    input: { slots: { base: 'min-h-11' }, ...LARGE },
    inputNumber: { slots: { base: 'min-h-11' }, ...LARGE },
    // A tag's remove button keeps a 44 px target without making the chip taller than its text. Its padding mirrors its
    // negative margins, so the hover colour (`bg-clip-content`) fills only the part inside the chip.
    inputTags: { slots: { base: 'min-h-11', itemDelete: 'h-11 w-11 justify-center -my-3 -mx-2 px-2 py-3 bg-clip-content' }, ...LARGE },
    selectMenu: { slots: { base: 'min-h-11', content: 'shadow-none', item: 'min-h-11' }, ...LARGE },
    // Overlays are separated by their 1 px ring, never by a shadow.
    dropdownMenu: { slots: { content: 'shadow-none', item: 'min-h-11' }, ...LARGE },
    modal: {
      variants: {
        fullscreen: { false: { content: 'shadow-none' } }
      }
    },
    slideover: {
      slots: { content: 'sm:shadow-none' }
    },
    toast: {
      slots: { root: 'shadow-none' }
    },
    tooltip: {
      slots: { content: 'shadow-none' }
    }
  }
})
