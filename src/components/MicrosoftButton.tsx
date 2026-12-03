import { useState } from 'react'

import { useAuth } from '../auth/context'
import { MicrosoftMark } from './icons'

type Props = { returnTo?: string; size?: 'md' | 'lg' }

export function MicrosoftButton({ returnTo, size = 'md' }: Props) {
  const { login } = useAuth()
  const [pending, setPending] = useState(false)

  async function handleClick() {
    setPending(true)
    await login(returnTo)
    // On success the browser has already left for Microsoft; we land here only on an error.
    setPending(false)
  }

  return (
    <button type="button" className={`btn btn-microsoft btn-${size}`} onClick={handleClick} disabled={pending}>
      <MicrosoftMark />
      {pending ? (
        'Переходимо до Microsoft…'
      ) : (
        <span>
          Увійти<span className="btn-extra"> через Microsoft</span>
        </span>
      )}
    </button>
  )
}
