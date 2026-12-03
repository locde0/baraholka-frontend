import type { PublicClientApplication } from '@azure/msal-browser'

import { api } from '../api/client'

const RETURN_TO_KEY = 'baraholka.returnTo'

type MicrosoftConfig = { client_id: string; tenant_id: string }

let msalPromise: Promise<PublicClientApplication> | null = null

/** One MSAL instance per tab. The ids come from the backend, so they are not baked into the build. */
function getMsal(): Promise<PublicClientApplication> {
  msalPromise ??= (async () => {
    // MSAL is most of the bundle, and it is needed only at sign-in, so it is loaded on demand.
    const [{ PublicClientApplication }, config] = await Promise.all([
      import('@azure/msal-browser'),
      api<MicrosoftConfig>('/auth/microsoft/config/', { auth: false }),
    ])
    const msal = new PublicClientApplication({
      auth: {
        clientId: config.client_id,
        // Tenant authority: only NaUKMA accounts are let in, not any Microsoft account.
        authority: `https://login.microsoftonline.com/${config.tenant_id}`,
        redirectUri: window.location.origin,
        postLogoutRedirectUri: window.location.origin,
      },
      cache: { cacheLocation: 'sessionStorage' },
    })
    await msal.initialize()
    return msal
  })().catch((error) => {
    msalPromise = null
    throw error
  })
  return msalPromise
}

export async function startMicrosoftLogin(returnTo: string) {
  sessionStorage.setItem(RETURN_TO_KEY, returnTo)
  const msal = await getMsal()
  await msal.loginRedirect({ scopes: ['openid', 'profile', 'email'], prompt: 'select_account' })
}

function isMicrosoftRedirect() {
  const params = new URLSearchParams(window.location.hash.slice(1))
  return params.has('code') || params.has('error')
}

/**
 * After the redirect back from Microsoft, the URL carries the response. MSAL exchanges it for an
 * id_token, which we hand to the backend. Returns null if this page load is not a Microsoft return.
 */
export async function completeMicrosoftLogin(): Promise<{ idToken: string; returnTo: string } | null> {
  if (!isMicrosoftRedirect()) return null

  const msal = await getMsal()
  const result = await msal.handleRedirectPromise({ navigateToLoginRequestUrl: false })
  if (!result?.idToken) return null

  // We need the Microsoft session only once: from here on the session runs on our own JWT.
  await msal.clearCache()

  const returnTo = sessionStorage.getItem(RETURN_TO_KEY) ?? '/'
  sessionStorage.removeItem(RETURN_TO_KEY)
  return { idToken: result.idToken, returnTo }
}

export function describeMicrosoftError(error: unknown): string {
  // MSAL errors (AuthError) carry errorCode and errorMessage with an AADSTS code from Microsoft.
  const { errorCode = '', errorMessage = '' } = (error ?? {}) as { errorCode?: string; errorMessage?: string }

  if (errorMessage.includes('AADSTS65001') || errorMessage.includes('AADSTS90094')) {
    return 'Університет поки не дозволив цьому застосунку вхід. Спробуй пізніше.'
  }
  if (errorCode === 'user_cancelled' || errorCode === 'access_denied') {
    return 'Вхід скасовано.'
  }
  return 'Не вдалося увійти через Microsoft. Спробуй ще раз.'
}
