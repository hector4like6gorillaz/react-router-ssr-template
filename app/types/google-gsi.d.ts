export {}

/**
 * Tipos mínimos de Google Identity Services (script oficial
 * https://accounts.google.com/gsi/client). Se declaran aquí para no
 * agregar una dependencia solo de tipos.
 * Referencia: https://developers.google.com/identity/gsi/web/reference/js-reference
 */
declare global {
  interface GoogleCredentialResponse {
    /** ID token (JWT) firmado por Google. */
    credential: string
    select_by?: string
  }

  interface GoogleIdConfiguration {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    ux_mode?: 'popup' | 'redirect'
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
    nonce?: string
    context?: 'signin' | 'signup' | 'use'
    itp_support?: boolean
    use_fedcm_for_button?: boolean
  }

  interface GoogleButtonConfiguration {
    type?: 'standard' | 'icon'
    theme?: 'outline' | 'filled_blue' | 'filled_black'
    size?: 'large' | 'medium' | 'small'
    text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
    shape?: 'rectangular' | 'pill' | 'circle' | 'square'
    logo_alignment?: 'left' | 'center'
    width?: number
    locale?: string
  }

  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: GoogleIdConfiguration) => void
          renderButton: (
            parent: HTMLElement,
            options: GoogleButtonConfiguration,
          ) => void
          disableAutoSelect: () => void
          cancel: () => void
        }
      }
    }
  }
}
