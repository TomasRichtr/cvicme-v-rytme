export default defineAppConfig({
  ui: {
    colors: {
      primary: 'teal',
      secondary: 'teal',
      neutral: 'zinc'
    },
    button: {
      defaultVariants: {
        size: 'lg'
      },
      compoundVariants: [
        // Icon-only buttons render square; 44 px is the smallest target that works mid-workout.
        { square: true, class: 'min-h-11 min-w-11' }
      ]
    },
    input: {
      defaultVariants: {
        size: 'lg'
      }
    },
    inputNumber: {
      defaultVariants: {
        size: 'lg'
      }
    },
    selectMenu: {
      defaultVariants: {
        size: 'lg'
      }
    }
  }
})
