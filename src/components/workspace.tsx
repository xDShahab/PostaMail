"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronLeft,
  CircleHelp,
  Copy,
  ExternalLink,
  Globe2,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  Settings2,
  ShieldCheck,
  Trash2,
  Users,
  X,
  FileText,
  Paperclip,
  AlertCircle,
  Circle,
  Zap,
} from "lucide-react";
import EmailBody from "./email-body";
import Brand, { BrandMark } from "./brand";
import WorkspaceSkeleton from "./workspace-skeleton";
import PageGuide from "./page-guide";
import ConnectionDiagnostics from "./connection-diagnostics";
import type { Domain, Mailbox, Message, Job, Database } from "@/lib/types";
type State = {
  admin: string;
  domains: (Omit<Domain, "privateKey"> & {
    records: { type: string; name: string; value: string; help: string }[];
  })[];
  mailboxes: (Omit<Mailbox, "passwordHash"> & { usedBytes: number })[];
  messages: (Message & { hasHtml?: boolean })[];
  jobs: Job[];
  apiKeys: Omit<Database["apiKeys"][number], "hash">[];
  audit: Database["audit"];
  hostname: string;
  connection: {
    hostname: string;
    publicIp: string | null;
    inboundPort: number;
    submissionPort: number;
    implicitPort: number | null;
    tls: boolean;
    public: boolean;
  };
  transport: string;
};
type Page =
  | "overview"
  | "inbox"
  | "domains"
  | "mailboxes"
  | "activity"
  | "keys"
  | "settings";
