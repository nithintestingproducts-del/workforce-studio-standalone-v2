import zendeskLogo from '@/assets/v23/onboarding/zendesk-logo.png';

type ZendeskAuthBrowserModalProps = {
  email: string;
  loginUrl: string;
  onSignIn: () => void;
};

export function ZendeskAuthBrowserModal({ email, loginUrl, onSignIn }: ZendeskAuthBrowserModalProps) {
  return (
    <div className="dw-zendesk-auth-modal" data-figma-node="292:27755">
      <div className="dw-zendesk-auth-modal__chrome" data-figma-node="292:27756">
        <div className="dw-zendesk-auth-modal__lights" aria-hidden>
          <span className="dw-zendesk-auth-modal__light dw-zendesk-auth-modal__light--close" />
          <span className="dw-zendesk-auth-modal__light dw-zendesk-auth-modal__light--minimize" />
          <span className="dw-zendesk-auth-modal__light dw-zendesk-auth-modal__light--zoom" />
        </div>
        <div className="dw-zendesk-auth-modal__url-bar">
          <span className="dw-zendesk-auth-modal__url-text">🔒 {loginUrl}</span>
        </div>
      </div>

      <div className="dw-zendesk-auth-modal__body" data-figma-node="292:27762">
        <img
          className="dw-zendesk-auth-modal__logo-mark"
          src={zendeskLogo}
          alt=""
          width={44}
          data-figma-node="292:27763"
        />

        <h2 id="zendesk-auth-modal-title" className="dw-zendesk-auth-modal__title">
          Sign in to Zendesk
        </h2>

        <form
          className="dw-zendesk-auth-modal__form"
          onSubmit={(event) => {
            event.preventDefault();
            onSignIn();
          }}
        >
          <label className="dw-zendesk-auth-modal__label" htmlFor="zendesk-auth-email">
            Email
          </label>
          <input
            id="zendesk-auth-email"
            className="dw-zendesk-auth-modal__input"
            type="email"
            readOnly
            value={email}
            autoComplete="username"
          />

          <label className="dw-zendesk-auth-modal__label" htmlFor="zendesk-auth-password">
            Password
          </label>
          <input
            id="zendesk-auth-password"
            className="dw-zendesk-auth-modal__input"
            type="password"
            defaultValue="demopassword"
            autoComplete="current-password"
            aria-label="Password (demo only)"
          />

          <button type="submit" className="dw-zendesk-auth-modal__submit">
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
