import { useState, useEffect, useCallback, useRef } from "react";
import apiFetch from "@wordpress/api-fetch";
import { __, sprintf } from "@wordpress/i18n";

import {
  checkIcon,
  refreshIcon,
} from "../../../../bpl-tools/Admin/utils/icons";

const NS = "/vidgalblk/v1/ai";

// Round status icons, drawn to fill their box so they line up with the text.
const okCircle = (
  <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="11" fill="currentColor" />
    <path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const warnCircle = (
  <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="11" fill="currentColor" />
    <path d="M12 6.5v6.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="12" cy="17" r="1.4" fill="#fff" />
  </svg>
);

// Where each provider's key is made.
const KEY_URLS = {
  google: "https://aistudio.google.com/apikey",
  openai: "https://platform.openai.com/api-keys",
  anthropic: "https://console.anthropic.com/settings/keys",
};

const copy = (text, done) => {
  try {
    navigator.clipboard.writeText(text).then(done, () => {});
  } catch (e) {
    // Clipboard blocked: the text stays selectable on the page.
  }
};

// Install and turn on a provider plugin without leaving this page, with
// WordPress's own plugins REST route. Needs the "install plugins" permission.
const installProvider = (slug) =>
  apiFetch({ path: "/wp/v2/plugins", method: "POST", data: { slug, status: "active" } });

const activateProvider = async (slug) => {
  const list = await apiFetch({ path: "/wp/v2/plugins?per_page=100" });
  const found = (Array.isArray(list) ? list : []).find(
    (row) => "string" === typeof row.plugin && row.plugin.split("/")[0] === slug,
  );
  if (!found) {
    throw new Error(__("The plugin was not found on this site.", "video-gallery-block"));
  }
  return apiFetch({ path: "/wp/v2/plugins/" + found.plugin, method: "POST", data: { status: "active" } });
};

// WordPress keeps each provider's key in its own setting. It checks the key
// when it is saved and empties the setting again when the provider says no.
const saveProviderKey = async (id, key) => {
  const name = "connectors_ai_" + String(id).replace(/-/g, "_") + "_api_key";
  const res = await apiFetch({ path: "/wp/v2/settings", method: "POST", data: { [name]: key } });
  if (!res || !res[name]) {
    throw new Error(__("That key was not accepted. Check it and try again.", "video-gallery-block"));
  }
};

// One provider. Each row has one next step and does it right here: install,
// turn on, then paste the key. If WordPress will not allow it (for example
// plugin changes are switched off on the site), the row says so and links to
// the WordPress screen that can do it.
const ProviderRow = ({ p, adminUrl, connectorsUrl, current, onUse, busy, inline, onChanged }) => {
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [key, setKey] = useState("");

  const run = async (kind, task) => {
    setWorking(kind);
    setError("");
    try {
      await task();
      setKey("");
      if (onChanged) {
        await onChanged();
      }
    } catch (e) {
      setError(e?.message || __("That did not work. Please try again.", "video-gallery-block"));
    }
    setWorking("");
  };

  const label = (text) =>
    sprintf(
      /* translators: 1: action such as Install, 2: AI provider name */
      __("%1$s %2$s", "video-gallery-block"),
      text,
      p.name,
    );

  let action = null;
  let form = null;
  let fallback = null;

  if (p.connected) {
    action = (
      <>
        <span className="vgbAiProvider__pill">{__("Connected", "video-gallery-block")}</span>
        {current === p.id && <span className="vgbAiProvider__pill is-use">{__("In use", "video-gallery-block")}</span>}
        {onUse && current !== p.id && (
          <button type="button" className="button" disabled={busy} onClick={() => onUse(p.id)}>
            {__("Use this", "video-gallery-block")}
          </button>
        )}
      </>
    );
  } else if (inline && p.active && !p.suggested) {
    // Turned on: only the key is missing.
    form = (
      <form
        className="vgbAiProvider__form"
        onSubmit={(e) => {
          e.preventDefault();
          if (key.trim()) {
            run("key", () => saveProviderKey(p.id, key.trim()));
          }
        }}>
        <label htmlFor={"vgbKey-" + p.id}>
          {sprintf(
            /* translators: %s: AI provider name */
            __("Paste your %s API key", "video-gallery-block"),
            p.name,
          )}
        </label>
        <div className="vgbAiProvider__formRow">
          <input
            id={"vgbKey-" + p.id}
            type="password"
            autoComplete="off"
            spellCheck="false"
            value={key}
            disabled={!!working}
            onChange={(e) => setKey(e.target.value)}
          />
          <button type="submit" className="button button-primary" disabled={!!working || !key.trim()}>
            {"key" === working ? __("Checking the key", "video-gallery-block") : __("Save key", "video-gallery-block")}
          </button>
        </div>
        {KEY_URLS[p.id] && (
          <a href={KEY_URLS[p.id]} target="_blank" rel="noopener noreferrer">
            {sprintf(
              /* translators: %s: AI provider name */
              __("Get a %s key (opens in a new tab)", "video-gallery-block"),
              p.name,
            )}
          </a>
        )}
      </form>
    );
    fallback = connectorsUrl;
  } else if (p.active && !p.suggested) {
    action = (
      <a className="button button-primary" href={connectorsUrl} aria-label={label(__("Add key for", "video-gallery-block"))}>
        {__("Add key", "video-gallery-block")}
      </a>
    );
  } else if (inline && p.installed && p.slug) {
    action = (
      <button
        type="button"
        className="button button-primary"
        disabled={!!working}
        aria-label={label(__("Activate", "video-gallery-block"))}
        onClick={() => run("activate", () => activateProvider(p.slug))}>
        {"activate" === working ? __("Turning on", "video-gallery-block") : __("Activate", "video-gallery-block")}
      </button>
    );
    fallback = (adminUrl || "") + "plugins.php";
  } else if (inline && p.slug) {
    action = (
      <button
        type="button"
        className="button button-primary"
        disabled={!!working}
        aria-label={label(__("Install", "video-gallery-block"))}
        onClick={() => run("install", () => installProvider(p.slug))}>
        {"install" === working ? __("Installing", "video-gallery-block") : __("Install", "video-gallery-block")}
      </button>
    );
    fallback = (adminUrl || "") + "plugin-install.php?tab=plugin-information&plugin=" + p.slug;
  }

  return (
    <li className={"vgbAiProvider" + (p.connected ? " is-connected" : "")}>
      <span className="vgbAiProvider__logo" aria-hidden="true">
        {p.logo ? <img src={p.logo} alt="" /> : <span>{(p.name || "?").charAt(0)}</span>}
      </span>
      <span className="vgbAiProvider__text">
        <strong>{p.name}</strong>
        {p.description && <span>{p.description}</span>}
      </span>
      <span className="vgbAiProvider__action">{action}</span>
      {form}
      {error && (
        <p className="vgbAiProvider__error" role="alert">
          {error}
          {fallback && (
            <>
              {" "}
              <a href={fallback}>{__("Do it on the WordPress screen instead", "video-gallery-block")}</a>
            </>
          )}
        </p>
      )}
    </li>
  );
};

// The providers WordPress lists, connected ones first.
// With onUse, a connected provider that is not in use gets a "Use this" button.
// With inline, each provider is set up on this page (install, turn on, key).
const ProviderList = ({ list, adminUrl, connectorsUrl, current = "", onUse, busy, inline = false, onChanged }) => {
  const items =
    Array.isArray(list) && list.length
      ? list
      : [["Google", "google"], ["OpenAI", "openai"], ["Anthropic", "anthropic"]].map(([name, key]) => ({
          id: key,
          name,
          slug: "ai-provider-for-" + key,
          installed: false,
          active: false,
          connected: false,
        }));
  const sorted = [...items.filter((p) => p.connected), ...items.filter((p) => !p.connected)];
  return (
    <ul className="vgbAiProviders">
      {sorted.map((p) => (
        <ProviderRow
          key={p.id}
          p={p}
          adminUrl={adminUrl}
          connectorsUrl={connectorsUrl}
          current={current}
          onUse={onUse}
          busy={busy}
          inline={inline}
          onChanged={onChanged}
        />
      ))}
    </ul>
  );
};

// A small green tick line.
const Chip = ({ label }) => (
  <li className="vgbWiz__chip">
    {checkIcon}
    {label}
  </li>
);

const AiSetup = ({ restUrl, adminUrl }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [saved, setSaved] = useState(false);
  const lastLoad = useRef(0);

  // silent: refresh quietly, without blanking the page the person is looking at.
  const load = useCallback(async (silent = false) => {
    lastLoad.current = Date.now();
    if (!silent) {
      setLoading(true);
    }
    setFailed(false);
    try {
      setStatus(await apiFetch({ path: NS + "/status?refresh=1" }));
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const state = status?.state;
  const ready = "ready" === state;

  // The person goes to install a provider or add a key in another tab. When they
  // come back, check again by itself, so the next step just appears.
  useEffect(() => {
    if (ready) {
      return undefined;
    }
    const back = () => {
      if (document.visibilityState === "hidden" || Date.now() - lastLoad.current < 3000) {
        return;
      }
      load(true);
    };
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", back);
    };
  }, [ready, load]);

  const chooseProvider = async (provider) => {
    setChoosing(true);
    setSaved(false);
    try {
      const next = await apiFetch({
        path: NS + "/provider",
        method: "POST",
        data: { provider },
      });
      // The answer leaves out the provider list; keep the one in hand.
      setStatus((prev) => ({ ...next, available: next?.available ?? prev?.available }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setResult({
        ok: false,
        text: e?.message || __("Could not change the provider.", "video-gallery-block"),
      });
    }
    setChoosing(false);
  };

  const test = async () => {
    setTesting(true);
    setResult(null);
    try {
      const res = await apiFetch({ path: NS + "/test", method: "POST" });
      setResult({
        ok: true,
        text: res?.message || __("The AI answered. Everything works.", "video-gallery-block"),
      });
      load(true);
    } catch (e) {
      setResult({
        ok: false,
        text: e?.message || __("The test failed. Please try again.", "video-gallery-block"),
      });
    }
    setTesting(false);
  };

  const connected = ["ready", "unreachable", "needs_approval"].includes(state);
  const endpoint = (restUrl || "").replace(/\/?$/, "/") + "mcp/mcp-adapter-default-server";

  const providerRows =
    Array.isArray(status?.available) && status.available.length
      ? status.available
      : (status?.providers || []).map((p) => ({ ...p, connected: true }));
  const connectedRows = providerRows.filter((p) => p.connected);
  const chosenName = providerRows.find((p) => p.id === status?.provider)?.name || status?.provider;
  const usingName = chosenName || connectedRows[0]?.name || "";

  // Where the MCP Adapter stands (administrators only): ready, installed but off, or missing.
  const mcp = status?.mcp;

  // The MCP Adapter's own proxy config: it turns the app's local connection into calls to this site.
  const config = JSON.stringify(
    {
      mcpServers: {
        wordpress: {
          command: "npx",
          args: ["-y", "@automattic/mcp-wordpress-remote@latest"],
          env: {
            WP_API_URL: endpoint,
            WP_API_USERNAME: "your-username",
            WP_API_PASSWORD: "your-application-password",
          },
        },
      },
    },
    null,
    2,
  );

  const resultLine = result && (
    <p
      className={"vgbWiz__result " + (result.ok ? "is-ok" : "is-bad")}
      role={result.ok ? "status" : "alert"}>
      {result.text}
    </p>
  );

  const checkButton = (primary) => (
    <button
      type="button"
      className={"button" + (primary ? " button-primary" : "")}
      onClick={test}
      disabled={testing || !connected}>
      {testing
        ? __("Checking, please wait", "video-gallery-block")
        : "ready" === state
          ? __("Test connection", "video-gallery-block")
          : __("Check connection", "video-gallery-block")}
    </button>
  );

  // The few steps this site needs, in order. Only the first unfinished one is open.
  const steps = [
    {
      key: "connect",
      title: __("Connect an AI provider", "video-gallery-block"),
      done: connected,
      doneText: usingName
        ? sprintf(
            /* translators: %s: AI provider name */
            __("%s is connected.", "video-gallery-block"),
            usingName,
          )
        : __("A provider is connected.", "video-gallery-block"),
      body: (
        <>
          <p>
            {__(
              "Pick one provider below. Google has a free plan with limits. OpenAI and Anthropic need a paid account. You only need one.",
              "video-gallery-block",
            )}
          </p>
          <ProviderList
            list={status?.available}
            adminUrl={adminUrl}
            connectorsUrl={status?.connectors_url}
            inline
            onChanged={() => load(true)}
          />
          <p className="vgbWiz__hint">
            {__(
              "Everything happens on this page. Press a button, then paste your key. You do not need to leave.",
              "video-gallery-block",
            )}
          </p>
        </>
      ),
    },
    ...(status?.approval_url
      ? [
          {
            key: "approve",
            title: __("Allow Video Gallery Block to use it", "video-gallery-block"),
            done: connected && "needs_approval" !== state,
            doneText: __("Allowed.", "video-gallery-block"),
            body: (
              <>
                <p>
                  {__(
                    "WordPress asks you to approve each plugin that uses your AI provider. It takes one click.",
                    "video-gallery-block",
                  )}
                </p>
                <div className="vgbWiz__actions">
                  <a
                    className="button button-primary"
                    href={status.approval_url}
                    target="_blank"
                    rel="noopener noreferrer">
                    {__("Open Connector Approvals", "video-gallery-block")}
                  </a>
                </div>
              </>
            ),
          },
        ]
      : []),
    {
      key: "verify",
      title: __("Check that it works", "video-gallery-block"),
      done: ready,
      doneText: __("It works.", "video-gallery-block"),
      body: (
        <>
          <p>
            {"unreachable" === state
              ? __(
                  "We could not reach your AI provider. The key may be wrong or expired. Open Connectors to fix it, then check again.",
                  "video-gallery-block",
                )
              : __(
                  "This sends one tiny request, so you know it works before you edit a gallery.",
                  "video-gallery-block",
                )}
          </p>
          <div className="vgbWiz__actions">
            {checkButton(true)}
            {"unreachable" === state && status?.connectors_url && (
              <a className="button" href={status.connectors_url} target="_blank" rel="noopener noreferrer">
                {__("Open Connectors", "video-gallery-block")}
              </a>
            )}
          </div>
          {resultLine}
        </>
      ),
    },
  ];
  const current = Math.max(
    0,
    steps.findIndex((s) => !s.done),
  );

  // The one-line problem shown instead of the steps when setup cannot go on here.
  let problem = null;
  if (failed && !status) {
    problem = {
      title: __("Could not check the AI status", "video-gallery-block"),
      text: __("WordPress did not answer. Check your connection and try again.", "video-gallery-block"),
      action: (
        <button type="button" className="button button-primary" onClick={() => load()}>
          {__("Try again", "video-gallery-block")}
        </button>
      ),
    };
  } else if ("unsupported" === state) {
    problem = {
      title: __("AI needs a newer WordPress", "video-gallery-block"),
      text: __("AI needs WordPress 7.0 or newer. Update WordPress, then come back here.", "video-gallery-block"),
      action: (
        <a className="button button-primary" href={(adminUrl || "") + "update-core.php"}>
          {__("Go to Updates", "video-gallery-block")}
        </a>
      ),
    };
  } else if ("disabled" === state) {
    problem = {
      title: __("AI is switched off on this site", "video-gallery-block"),
      text: __(
        "A setting or another plugin turned AI off for this site, so Video Gallery Block cannot use it. Turn it back on, then check again.",
        "video-gallery-block",
      ),
      action: (
        <button type="button" className="button button-primary" onClick={() => load()}>
          {__("Check again", "video-gallery-block")}
        </button>
      ),
    };
  }

  const editorUrl = (adminUrl || "") + "post-new.php?post_type=video-gallery-block";

  return (
    <div className="bPlDashboardSettings vgbAiSetup">
      <header className="settingsHero">
        <span className="settingsEyebrow">{__("AI Setup", "video-gallery-block")}</span>
        <h1>{__("Build galleries with AI", "video-gallery-block")}</h1>
        <p>
          {ready
            ? __("You are all set. Create a gallery below, then open Edit with AI in the block sidebar and describe what you want.", "video-gallery-block")
            : __(
                "Set up AI once, right here, and Video Gallery Block can build a gallery from a short description. It takes about two minutes.",
                "video-gallery-block",
              )}
        </p>
      </header>

      {loading && !status && (
        <section className="settingsCard vgbWiz" aria-live="polite">
          <p className="vgbWiz__loading">{__("Checking your site, one moment", "video-gallery-block")}</p>
        </section>
      )}

      {problem && (
        <section className="settingsCard vgbWiz is-problem" role="alert">
          <div className="vgbWiz__problem">
            <span className="vgbWiz__problemIcon" aria-hidden="true">{warnCircle}</span>
            <div>
              <h2>{problem.title}</h2>
              <p>{problem.text}</p>
              <div className="vgbWiz__actions">{problem.action}</div>
            </div>
          </div>
        </section>
      )}

      {!problem && status && !ready && (
        <section className="settingsCard vgbWiz">
          <div className="vgbWiz__progress">
            <div className="vgbWiz__progressText">
              <strong>
                {sprintf(
                  /* translators: 1: current step number, 2: number of steps */
                  __("Step %1$d of %2$d", "video-gallery-block"),
                  current + 1,
                  steps.length,
                )}
              </strong>
              <button type="button" className="vgbWiz__recheck" onClick={() => load(true)}>
                {refreshIcon}
                {__("Check again", "video-gallery-block")}
              </button>
            </div>
            <div
              className="vgbWiz__bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={current}>
              <span style={{ width: (current / steps.length) * 100 + "%" }} />
            </div>
          </div>

          <ol className="vgbWiz__steps">
            {steps.map((step, i) => {
              const isCurrent = i === current;
              return (
                <li
                  key={step.key}
                  className={
                    "vgbWiz__step" +
                    (step.done ? " is-done" : "") +
                    (isCurrent ? " is-current" : "") +
                    (!step.done && !isCurrent ? " is-later" : "")
                  }
                  aria-current={isCurrent ? "step" : undefined}>
                  <span className="vgbWiz__num" aria-hidden="true">
                    {step.done ? checkIcon : i + 1}
                  </span>
                  <div className="vgbWiz__stepBody">
                    <h2>{step.title}</h2>
                    {step.done && <p className="vgbWiz__doneText">{step.doneText}</p>}
                    {isCurrent && !step.done && <div className="vgbWiz__open">{step.body}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {!problem && ready && (
        <section className="settingsCard vgbWiz is-finished">
          <div className="vgbWiz__finish">
            <span className="vgbWiz__finishIcon" aria-hidden="true">{okCircle}</span>
            <div>
              <h2>{__("AI is ready", "video-gallery-block")}</h2>
              <p>
                {usingName
                  ? sprintf(
                      /* translators: %s: AI provider name */
                      __("Video Gallery Block is using %s.", "video-gallery-block"),
                      usingName,
                    )
                  : __("Your AI provider is connected.", "video-gallery-block")}
              </p>
              <ul className="vgbWiz__chips">
                <Chip label={__("Gallery setup and styles", "video-gallery-block")} />
                <Chip label={__("Better video titles", "video-gallery-block")} />
                <Chip label={__("Sort videos into albums", "video-gallery-block")} />
              </ul>
              <div className="vgbWiz__actions">
                <a className="button button-primary" href={editorUrl}>
                  {__("Create a gallery", "video-gallery-block")}
                </a>
                {checkButton(false)}
              </div>
              {resultLine}
            </div>
          </div>

          {connectedRows.length > 1 && (
            <div className="vgbWiz__choose">
              <h3>{__("Which provider should it use?", "video-gallery-block")}</h3>
              <p className="vgbWiz__hint" role="status">
                {choosing
                  ? __("Saving", "video-gallery-block")
                  : saved
                    ? __("Saved", "video-gallery-block")
                    : status.provider
                      ? sprintf(
                          /* translators: %s: AI provider name */
                          __("You chose %s.", "video-gallery-block"),
                          chosenName,
                        )
                      : __("WordPress picks one for you. Press Use this to always use one.", "video-gallery-block")}
                {status.provider && !choosing && !saved && (
                  <>
                    {" "}
                    <button type="button" className="button-link" onClick={() => chooseProvider("")}>
                      {__("Let WordPress choose", "video-gallery-block")}
                    </button>
                  </>
                )}
              </p>
              <ProviderList
                list={connectedRows}
                adminUrl={adminUrl}
                connectorsUrl={status.connectors_url}
                current={status.provider || ""}
                onUse={chooseProvider}
                busy={choosing}
              />
            </div>
          )}

          {status.connectors_url && (
            <p className="vgbWiz__hint">
              {__("Your keys are kept by WordPress, under", "video-gallery-block")}{" "}
              <a href={status.connectors_url}>{__("Settings then Connectors", "video-gallery-block")}</a>.
            </p>
          )}
        </section>
      )}

      {!problem && status && (
        <details className="settingsCard vgbWiz vgbWiz__advanced">
          <summary>
            <span className="vgbWiz__advTitle">{__("Use it from other AI apps", "video-gallery-block")}</span>
            <span className="vgbWiz__advBadge">{__("Optional", "video-gallery-block")}</span>
          </summary>
          <div className="vgbWiz__advBody">
            <p>
              {__(
                "Apps such as Claude or ChatGPT can look at your galleries through the WordPress MCP Adapter plugin. They act as the user you sign in with, so they can only do what that user may do. You do not need this to build galleries with AI.",
                "video-gallery-block",
              )}
            </p>
            <ol className="vgbWiz__mini">
              <li>
                <strong>
                  {"ready" === mcp
                    ? __("The MCP Adapter is installed and running", "video-gallery-block")
                    : __("Install the MCP Adapter plugin", "video-gallery-block")}
                </strong>
                {"ready" !== mcp && (
                  <span>
                    {"installed" === mcp ? (
                      <a href={(adminUrl || "") + "plugins.php"}>{__("Activate MCP Adapter", "video-gallery-block")}</a>
                    ) : (
                      <a href={(adminUrl || "") + "plugin-install.php?tab=plugin-information&plugin=mcp-adapter"}>
                        {__("Install MCP Adapter", "video-gallery-block")}
                      </a>
                    )}
                  </span>
                )}
              </li>
              <li>
                <strong>{__("Create a password for the AI app", "video-gallery-block")}</strong>
                <span>
                  {__(
                    "Under Users, Profile, add an Application Password. This needs a site with HTTPS.",
                    "video-gallery-block",
                  )}{" "}
                  <a href={(adminUrl || "") + "profile.php#application-passwords-section"}>
                    {__("Create one", "video-gallery-block")}
                  </a>
                </span>
              </li>
              <li>
                <strong>{__("Paste this into your AI app", "video-gallery-block")}</strong>
                <span>
                  {__(
                    "Works with Claude Desktop, Claude Code, Cursor and other apps that read an MCP config. Replace the username and password, then restart the app.",
                    "video-gallery-block",
                  )}
                </span>
                <div className="vgbWiz__codeRow">
                  <pre className="vgbWiz__code">{config}</pre>
                  <button
                    type="button"
                    className="button"
                    onClick={() =>
                      copy(config, () => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      })
                    }>
                    {copied ? __("Copied", "video-gallery-block") : __("Copy config", "video-gallery-block")}
                  </button>
                </div>
              </li>
            </ol>
          </div>
        </details>
      )}
    </div>
  );
};

export default AiSetup;