type Modal = "domain" | "mailbox" | "compose" | "key" | "password" | null;
const navigation = [
  { id: "overview", label: "نمای کلی", icon: LayoutDashboard },
  { id: "inbox", label: "صندوق ورودی", icon: Inbox },
  { id: "domains", label: "دامنه‌ها", icon: Globe2 },
  { id: "mailboxes", label: "حساب‌های ایمیل", icon: Users },
  { id: "activity", label: "گزارش ارسال", icon: ArrowUpRight },
  { id: "keys", label: "کلیدهای API", icon: KeyRound },
] as const;
const titles: Record<Page, string> = {
  overview: "یک خانه برای همه ایمیل‌ها",
  inbox: "صندوق ورودی",
  domains: "دامنه‌های شما",
  mailboxes: "حساب‌های ایمیل",
  activity: "مسیر پیام‌ها",
  keys: "اتصال برنامه‌ها",
  settings: "تنظیمات و راهنما",
};
const subtitles: Record<Page, string> = {
  overview: "دامنه‌ها، صندوق‌ها و ارسال‌ها؛ همه در فضای شخصی شما.",
  inbox: "بخوانید، پاسخ دهید و مکالمه را ادامه دهید.",
  domains: "دامنه را اضافه کنید؛ مسیر دریافت و ارسال را آماده کنید.",
  mailboxes: "برای هر دامنه، آدرس و فضای مستقل بسازید.",
  activity: "وضعیت واقعی پردازش و پذیرش پیام‌ها را ببینید.",
  keys: "برای هر برنامه یک دسترسی مستقل و قابل لغو بسازید.",
  settings: "اطلاعات اتصال و راهنمای راه‌اندازی سرویس شما.",
};
const fa = (n: number) => n.toLocaleString("fa-IR");
const date = (v: string) =>
  new Date(v).toLocaleString("fa-IR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
async function api(path: string, data?: unknown) {
  const response = await fetch(`/api/${path}`, {
    method: data === undefined ? "GET" : "POST",
    headers:
      data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const value = await response.json();
  if (!response.ok)
    throw new Error(value.error || "ارتباط با سرویس برقرار نشد.");
  return value;
}
function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${secondary ? "button secondary" : "button"} ${className}`}
    >
      {children}
    </button>
  );
}
function Empty({
  icon: Icon = Mail,
  title,
  description,
  action,
}: {
  icon?: typeof Mail;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
function Badge({ ok, children }: { ok?: boolean; children: ReactNode }) {
  return (
    <span className={`badge ${ok ? "good" : "neutral"}`}>
      {ok ? <Check size={12} /> : <Circle size={10} />} {children}
    </span>
  );
}
function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="بستن" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export default function Workspace() {
  const [session, setSession] = useState<{
    configured: boolean;
    authenticated: boolean;
  } | null>(null);
  const [state, setState] = useState<State | null>(null);
  const [page, setPage] = useState<Page>("overview");
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState("");
  const [mailbox, setMailbox] = useState("all");
  const [folder, setFolder] = useState("inbox");
  const [selected, setSelected] = useState<string | null>(null);
  const [domain, setDomain] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [reply, setReply] = useState<Message | null>(null);
  const [resetBox, setResetBox] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setState(await api("state"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    api("session")
      .then(setSession)
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (session?.authenticated) {
      void refresh();
      const timer = setInterval(() => void refresh(), 10000);
      return () => clearInterval(timer);
    }
  }, [session, refresh]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  function navigate(value: Page) {
    setPage(value);
    setMobile(false);
    setSearch("");
  }
  async function mutate(path: string, data: unknown, message: string) {
    setBusy(true);
    setError("");
    try {
      const result = await api(path, data);
      await refresh();
      setNotice(message);
      return result;
    } catch (e) {
      setError((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    let path = "";
    let payload: unknown = values;
    let message = "ذخیره شد.";
    if (modal === "domain") {
      path = "domains";
      message = "دامنه اضافه شد. حالا رکوردهای DNS را تنظیم کنید.";
    }
    if (modal === "mailbox") {
      path = "mailboxes";
      message = "صندوق ایمیل ساخته شد.";
    }
    if (modal === "compose") {
      path = "messages/send";
      payload = {
        ...values,
        to: String(values.to)
          .split(/[,،;\s]+/)
          .filter(Boolean),
      };
      message = "پیام در صف ارسال قرار گرفت.";
    }
    if (modal === "key") {
      path = "keys";
      message = "کلید برنامه ساخته شد.";
    }
    if (modal === "password") {
      path = "mailboxes/update";
      payload = { id: resetBox, password: values.password };
      message = "رمز صندوق تغییر کرد.";
    }
    const result = await mutate(path, payload, message);
    if (result) {
      setModal(null);
      setReply(null);
      if (result.token) setToken(result.token);
    }
  }
  function openCompose(message?: Message) {
    setReply(message || null);
    setModal("compose");
  }
  if (!session || (session.authenticated && !state))
    return error ? (
      <main className="loading-screen">
        <Brand />
        <p role="alert">{error}</p>
        <Button onClick={() => window.location.reload()}>تلاش مجدد</Button>
      </main>
    ) : (
      <WorkspaceSkeleton />
    );
  if (!session.authenticated)
    return (
      <main className="login-page">
        <div className="login-story">
          <Brand />
          <span className="eyebrow">ایمیل، در اختیار خودتان</span>
          <h1>
            فضای شما.
            <br />
            دامنه‌های شما.
            <br />
            <em>ارتباط‌های شما.</em>
          </h1>
          <p>
            یک فضای متن‌باز برای مدیریت ایمیل؛ روی زیرساختی که خودتان کنترل
            می‌کنید.
          </p>
          <div className="login-route">
            <span>
              <Globe2 /> دامنه شما
            </span>
            <i />
            <span>
              <Server /> سرور شما
            </span>
            <i />
            <span>
              <Inbox /> صندوق شما
            </span>
          </div>
          <small>نسخه آزمایشی · ذخیره‌سازی JSON</small>
        </div>
        <div className="login-form-area">
          <div className="login-card">
            <span className="section-label">خوش آمدید</span>
            <h2>
              {session.configured
                ? "ورود به فضای مدیریت"
                : "اولین قدم، ساخت حساب مدیر"}
            </h2>
            <p>
              {session.configured
                ? "با حساب مدیر این سرور وارد شوید."
                : "در ترمینال پروژه دستور زیر را اجرا کنید. سپس این صفحه را تازه‌سازی کنید."}
            </p>
            {session.configured ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const values = Object.fromEntries(
                    new FormData(e.currentTarget),
                  );
                  setBusy(true);
                  setError("");
                  try {
                    await api("login", values);
                    setSession({ configured: true, authenticated: true });
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <label>
                  ایمیل مدیر
                  <input
                    name="email"
                    type="email"
                    dir="ltr"
                    autoComplete="username"
                    required
                    placeholder="admin@example.com"
                  />
                </label>
                <label>
                  رمز عبور
                  <input
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    dir="ltr"
                  />
                </label>
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <Button type="submit" disabled={busy}>
                  {busy ? (
                    <LoaderCircle className="spin" size={17} />
                  ) : (
                    <ArrowLeft size={17} />
                  )}{" "}
                  ورود به پنل
                </Button>
              </form>
            ) : (
              <>
                <pre>npm run setup</pre>
                <Button onClick={() => location.reload()} secondary>
                  <RefreshCw size={16} /> بررسی دوباره
                </Button>
              </>
            )}
            <div className="login-foot">
              <ShieldCheck size={16} /> دسترسی به این پنل مخصوص مدیر سرور است.
            </div>
          </div>
        </div>
      </main>
    );
  const s = state!;
  const unread = s.messages.filter(
    (m) => m.folder === "inbox" && !m.read,
  ).length;
  const messages = s.messages.filter(
    (m) =>
      m.folder === folder &&
      (mailbox === "all" || m.mailboxId === mailbox) &&
      (!search ||
        `${m.subject} ${m.from} ${m.text}`
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  const current = messages.find((m) => m.id === selected);
  const activeDomain = s.domains.find((d) => d.id === domain);
  const pending = s.jobs.filter((j) =>
    ["queued", "processing"].includes(j.status),
  ).length;
  const enabled = s.mailboxes.filter((b) => b.enabled);
  function composeButton() {
    return (
      <Button onClick={() => openCompose()} disabled={!enabled.length}>
        <Plus size={18} /> نوشتن ایمیل
      </Button>
    );
  }
  return (
    <div className="workspace workspace-v2">
      {mobile && (
        <button
          className="mobile-scrim"
          aria-label="بستن منو"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? "is-open" : ""}`}>
        <Brand />
        <div className="workspace-label">
          <span className="avatar">
            <Server size={18} />
          </span>
          <div>
            <b>فضای شخصی من</b>
            <span>نسخه متن‌باز · JSON</span>
          </div>
          <ChevronLeft size={15} />
        </div>
        <p className="nav-caption">فضای کار</p>
        <nav aria-label="منوی اصلی">
          {navigation.map((n) => (
            <button
              key={n.id}
              className={page === n.id ? "nav-item active" : "nav-item"}
              onClick={() => navigate(n.id)}
            >
              <n.icon size={19} />
              <span>{n.label}</span>
              {n.id === "inbox" && unread > 0 && (
                <b className="count">{fa(unread)}</b>
              )}
              {n.id === "domains" && (
                <span className="nav-number">{fa(s.domains.length)}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="ownership">
            <ShieldCheck size={23} />
            <b>روی سرور خودتان</b>
            <p>داده‌های شما در اختیار شماست.</p>
            <span>
              JSON storage <span className="tiny-dot" />
            </span>
          </div>
          <button
            className={`nav-item ${page === "settings" ? "active" : ""}`}
            onClick={() => navigate("settings")}
          >
            <Settings2 size={19} /> تنظیمات و راهنما
          </button>
          <button
            className="account"
            onClick={async () => {
              if (await mutate("logout", {}, "از حساب خارج شدید.")) {
                setSession({ configured: true, authenticated: false });
                setState(null);
              }
            }}
          >
            <span className="avatar blue">م</span>
            <span>
              <b>مدیر سرور</b>
              <small dir="ltr">{s.admin}</small>
            </span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobile(true)}
              aria-label="باز کردن منو"
            >
              <Menu />
            </button>
            <span>فضای کار</span>
            <ChevronLeft size={14} />
            <b>{navigation.find((n) => n.id === page)?.label || "تنظیمات"}</b>
          </div>
          <div className="top-actions">
            <span className="local-label">
              <span className="tiny-dot" /> نسخه آزمایشی
            </span>
            <button
              className="icon-button"
              onClick={() => void refresh()}
              aria-label="تازه‌سازی"
            >
              <RefreshCw size={18} className={refreshing ? "spin" : ""} />
            </button>
            <button
              className="icon-button"
              aria-label="راهنما"
              onClick={() => navigate("settings")}
            >
              <CircleHelp size={19} />
            </button>
            <span className="avatar blue small">م</span>
          </div>
        </header>
        <div className="page-content" key={page}>
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                {page === "overview"
                  ? "فضای ایمیل شخصی شما"
                  : "PostaMail / مدیریت ایمیل"}
              </span>
              <h1>{titles[page]}</h1>
              <p>{subtitles[page]}</p>
            </div>
            {page === "domains" ? (
              <Button onClick={() => setModal("domain")}>
                <Plus size={18} /> افزودن دامنه
              </Button>
            ) : page === "mailboxes" ? (
              <Button
                disabled={!s.domains.length}
                onClick={() => setModal("mailbox")}
              >
                <Plus size={18} /> ساخت حساب ایمیل
              </Button>
            ) : page === "keys" ? (
              <Button
                disabled={!s.domains.length}
                onClick={() => setModal("key")}
              >
                <Plus size={18} /> ساخت کلید API
              </Button>
            ) : (
              composeButton()
            )}
          </div>
          <PageGuide page={page} />
          {error && (
            <div className="alert error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button
                className="icon-button"
                onClick={() => setError("")}
                aria-label="بستن خطا"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {notice && (
            <div className="toast" role="status">
              <CheckCheck size={19} />
              {notice}
            </div>
          )}
          {page === "overview" && (
            <>
              <div className="overview-grid">
                <section className="welcome-panel">
                  <div>
                    <span className="section-label">
                      ارتباط‌ها از اینجا شروع می‌شوند
                    </span>
                    <h2>
                      همه دامنه‌ها،
                      <br />
                      <span>یک فضای مرتب.</span>
                    </h2>
                    <p>
                      صندوق بسازید، پیام بفرستید و مسیر ارسال را دنبال کنید.
                    </p>
                    <Button
                      secondary
                      onClick={() => {
                        setPage("domains");
                        if (!s.domains.length) setModal("domain");
                      }}
                    >
                      {s.domains.length
                        ? "مدیریت دامنه‌ها"
                        : "افزودن اولین دامنه"}
                      <ArrowLeft size={16} />
                    </Button>
                  </div>
                  <div className="mail-orbit" aria-hidden="true">
                    <div className="orbit-line" />
                    <span className="orbit-node node-domain">
                      <Globe2 />
                      دامنه
                    </span>
                    <span className="orbit-center">
                      <BrandMark size={64} priority />
                    </span>
                    <span className="orbit-node node-inbox">
                      <Inbox />
                      صندوق شما
                    </span>
                    <span className="orbit-dot" />
                  </div>
                </section>
                <section className="health-panel">
                  <div className="card-title">
                    <h3>وضعیت فضای شما</h3>
                    <Server size={18} />
                  </div>
                  <div className="host-value" dir="ltr">
                    {s.hostname}
                  </div>
                  <div className="health-row">
                    <span>پنل مدیریت</span>
                    <Badge ok>در دسترس</Badge>
                  </div>
                  <div className="health-row">
                    <span>ارسال خارجی</span>
                    <Badge ok={s.transport !== "local-only"}>
                      {s.transport === "local-only"
                        ? "هنوز تنظیم نشده"
                        : s.transport === "relay"
                          ? "Relay تنظیم شده"
                          : "ارسال مستقیم فعال"}
                    </Badge>
                  </div>
                  <div className="health-note">
                    <CircleHelp size={15} />
                    <span>
                      وضعیت اتصال SMTP را با ارسال آزمایشی بررسی کنید.
                    </span>
                  </div>
                </section>
              </div>
              <div className="stats">
                {[
                  {
                    label: "دامنه ثبت‌شده",
                    value: s.domains.length,
                    icon: Globe2,
                    tone: "blue",
                    page: "domains",
                  },
                  {
                    label: "صندوق فعال",
                    value: enabled.length,
                    icon: Users,
                    tone: "violet",
                    page: "mailboxes",
                  },
                  {
                    label: "پیام خوانده‌نشده",
                    value: unread,
                    icon: Inbox,
                    tone: "teal",
                    page: "inbox",
                  },
                  {
                    label: "در انتظار ارسال",
                    value: pending,
                    icon: Send,
                    tone: "amber",
                    page: "activity",
                  },
                ].map((item) => (
                  <button
                    className="stat"
                    key={item.label}
                    onClick={() => navigate(item.page as Page)}
                  >
                    <span className={`stat-icon ${item.tone}`}>
                      <item.icon size={21} />
                    </span>
                    <span>
                      <b>{fa(item.value)}</b>
                      <small>{item.label}</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                ))}
              </div>
              <div className="lower-grid">
                <section className="panel">
                  <div className="panel-heading">
                    <h3>
                      آخرین پیام‌ها{" "}
                      <span className="subtle">/ صندوق ورودی</span>
                    </h3>
                    <button
                      className="text-button"
                      onClick={() => navigate("inbox")}
                    >
                      مشاهده همه <ArrowLeft size={14} />
                    </button>
                  </div>
                  {!s.messages.some((m) => m.folder === "inbox") ? (
                    <Empty
                      title="صندوق شما منتظر اولین پیام است"
                      description="پس از ساخت حساب، یک ایمیل آزمایشی به آدرس آن بفرستید."
                      icon={Inbox}
                      action={
                        <button
                          className="text-button"
                          onClick={() =>
                            navigate(
                              s.mailboxes.length ? "settings" : "mailboxes",
                            )
                          }
                        >
                          {s.mailboxes.length
                            ? "اطلاعات اتصال SMTP"
                            : "ساخت اولین حساب"}
                          <ArrowLeft size={14} />
                        </button>
                      }
                    />
                  ) : (
                    <div className="recent-list">
                      {s.messages
                        .filter((m) => m.folder === "inbox")
                        .slice(0, 5)
                        .map((m) => (
                          <button
                            className="recent-message"
                            key={m.id}
                            onClick={() => {
                              navigate("inbox");
                              setFolder("inbox");
                              setSelected(m.id);
                              void mutate(
                                "messages/update",
                                { id: m.id, read: true },
                                "",
                              );
                            }}
                          >
                            <span className="message-avatar">
                              {(m.from || "؟")[0].toUpperCase()}
                            </span>
                            <div>
                              <b>{m.subject}</b>
                              <span dir="ltr">{m.from}</span>
                            </div>
                            <small>{date(m.createdAt)}</small>
                            {!m.read && <span className="unread-dot" />}
                          </button>
                        ))}
                    </div>
                  )}
                </section>
                <section className="panel launch-panel">
                  <div className="panel-heading">
                    <h3>آماده‌سازی فضای ایمیل</h3>
                    <span className="progress-caption">
                      {fa(
                        [
                          s.domains.length > 0,
                          s.mailboxes.length > 0,
                          s.jobs.some((j) => j.status === "accepted"),
                        ].filter(Boolean).length,
                      )}{" "}
                      از ۳
                    </span>
                  </div>
                  {[
                    {
                      title: "دامنه خود را اضافه کنید",
                      desc: "ثبت دامنه و دریافت رکوردهای DNS",
                      done: s.domains.length > 0,
                      action: () => setModal("domain"),
                    },
                    {
                      title: "اولین آدرس را بسازید",
                      desc: "مثل hello@your-domain.com",
                      done: s.mailboxes.length > 0,
                      action: () => {
                        if (s.domains.length) setModal("mailbox");
                        else setModal("domain");
                      },
                    },
                    {
                      title: "یک پیام آزمایشی بفرستید",
                      desc: "بررسی مسیر ارسال و دریافت",
                      done: s.jobs.some((j) => j.status === "accepted"),
                      action: () => {
                        if (enabled.length) openCompose();
                        else setNotice("ابتدا یک دامنه و صندوق بسازید.");
                      },
                    },
                  ].map((step, i) => (
                    <button
                      className={`launch-step ${step.done ? "done" : ""}`}
                      key={step.title}
                      onClick={step.action}
                    >
                      <span className="step-number">
                        {step.done ? <Check size={16} /> : fa(i + 1)}
                      </span>
                      <span>
                        <b>{step.title}</b>
                        <small>{step.desc}</small>
                      </span>
                      <ChevronLeft size={16} />
                    </button>
                  ))}
                </section>
              </div>
            </>
          )}
          {page === "domains" && (
            <>
              {!s.domains.length ? (
                <section className="panel">
                  <Empty
                    icon={Globe2}
                    title="اولین دامنه را به فضای خود بیاورید"
                    description="برای دامنه‌ها و زیردامنه‌های خود صندوق ایمیل بسازید. پس از افزودن دامنه، رکوردهای DNS نمایش داده می‌شوند."
                    action={
                      <Button onClick={() => setModal("domain")}>
                        <Plus size={16} /> افزودن دامنه
                      </Button>
                    }
                  />
                </section>
              ) : (
                <div className="domain-grid">
                  {s.domains.map((d) => (
                    <section
                      className={`domain-card ${domain === d.id ? "selected" : ""}`}
                      key={d.id}
                    >
                      <div className="domain-top">
                        <span className="stat-icon blue">
                          <Globe2 size={23} />
                        </span>
                        <Badge
                          ok={
                            !!d.dns &&
                            d.dns.mx &&
                            d.dns.spf &&
                            d.dns.dkim &&
                            d.dns.dmarc
                          }
                        >
                          {d.dns?.mx && d.dns.spf && d.dns.dkim && d.dns.dmarc
                            ? "DNS تأیید شد"
                            : "نیاز به بررسی DNS"}
                        </Badge>
                      </div>
                      <h2 dir="ltr">{d.name}</h2>
                      <p>
                        {fa(
                          s.mailboxes.filter(
                            (b) => b.address.split("@")[1] === d.name,
                          ).length,
                        )}{" "}
                        حساب ایمیل <span>·</span> اضافه‌شده در{" "}
                        {date(d.createdAt)}
                      </p>
                      <div className="dns-pills">
                        {["mx", "spf", "dkim", "dmarc"].map((k) => (
                          <span
                            key={k}
                            className={d.dns?.[k as "mx"] ? "verified" : ""}
                          >
                            <span className="tiny-dot" />
                            {k.toUpperCase()}
                          </span>
                        ))}
                      </div>
                      <div className="card-actions">
                        <button
                          className="text-button"
                          onClick={() =>
                            setDomain(domain === d.id ? null : d.id)
                          }
                        >
                          رکوردهای DNS <ChevronLeft size={15} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={`بررسی DNS ${d.name}`}
                          disabled={busy}
                          onClick={() =>
                            void mutate(
                              "dns/check",
                              { id: d.id },
                              "بررسی DNS انجام شد.",
                            )
                          }
                        >
                          <RefreshCw size={17} />
                        </button>
                      </div>
                    </section>
                  ))}
                </div>
              )}
              {activeDomain && (
                <section className="panel dns-panel">
                  <div className="panel-heading">
                    <h3>
                      رکوردهای DNS <span dir="ltr">{activeDomain.name}</span>
                    </h3>
                    <button
                      className="icon-button"
                      onClick={() => setDomain(null)}
                      aria-label="بستن رکوردها"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <p className="panel-description">
                    این رکوردها را در پنل DNS خود اضافه کنید. میزبان مقصد MX
                    باید رکورد A مستقیم به IP سرور داشته باشد. PTR را شرکت
                    میزبان تنظیم می‌کند.
                  </p>
                  {activeDomain.records.map((r) => (
                    <div className="dns-record" key={r.name + r.type}>
                      <span className="record-type">{r.type}</span>
                      <div>
                        <b dir="ltr">{r.name}</b>
                        <code dir="ltr">{r.value}</code>
                        <small>{r.help}</small>
                      </div>
                      <button
                        className="icon-button"
                        aria-label={`کپی رکورد ${r.type} ${r.name}`}
                        onClick={() => {
                          navigator.clipboard
                            .writeText(r.value)
                            .then(() => setNotice("رکورد کپی شد."))
                            .catch(() =>
                              setError("اجازه دسترسی به کلیپ‌بورد داده نشد."),
                            );
                        }}
                      >
                        <Copy size={17} />
                      </button>
                    </div>
                  ))}
                  {activeDomain.dns && (
                    <p className="panel-description">
                      آخرین بررسی: {date(activeDomain.dns.checkedAt)}{" "}
                      {activeDomain.dns.errors.join(" · ")}
                    </p>
                  )}
                </section>
              )}
            </>
          )}
          {page === "mailboxes" && (
            <section className="panel">
              <div className="panel-heading">
                <h3>
                  حساب‌های ایمیل{" "}
                  <span className="number-tag">{fa(s.mailboxes.length)}</span>
                </h3>
                <span className="subtle">اعتبارنامه مستقل برای هر صندوق</span>
              </div>
              {!s.mailboxes.length ? (
                <Empty
                  icon={Users}
                  title="یک آدرس برای شروع"
                  description="ابتدا دامنه را اضافه کنید، سپس آدرس دلخواهتان را با رمز اختصاصی بسازید."
                  action={
                    <Button
                      onClick={() =>
                        setModal(s.domains.length ? "mailbox" : "domain")
                      }
                    >
                      <Plus size={16} />
                      {s.domains.length ? "ساخت حساب" : "افزودن دامنه"}
                    </Button>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>حساب</th>
                        <th>فضای مصرف‌شده</th>
                        <th>وضعیت</th>
                        <th>مدیریت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.mailboxes.map((b) => (
                        <tr key={b.id}>
                          <td>
                            <div className="table-account">
                              <span className="message-avatar">
                                {b.name[0]}
                              </span>
                              <span>
                                <b>{b.name}</b>
                                <small dir="ltr">{b.address}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className="storage-text">
                              {fa(Math.ceil(b.usedBytes / 1024))} KB از{" "}
                              {fa(b.quotaMb)} MB
                            </span>
                            <div className="storage-track">
                              <i
                                style={{
                                  width: `${Math.min(100, (b.usedBytes / (b.quotaMb * 1024 * 1024)) * 100)}%`,
                                }}
                              />
                            </div>
                          </td>
                          <td>
                            <Badge ok={b.enabled}>
                              {b.enabled ? "فعال" : "غیرفعال"}
                            </Badge>
                          </td>
                          <td>
                            <div className="inline-actions">
                              <button
                                className="text-button"
                                onClick={() => {
                                  setResetBox(b.id);
                                  setModal("password");
                                }}
                              >
                                تغییر رمز
                              </button>
                              <button
                                className="text-button"
                                disabled={busy}
                                onClick={() =>
                                  void mutate(
                                    "mailboxes/update",
                                    { id: b.id, enabled: !b.enabled },
                                    "وضعیت حساب تغییر کرد.",
                                  )
                                }
                              >
                                {b.enabled ? "غیرفعال کردن" : "فعال کردن"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
          {page === "inbox" && (
            <section className="panel inbox-panel">
              <div className="inbox-toolbar">
                <div className="folder-tabs">
                  {[
                    { id: "inbox", label: "ورودی", icon: Inbox },
                    { id: "sent", label: "ارسال‌شده", icon: Send },
                    { id: "spam", label: "هرزنامه", icon: ShieldCheck },
                    { id: "trash", label: "حذف‌شده", icon: Trash2 },
                  ].map((f) => (
                    <button
                      key={f.id}
                      className={folder === f.id ? "active" : ""}
                      onClick={() => {
                        setFolder(f.id);
                        setSelected(null);
                      }}
                    >
                      <f.icon size={15} />
                      {f.label}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="انتخاب صندوق"
                  value={mailbox}
                  onChange={(e) => {
                    setMailbox(e.target.value);
                    setSelected(null);
                  }}
                >
                  <option value="all">همه صندوق‌ها</option>
                  {s.mailboxes.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.address}
                    </option>
                  ))}
                </select>
                <label className="search-box">
                  <Search size={16} />
                  <input
                    aria-label="جست‌وجوی پیام‌ها"
                    placeholder="جست‌وجو در پیام‌ها…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
              </div>
              <div className={`inbox-body ${current ? "reading" : ""}`}>
                <div className="message-list">
                  {!messages.length ? (
                    <Empty
                      icon={Inbox}
                      title="پیامی در این بخش نیست"
                      description={
                        search
                          ? "با عبارت دیگری جست‌وجو کنید."
                          : "پیام‌های این صندوق اینجا نمایش داده می‌شوند."
                      }
                    />
                  ) : (
                    messages.map((m) => (
                      <button
                        key={m.id}
                        className={`message-row ${!m.read ? "unread" : ""} ${selected === m.id ? "selected" : ""}`}
                        onClick={() => {
                          setSelected(m.id);
                          if (!m.read)
                            void mutate(
                              "messages/update",
                              { id: m.id, read: true },
                              "",
                            );
                        }}
                      >
                        <div className="message-meta">
                          <b dir="ltr">
                            {folder === "sent"
                              ? m.to[0]
                              : m.from || "فرستنده نامشخص"}
                          </b>
                          <small>{date(m.createdAt)}</small>
                        </div>
                        <h3>{m.subject}</h3>
                        <p>
                          {m.text.slice(0, 100) ||
                            (m.hasHtml
                              ? "ایمیل با قالب HTML"
                              : "پیام بدون متن")}
                        </p>
                        <div className="message-row-bottom">
                          <span dir="ltr">
                            {
                              s.mailboxes.find((b) => b.id === m.mailboxId)
                                ?.address
                            }
                          </span>
                          {m.attachments.length > 0 && <Paperclip size={13} />}
                        </div>
                      </button>
                    ))
                  )}
                </div>
                <div className="message-reader">
                  {current ? (
                    <>
                      <div className="reader-toolbar">
                        <button
                          className="text-button back-to-list"
                          onClick={() => setSelected(null)}
                        >
                          <ArrowLeft size={16} /> بازگشت
                        </button>
                        <span className="subtle">
                          {date(current.createdAt)}
                        </span>
                        <div>
                          <button
                            className="icon-button"
                            aria-label="علامت‌گذاری خوانده‌نشده"
                            onClick={() =>
                              void mutate(
                                "messages/update",
                                { id: current.id, read: false },
                                "پیام خوانده‌نشده شد.",
                              )
                            }
                          >
                            <Mail size={18} />
                          </button>
                          <button
                            className="icon-button"
                            aria-label={
                              folder === "trash"
                                ? "بازگرداندن پیام"
                                : "انتقال به حذف‌شده‌ها"
                            }
                            onClick={() => {
                              void mutate(
                                "messages/update",
                                {
                                  id: current.id,
                                  folder:
                                    folder === "trash" ? "inbox" : "trash",
                                },
                                "پیام جابه‌جا شد.",
                              );
                              setSelected(null);
                            }}
                          >
                            {folder === "trash" ? (
                              <Inbox size={18} />
                            ) : (
                              <Trash2 size={18} />
                            )}
                          </button>
                        </div>
                      </div>
                      <h2>{current.subject}</h2>
                      <div className="reader-sender">
                        <span className="message-avatar">
                          {(current.from || "؟")[0].toUpperCase()}
                        </span>
                        <div>
                          <b dir="ltr">{current.from || "بدون فرستنده"}</b>
                          <small dir="ltr">To: {current.to.join(", ")}</small>
                        </div>
                      </div>
                      <EmailBody
                        key={current.id}
                        id={current.id}
                        text={current.text}
                        hasHtml={!!current.hasHtml}
                      />
                      {current.attachments.length > 0 && (
                        <div className="attachment-list">
                          {current.attachments.map((a) => (
                            <button
                              key={a.id}
                              onClick={() => {
                                const bytes = Uint8Array.from(
                                  atob(a.content),
                                  (c) => c.charCodeAt(0),
                                );
                                const url = URL.createObjectURL(
                                  new Blob([bytes], {
                                    type: "application/octet-stream",
                                  }),
                                );
                                const link = document.createElement("a");
                                link.href = url;
                                link.download = a.filename;
                                link.click();
                                setTimeout(
                                  () => URL.revokeObjectURL(url),
                                  1000,
                                );
                              }}
                            >
                              <Paperclip size={16} />
                              <span>{a.filename}</span>
                              <small>{fa(Math.ceil(a.size / 1024))} KB</small>
                              <ArrowDownLeft size={15} />
                            </button>
                          ))}
                        </div>
                      )}
                      <Button secondary onClick={() => openCompose(current)}>
                        <ArrowUpRight size={16} /> پاسخ به پیام
                      </Button>
                    </>
                  ) : (
                    <Empty
                      icon={Mail}
                      title="یک پیام را انتخاب کنید"
                      description="متن پیام و پیوست‌ها در این قسمت نمایش داده می‌شوند."
                    />
                  )}
                </div>
              </div>
            </section>
          )}
          {page === "activity" && (
            <section className="panel">
              <div className="panel-heading">
                <h3>گزارش ارسال</h3>
                <Badge>پذیرش سرور مقصد به معنی ورود به Inbox نیست</Badge>
              </div>
              {!s.jobs.length ? (
                <Empty
                  icon={Send}
                  title="هنوز پیامی ارسال نکرده‌اید"
                  description="اولین پیام را از پنل، SMTP یا API ارسال کنید."
                  action={composeButton()}
                />
              ) : (
                <div className="job-list">
                  {s.jobs.map((j) => (
                    <div className="job" key={j.id}>
                      <span
                        className={`stat-icon ${j.status === "accepted" ? "teal" : j.status === "failed" ? "red" : "blue"}`}
                      >
                        <Send size={19} />
                      </span>
                      <div className="job-main">
                        <b>{j.subject}</b>
                        <span dir="ltr">
                          {j.from} → {j.to.join(", ")}
                        </span>
                        {j.error && (
                          <p dir="ltr" className="job-error">
                            {j.error}
                          </p>
                        )}
                        <small>
                          {date(j.createdAt)} · {fa(j.attempts)} تلاش
                        </small>
                      </div>
                      <Badge ok={j.status === "accepted"}>
                        {
                          {
                            queued: "در صف",
                            processing: "در حال ارسال",
                            accepted: "پذیرفته‌شده",
                            failed: "ناموفق",
                          }[j.status]
                        }
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
          {page === "keys" && (
            <>
              <div className="api-banner">
                <span className="stat-icon blue">
                  <Zap size={24} />
                </span>
                <div>
                  <h3>سایت خود را به PostaMail وصل کنید</h3>
                  <p>
                    برای ارسال اعلان و کد ورود، یک کلید محدود به دامنه بسازید.
                  </p>
                </div>
                <button
                  className="text-button"
                  onClick={() => navigate("settings")}
                >
                  راهنمای API <ArrowLeft size={15} />
                </button>
              </div>
              <section className="panel">
                <div className="panel-heading">
                  <h3>کلیدهای دسترسی</h3>
                  <ShieldCheck size={19} />
                </div>
                {!s.apiKeys.length ? (
                  <Empty
                    icon={KeyRound}
                    title="دسترسی برنامه‌ها را جدا نگه دارید"
                    description="مقدار کامل کلید فقط یک‌بار نمایش داده می‌شود. در صورت نیاز می‌توانید دسترسی آن را لغو کنید."
                    action={
                      <Button
                        disabled={!s.domains.length}
                        onClick={() => setModal("key")}
                      >
                        <Plus size={16} /> ساخت کلید API
                      </Button>
                    }
                  />
                ) : (
                  s.apiKeys.map((k) => (
                    <div className="key-row" key={k.id}>
                      <span className="stat-icon violet">
                        <KeyRound size={20} />
                      </span>
                      <div>
                        <b>{k.name}</b>
                        <code>{k.prefix}••••••••</code>
                        <small>
                          {s.domains.find((d) => d.id === k.domainId)?.name}
                        </small>
                      </div>
                      <button
                        className="text-button danger"
                        onClick={() => {
                          if (confirm("دسترسی این کلید لغو شود؟"))
                            void mutate(
                              "keys/revoke",
                              { id: k.id },
                              "دسترسی کلید لغو شد.",
                            );
                        }}
                      >
                        لغو دسترسی
                      </button>
                    </div>
                  ))
                )}
              </section>
            </>
          )}
          {page === "settings" && (
            <div className="settings-grid">
              <section className="panel">
                <div className="panel-heading">
                  <h3>اطلاعات اتصال SMTP</h3>
                  <Server size={19} />
                </div>
                <dl className="connection-details">
                  <div>
                    <dt>میزبان SMTP</dt>
                    <dd>{s.connection.public ? s.hostname : "127.0.0.1"}</dd>
                  </div>
                  <div>
                    <dt>دریافت ایمیل</dt>
                    <dd>{s.connection.inboundPort} / SMTP</dd>
                  </div>
                  <div>
                    <dt>ارسال با رمز صندوق</dt>
                    <dd>
                      {s.connection.submissionPort} /{" "}
                      {s.connection.tls ? "STARTTLS" : "SMTP AUTH"}
                    </dd>
                  </div>
                  <div>
                    <dt>نام کاربری</dt>
                    <dd>Full email address</dd>
                  </div>
                  {s.connection.implicitPort && (
                    <div>
                      <dt>ارسال با TLS مستقیم</dt>
                      <dd>{s.connection.implicitPort} / TLS</dd>
                    </div>
                  )}
                  <div>
                    <dt>ذخیره‌سازی</dt>
                    <dd>JSON files only</dd>
                  </div>
                </dl>
                <ConnectionDiagnostics />
                <p className="panel-description">
                  سرویس SMTP را با <code>npm run mail</code> اجرا کنید. نام
                  کاربری SMTP، آدرس کامل صندوق است. رمز صندوق را در بخش حساب‌های
                  ایمیل تنظیم کنید.
                </p>
                <div className="alert info">
                  <ShieldCheck size={18} />
                  <span>
                    وضعیت ارسال را در گزارش ارسال بررسی کنید. ضداسپم پیشرفته و
                    IMAP هنوز پیاده‌سازی نشده‌اند.
                  </span>
                </div>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <h3>ارسال از API</h3>
                  <FileText size={19} />
                </div>
                <p className="panel-description">
                  ابتدا صندوق و کلید همان دامنه را بسازید. کلید را فقط در بک‌اند
                  سایت نگه دارید.
                </p>
                <pre className="api-code">{`POST /api/v1/messages\nAuthorization: Bearer YOUR_API_KEY\nIdempotency-Key: UNIQUE_REQUEST_ID\nContent-Type: application/json\n\n{\n  "from": "hello@example.com",\n  "to": ["user@example.net"],\n  "subject": "Your login code",\n  "text": "Your code is 482193",\n  "expiresInMinutes": 5\n}`}</pre>
                <p className="panel-description">
                  وضعیت درخواست: <code>GET /api/v1/messages?id=MESSAGE_ID</code>
                </p>
              </section>
              <section className="panel audit-panel">
                <div className="panel-heading">
                  <h3>آخرین فعالیت‌های مدیریت</h3>
                  <ShieldCheck size={18} />
                </div>
                {s.audit.map((a) => (
                  <div className="audit-row" key={a.id}>
                    <span className="tiny-dot" />
                    <div>
                      <b dir="ltr">{a.action}</b>
                      <small dir="auto">{a.detail}</small>
                    </div>
                    <time>{date(a.at)}</time>
                  </div>
                ))}
              </section>
            </div>
          )}
          <footer className="footer">
            <span>
              <span className="footer-mark">PostaMail</span> فضای ایمیل، تحت
              کنترل شما.
            </span>
            <span>
              Open source <span>·</span> JSON edition <span>·</span> v0.2.0
            </span>
          </footer>
        </div>
      </main>
      {modal && (
        <Dialog
          title={
            {
              domain: "افزودن دامنه",
              mailbox: "ساخت حساب ایمیل",
              compose: reply ? "پاسخ به پیام" : "نوشتن ایمیل",
              key: "ساخت کلید API",
              password: "تغییر رمز صندوق",
            }[modal]
          }
          onClose={() => {
            if (!busy) setModal(null);
          }}
        >
          <form onSubmit={submit} className="modal-form">
            {modal === "domain" && (
              <>
                <p>
                  نام دامنه یا زیردامنه ایمیل را وارد کنید. سپس رکوردهای DNS
                  اختصاصی آن را دریافت می‌کنید.
                </p>
                <label>
                  دامنه
                  <input
                    name="name"
                    placeholder="example.com"
                    dir="ltr"
                    autoFocus
                    required
                    maxLength={253}
                  />
                </label>
                <div className="alert info">
                  <Globe2 size={18} />
                  <span>
                    برای تست محلی می‌توانید از دامنه‌ای مانند example.test
                    استفاده کنید.
                  </span>
                </div>
              </>
            )}
            {modal === "mailbox" && (
              <>
                <p className="form-guidance">
                  برای ساخت info@example.com، دامنه example.com و بخش اول info
                  را انتخاب کنید. نام نمایشی در ایمیل خروجی دیده می‌شود؛ رمز
                  صندوق برای SMTP است.
                </p>
                <label>
                  دامنه
                  <select name="domainId" required>
                    {s.domains.map((d) => (
                      <option value={d.id} key={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="form-two">
                  <label>
                    بخش اول آدرس
                    <input
                      name="local"
                      dir="ltr"
                      placeholder="hello"
                      required
                      pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{0,63}"
                      maxLength={64}
                    />
                  </label>
                  <label>
                    نام نمایشی
                    <input
                      name="name"
                      placeholder="پشتیبانی"
                      required
                      maxLength={100}
                    />
                  </label>
                </div>
                <label>
                  رمز اختصاصی صندوق
                  <input
                    name="password"
                    type="password"
                    dir="ltr"
                    minLength={12}
                    maxLength={128}
                    autoComplete="new-password"
                    required
                  />
                  <small>
                    حداقل ۱۲ کاراکتر؛ برای اتصال SMTP استفاده می‌شود.
                  </small>
                </label>
                <label>
                  ظرفیت صندوق (مگابایت)
                  <input
                    name="quotaMb"
                    type="number"
                    min={10}
                    max={102400}
                    defaultValue={1024}
                    required
                  />
                </label>
              </>
            )}
            {modal === "compose" && (
              <>
                <p className="form-guidance">
                  پیام از صندوق انتخاب‌شده ارسال و ابتدا وارد صف می‌شود. نتیجه
                  پردازش را بعد از ثبت، در «گزارش ارسال» دنبال کنید.
                </p>
                <label>
                  از صندوق
                  <select
                    name="mailboxId"
                    defaultValue={reply?.mailboxId}
                    required
                  >
                    {enabled.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.address}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  گیرنده
                  <input
                    name="to"
                    dir="ltr"
                    defaultValue={reply?.replyTo || reply?.from}
                    placeholder="name@example.com"
                    required
                  />
                  <small>برای چند گیرنده از کاما استفاده کنید.</small>
                </label>
                <label>
                  موضوع
                  <input
                    name="subject"
                    defaultValue={reply ? `Re: ${reply.subject}` : ""}
                    required
                    maxLength={500}
                  />
                </label>
                <label>
                  متن پیام
                  <textarea
                    name="text"
                    rows={8}
                    required
                    maxLength={500000}
                    dir="auto"
                    placeholder="پیام خود را بنویسید…"
                  />
                </label>
                <p className="form-hint">
                  پیام پس از ثبت وارد صف می‌شود. وضعیت را در گزارش ارسال ببینید.
                </p>
              </>
            )}
            {modal === "key" && (
              <>
                <label>
                  نام برنامه
                  <input
                    name="name"
                    placeholder="سایت فروشگاه"
                    required
                    maxLength={80}
                  />
                </label>
                <label>
                  دامنه مجاز
                  <select name="domainId" required>
                    {s.domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="form-hint">
                  این کلید فقط از صندوق‌های فعال دامنه انتخاب‌شده ارسال می‌کند.
                </p>
              </>
            )}
            {modal === "password" && (
              <label>
                رمز جدید
                <input
                  name="password"
                  type="password"
                  dir="ltr"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                />
              </label>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <Button type="submit" disabled={busy}>
                {busy ? (
                  <LoaderCircle size={16} className="spin" />
                ) : modal === "compose" ? (
                  <Send size={16} />
                ) : (
                  <Check size={16} />
                )}
                {
                  {
                    domain: "افزودن دامنه",
                    mailbox: "ساخت حساب",
                    compose: "ثبت در صف ارسال",
                    key: "ساخت کلید",
                    password: "ذخیره رمز",
                  }[modal]
                }
              </Button>
              <Button secondary disabled={busy} onClick={() => setModal(null)}>
                انصراف
              </Button>
            </div>
          </form>
        </Dialog>
      )}
      {token && (
        <Dialog title="کلید دسترسی آماده است" onClose={() => setToken("")}>
          <div className="modal-form">
            <p>
              این کلید فقط همین یک‌بار نمایش داده می‌شود. آن را در جای امن ذخیره
              کنید.
            </p>
            <code className="secret-token" dir="ltr">
              {token}
            </code>
            <Button
              onClick={() => {
                navigator.clipboard
                  .writeText(token)
                  .then(() => setNotice("کلید کپی شد."))
                  .catch(() => setError("کپی انجام نشد."));
              }}
            >
              <Copy size={16} /> کپی کلید
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
