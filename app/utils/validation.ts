import type { InferInput, InferOutput } from '@nuxt/ui'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Translate } from '~/utils/format'

// Schemas report failures with translation keys while UForm and UAuthForm display `issue.message` as is.
export const translateSchema = <S extends StandardSchemaV1>(schema: S, translate: Translate): StandardSchemaV1<InferInput<S>, InferOutput<S>> => ({
  '~standard': {
    version: 1,
    vendor: schema['~standard'].vendor,
    validate: async (value: unknown) => {
      const result = await schema['~standard'].validate(value)
      return result.issues ? { issues: result.issues.map(issue => ({ ...issue, message: translate(issue.message) })) } : { value: result.value as InferOutput<S> }
    }
  }
})
