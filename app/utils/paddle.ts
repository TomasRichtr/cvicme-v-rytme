// The part of Paddle.js (`https://cdn.paddle.com/paddle/v2/paddle.js`) that opens a checkout.
interface Paddle {
  Environment: { set(environment: 'production' | 'sandbox'): void }
  Initialize(options: { token: string }): void
  Checkout: { open(options: { transactionId: string, customer?: { email: string }, settings: { successUrl: string } }): void }
}

export type PaddleCheckout = { transactionId: string, clientToken: string, sandbox: boolean }

const globalPaddle = (): Paddle | undefined => (window as Window & { Paddle?: Paddle }).Paddle

let paddle: Paddle | undefined

// Paddle.js is fetched from Paddle's CDN the first time a checkout opens, so that only a buyer loads it.
const loadPaddle = async (token: string, sandbox: boolean): Promise<Paddle> => {
  if (!paddle) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Paddle.js could not be loaded'))
      document.head.appendChild(script)
    })
    const loaded = globalPaddle()
    if (!loaded) throw new Error('Paddle.js could not be loaded')
    // The environment has to be chosen before the one initialisation a page allows.
    if (sandbox) loaded.Environment.set('sandbox')
    loaded.Initialize({ token })
    paddle = loaded
  }
  return paddle
}

export const openPaddleCheckout = async (checkout: PaddleCheckout, buyer: { email: string | undefined, successUrl: string }): Promise<void> => {
  const loaded = await loadPaddle(checkout.clientToken, checkout.sandbox)
  loaded.Checkout.open({ transactionId: checkout.transactionId, ...(buyer.email ? { customer: { email: buyer.email } } : {}), settings: { successUrl: buyer.successUrl } })
}
