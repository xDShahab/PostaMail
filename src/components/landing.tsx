"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpLeft,
  Check,
  CheckCheck,
  Code2,
  Copy,
  Database,
  ExternalLink,
  FileJson2,
  GitBranch,
  Globe2,
  Inbox,
  KeyRound,
  Layers3,
  Mail,
  Menu,
  Plus,
  Search,
  Send,
  Server,
  ShieldCheck,
  Terminal,
  X,
} from "lucide-react";
import Brand, { BrandMark } from "./brand";
import "./landing.css";
function Github({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.12.68-3.78-1.32-3.78-1.32-.51-1.29-1.24-1.63-1.24-1.63-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.49-.28-5.1-1.24-5.1-5.54 0-1.22.43-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.31-2.62 5.26-5.12 5.54.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
    </svg>
  );
}
const repo = "https://github.com/xDShahab/PostaMail-Web-App";
const dashboardUrl = process.env.NEXT_PUBLIC_DASHBOARD_URL || "/app";
const installation =
  "git clone https://github.com/xDShahab/PostaMail-Web-App.git\ncd PostaMail-Web-App\nnpm ci\ncp .env.example .env.local\nnpm run setup\nnpm run dev\n# در ترمینال دوم\nnpm run mail";
const apiExample = `POST /api/v1/messages\nAuthorization: Bearer YOUR_API_KEY\nIdempotency-Key: login-482193\n\n{\n  "from": "hello@your-domain.com",\n  "to": ["user@example.com"],\n  "subject": "Your login code",\n  "text": "Your code is 482193",\n  "expiresInMinutes": 5\n}`;
const features = [
  {
    icon: Globe2,
    title: "چند دامنه. یک فضای کار.",
    text: "دامنه‌ها و زیردامنه‌ها را اضافه کنید؛ رکوردهای لازم و کلید اختصاصی DKIM را از همان پنل بگیرید.",
    className: "domains-feature",
  },
  {
    icon: Inbox,
    title: "صندوقی برای کارهای واقعی",
    text: "دریافت، جست‌وجو، خواندن HTML، پیوست و پاسخ‌دادن؛ با صندوق‌های مستقل برای هر آدرس.",
    className: "inbox-feature",
  },
  {
    icon: Code2,
    title: "از کد تا صندوق ورودی",
    text: "ایمیل ورود، اعلان و پیام‌های سایت را با SMTP امن یا API و کلید محدود به دامنه بفرستید.",
    className: "api-feature",
  },
  {
    icon: FileJson2,
    title: "داده‌ها، پیش خودتان",
    text: "کاربران، پیام‌ها، پیوست‌ها و صف ارسال در فایل‌های JSON روی زیرساخت خودتان نگهداری می‌شوند.",
    className: "json-feature",
  },
  {
    icon: ShieldCheck,
    title: "هویت مشخص برای هر پیام",
    text: "امضای DKIM، بررسی SPF و DMARC ورودی، TLS و کنترل فرستنده در اتصال SMTP.",
    className: "security-feature",
  },
  {
    icon: GitBranch,
    title: "متن‌باز، قابل بررسی",
    text: "کد، مستندات و تست‌ها در دسترس‌اند. نصب شما به حساب یا کنترل‌پنل مرکزی PostaMail وابسته نیست.",
    className: "open-feature",
  },
];
const faqs = [
  {
    q: "برای اجرا به چه چیزهایی نیاز دارم؟",
    a: "یک سرور لینوکسی با Node.js، IP ثابت، فضای ذخیره‌سازی و دامنه‌ای که DNS آن را مدیریت می‌کنید. برای دریافت عمومی پورت ۲۵ و برای ارسال کاربران پورت‌های ۵۸۷ یا ۴۶۵ را آماده کنید. PTR را شرکت میزبان IP تنظیم می‌کند.",
  },
  {
    q: "آیا SQL، Redis یا سرویس ابری لازم است؟",
    a: "داده‌های اختصاصی برنامه و هسته ایمیل در JSON ذخیره می‌شوند. برای کارکرد اصلی SQL و Redis لازم نیست و ارسال می‌تواند مستقیم باشد. اتصال به SMTP Relay هم به‌صورت اختیاری پشتیبانی می‌شود.",
  },
  {
    q: "می‌توانم از دامنه‌ای که پشت CDN است استفاده کنم؟",
    a: "بله. سایت می‌تواند پشت CDN بماند؛ رکورد میزبان ایمیل باید اتصال مستقیم به سرور داشته باشد. مقصد MX را به میزبان SMTP تنظیم کنید و پروکسی HTTP/CDN آن میزبان را خاموش بگذارید.",
  },
  {
    q: "آیا ورود پیام‌ها به Inbox تضمین می‌شود؟",
    a: "تحویل به تنظیمات DNS، PTR، اعتبار IP و دامنه و سیاست گیرنده وابسته است. گزارش ارسال، پذیرش سرور مقصد را نشان می‌دهد. پذیرش SMTP با ورود قطعی به Inbox تفاوت دارد.",
  },
  {
    q: "نسخه فعلی چه محدودیت‌هایی دارد؟",
    a: "پروژه در مرحله توسعه فعال است. IMAP و POP3، ضداسپم پیشرفته، قالب‌ساز و وب‌هوک تحویل هنوز پیاده‌سازی نشده‌اند. نسخه فعلی برای نصب‌های کوچک روی یک سرور طراحی شده است.",
  },
  {
    q: "مجوز پروژه چیست و چطور مشارکت کنم؟",
    a: "PostaMail با مجوز AGPL-3.0-only منتشر شده است. مخزن GitHub شامل راهنمای نصب، معماری، تست‌ها و راهنمای مشارکت است؛ می‌توانید مسئله ثبت کنید یا Pull Request بفرستید.",
  },
];
function Demo() {
  const [tab, setTab] = useState("inbox");
  return (
    <div className="product-demo">
      <div className="demo-chrome">
        <span className="window-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="demo-address">
          <ShieldCheck size={12} /> app.your-server.local
        </span>
        <span className="demo-live">
          <span />
          نمونه تعاملی
        </span>
      </div>
      <div className="demo-layout">
        <aside className="demo-sidebar">
          <BrandMark size={32} />
          <span className="demo-workspace">فضای کار شما</span>
          {[
            { id: "inbox", label: "صندوق ورودی", icon: Inbox },
            { id: "domains", label: "دامنه‌ها", icon: Globe2 },
            { id: "api", label: "API و ارسال", icon: Code2 },
          ].map((n) => (
            <button
              key={n.id}
              className={tab === n.id ? "active" : ""}
              onClick={() => setTab(n.id)}
            >
              <n.icon size={16} />
              <span>{n.label}</span>
              {tab === n.id && <i />}
            </button>
          ))}
          <span className="demo-sidebar-bottom">
            <FileJson2 size={15} /> On your infrastructure
          </span>
        </aside>
        <div className="demo-content" key={tab}>
          <div className="demo-toolbar">
            <span>
              {tab === "inbox"
                ? "صندوق ورودی"
                : tab === "domains"
                  ? "دامنه‌های شما"
                  : "ارسال از API"}
            </span>
            <div>
              <Search size={14} />
              <span className="demo-avatar">ش</span>
            </div>
          </div>
          {tab === "inbox" ? (
            <>
              <div className="demo-inbox-top">
                <div>
                  <small>YOUR WORKSPACE, CONNECTED</small>
                  <h3>ارتباط‌ها از اینجا شروع می‌شوند.</h3>
                </div>
                <span className="demo-compose">
                  <Plus size={13} /> نوشتن ایمیل
                </span>
              </div>
              <div className="demo-mails">
                {[
                  {
                    sender: "تیم پروژه",
                    email: "team@your-domain.com",
                    subject: "همه‌چیز برای شروع آماده است",
                    text: "دامنه تأیید شد؛ اولین ارتباط را بسازید.",
                    tone: "blue",
                    icon: Mail,
                  },
                  {
                    sender: "فضای کار شما",
                    email: "hello@your-domain.com",
                    subject: "خوش آمدید به فضای شخصی‌تان",
                    text: "یک صندوق مرتب برای ارتباط‌های روزانه.",
                    tone: "cyan",
                    icon: Inbox,
                  },
                  {
                    sender: "برنامه شما",
                    email: "notify@your-domain.com",
                    subject: "پیام آزمایشی از API",
                    text: "درخواست پذیرفته شد و در صف قرار گرفت.",
                    tone: "violet",
                    icon: Code2,
                  },
                ].map((m, i) => (
                  <div className="demo-mail" key={m.email}>
                    <span className={`demo-mail-icon ${m.tone}`}>
                      <m.icon size={18} />
                    </span>
                    <div>
                      <b>{m.sender}</b>
                      <small dir="ltr">{m.email}</small>
                    </div>
                    <div className="demo-mail-body">
                      <b>{m.subject}</b>
                      <span>{m.text}</span>
                    </div>
                    <span className="demo-mail-time">
                      {i === 0 ? "همین حالا" : "نمونه"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="demo-delivery">
                <span>
                  <span className="signal-dot" /> مسیر ارسال نمونه
                </span>
                <span>
                  API <i /> Queue <i /> SMTP <i /> Mailbox
                </span>
                <CheckCheck size={17} />
              </div>
            </>
          ) : tab === "domains" ? (
            <div className="demo-domains">
              <div className="demo-section-title">
                <h3>یک آدرس برای هر ایده.</h3>
                <span>نمونه تنظیمات</span>
              </div>
              {["your-domain.com", "studio.example.com"].map((d) => (
                <div className="demo-domain" key={d}>
                  <Globe2 size={24} />
                  <div>
                    <b>{d}</b>
                    <p>MX · SPF · DKIM · DMARC</p>
                  </div>
                  <span>
                    <Check size={12} /> DNS نمونه
                  </span>
                </div>
              ))}
              <p className="demo-footnote">
                داده‌های این پیش‌نمایش، نمونه‌اند و به صندوق‌های واقعی متصل
                نیستند.
              </p>
            </div>
          ) : (
            <div className="demo-api">
              <div>
                <span className="demo-method">POST</span>
                <code>/api/v1/messages</code>
                <span className="demo-response">202 Accepted</span>
              </div>
              <pre>{`{\n  "from": "hello@your-domain.com",\n  "to": ["user@example.com"],\n  "subject": "Your login code",\n  "text": "Your code is 482193"\n}`}</pre>
              <div className="demo-api-note">
                <KeyRound size={15} /> کلید مجزا برای هر برنامه؛ محدود به دامنه
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
export default function Landing() {
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    root.current
      ?.querySelectorAll("[data-reveal]")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  async function copyInstall() {
    try {
      await navigator.clipboard.writeText(installation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="landing" ref={root}>
      <a href="#main" className="skip-link">
        رفتن به محتوای اصلی
      </a>
      <header className="landing-header">
        <div className="landing-nav">
          <Brand />
          <nav className={menu ? "open" : ""} aria-label="بخش‌های معرفی">
            {[
              { id: "features", label: "امکانات" },
              { id: "workflow", label: "چطور کار می‌کند؟" },
              { id: "developers", label: "برای توسعه‌دهنده‌ها" },
              { id: "install", label: "نصب و اجرا" },
            ].map((n) => (
              <a href={`#${n.id}`} key={n.id} onClick={() => setMenu(false)}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="landing-nav-actions">
            <a
              href={repo}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="مخزن GitHub"
              className="github-button"
            >
              <Github size={20} />
            </a>
            <Link href={dashboardUrl} className="nav-login">
              ورود به پنل <ArrowUpLeft size={16} />
            </Link>
            <button
              className="landing-menu-button"
              aria-label={menu ? "بستن منو" : "باز کردن منو"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main">
        <section className="landing-hero">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-signal signal-one" aria-hidden="true" />
          <div className="hero-signal signal-two" aria-hidden="true" />
          <div className="hero-content">
            <a
              className="release-chip"
              href={repo}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="signal-dot" /> متن‌باز و قابل میزبانی شخصی{" "}
              <span className="chip-divider" />
              <span dir="ltr">JSON edition</span>
              <ArrowUpLeft size={13} />
            </a>
            <h1>
              ایمیل‌های شما.
              <br />
              <span>زیرساختِ خودتان.</span>
            </h1>
            <p className="hero-description">
              یک خانه برای تمام دامنه‌ها، صندوق‌ها و پیام‌های شما.
              <br />
              با PostaMail، دریافت و ارسال ایمیل را روی سرور خودتان مدیریت کنید.
            </p>
            <div className="hero-actions">
              <Link href={dashboardUrl} className="landing-button primary">
                ورود به فضای ایمیل <ArrowLeft size={18} />
              </Link>
              <a href="#install" className="landing-button secondary">
                <Terminal size={18} /> روی سرور خودم نصب می‌کنم
              </a>
            </div>
            <div className="hero-principles">
              <span>
                <Check size={13} /> کد قابل بررسی
              </span>
              <span>
                <Check size={13} /> داده‌های روی سرور شما
              </span>
              <span>
                <Check size={13} /> بدون حساب مرکزی اجباری
              </span>
            </div>
          </div>
          <div className="hero-product-wrap" data-reveal>
            <div className="product-caption">
              <span>
                <span className="signal-dot" /> YOUR PERSONAL MAILSPACE
              </span>
              <span>طراحی‌شده برای اداره‌کردن، نه درگیرشدن.</span>
            </div>
            <Demo />
            <div className="product-float float-domain">
              <span className="float-icon">
                <Globe2 size={18} />
              </span>
              <div>
                <b>دامنه شما، هویت شما</b>
                <small>آدرس اختصاصی برای هر پروژه</small>
              </div>
              <Check size={16} />
            </div>
            <div className="product-float float-json">
              <FileJson2 size={21} />
              <span>
                Stored on your server<small>JSON · SMTP · API</small>
              </span>
            </div>
          </div>
        </section>
        <div className="protocol-strip">
          <span>یک فضای مشترک برای</span>
          {[
            { icon: Inbox, label: "Webmail" },
            { icon: Send, label: "SMTP + TLS" },
            { icon: Code2, label: "Sending API" },
            { icon: ShieldCheck, label: "DKIM / SPF / DMARC" },
            { icon: FileJson2, label: "JSON storage" },
          ].map((p) => (
            <span key={p.label}>
              <p.icon size={18} />
              <b>{p.label}</b>
            </span>
          ))}
        </div>
        <section className="landing-section features-section" id="features">
          <div className="section-heading" data-reveal>
            <span className="section-kicker">EVERYTHING, IN YOUR SPACE</span>
            <h2>
              از اولین دامنه،
              <br />
              <span>تا آخرین پیام.</span>
            </h2>
            <p>
              ابزارهایی که برای ساخت و اداره فضای ایمیل‌تان نیاز دارید؛
              <br />
              در یک پنل روشن، مرتب و یکپارچه.
            </p>
          </div>
          <div className="feature-grid">
            {features.map((f, i) => (
              <article
                className={`feature-card ${f.className}`}
                key={f.title}
                data-reveal
                style={
                  {
                    "--reveal-delay": `${(i % 3) * 70}ms`,
                  } as React.CSSProperties
                }
              >
                <span className="feature-icon">
                  <f.icon size={25} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
                {i === 0 ? (
                  <div className="feature-domain-samples">
                    <span>
                      <Globe2 size={13} /> studio.example.com{" "}
                      <Check size={12} />
                    </span>
                    <span>
                      <Globe2 size={13} /> your-domain.com <Check size={12} />
                    </span>
                  </div>
                ) : i === 2 ? (
                  <div className="feature-code-label">
                    <span>POST</span>
                    <code>/api/v1/messages</code>
                    <span className="code-status">202</span>
                  </div>
                ) : i === 3 ? (
                  <div className="feature-json-files">
                    <span>
                      <FileJson2 size={14} /> database.json
                    </span>
                    <span className="signal-dot" />
                  </div>
                ) : null}
                <span className="feature-corner">
                  <ArrowUpLeft size={17} />
                </span>
              </article>
            ))}
          </div>
        </section>
        <section className="ownership-section" data-reveal>
          <div className="ownership-copy">
            <span className="section-kicker">BUILT TO BE YOURS</span>
            <h2>مالک ارتباط‌هایتان باشید.</h2>
            <p>
              PostaMail روی زیرساخت شما اجرا می‌شود. حساب‌ها، کلیدها، صندوق‌ها و
              پیام‌ها در فضای شخصی همان نصب باقی می‌مانند؛ با کدی که می‌توانید
              بخوانید، تغییر دهید و توسعه دهید.
            </p>
            <a
              href={`${repo}/blob/main/docs/ARCHITECTURE.md`}
              target="_blank"
              rel="noopener noreferrer"
            >
              معماری پروژه را ببینید <ArrowLeft size={17} />
            </a>
          </div>
          <div
            className="ownership-visual"
            aria-label="برنامه‌ها به سرور و صندوق شما متصل می‌شوند"
          >
            <div className="ownership-node own-app">
              <Code2 size={24} />
              <span>برنامه شما</span>
            </div>
            <div className="ownership-path">
              <i />
              <i />
            </div>
            <div className="ownership-core">
              <BrandMark size={67} />
              <b>PostaMail</b>
              <small>YOUR SERVER</small>
            </div>
            <div className="ownership-path">
              <i />
              <i />
            </div>
            <div className="ownership-node own-mail">
              <Inbox size={24} />
              <span>صندوق شما</span>
            </div>
            <span className="ownership-label">
              <Database size={13} /> JSON-backed mail workspace
            </span>
          </div>
        </section>
        <section className="landing-section workflow-section" id="workflow">
          <div className="section-heading centered" data-reveal>
            <span className="section-kicker">FROM DOMAIN TO DELIVERY</span>
            <h2>
              یک مسیر روشن برای <span>شروع.</span>
            </h2>
            <p>تنظیمات فنی در جای درست؛ مسیر کار، ساده و مشخص.</p>
          </div>
          <div className="workflow-grid">
            {[
              {
                icon: Server,
                title: "روی سرورتان اجرا کنید",
                text: "پروژه را دریافت و حساب مدیر را ایجاد کنید. پنل و سرویس ایمیل، دو فرایند مستقل دارند.",
              },
              {
                icon: Globe2,
                title: "دامنه را متصل کنید",
                text: "رکوردهای MX، SPF، DKIM و DMARC را از پنل بگیرید و وضعیت DNS را بررسی کنید.",
              },
              {
                icon: Mail,
                title: "صندوق بسازید و شروع کنید",
                text: "آدرس اختصاصی بسازید، پیام دریافت کنید و ارسال را از پنل، SMTP یا API انجام دهید.",
              },
            ].map((step, i) => (
              <article key={step.title} data-reveal>
                <div className="workflow-top">
                  <span className="workflow-number">0{i + 1}</span>
                  <step.icon size={24} />
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="developer-section" id="developers" data-reveal>
          <div className="developer-copy">
            <span className="section-kicker">MADE FOR BUILDERS</span>
            <h2>
              کدتان پیام را می‌سازد.
              <br />
              <span>PostaMail مسیرش را.</span>
            </h2>
            <p>
              از کد ورود تا اعلان‌های محصول، ارسال را با یک درخواست به برنامه
              متصل کنید و وضعیت پردازش آن را دنبال کنید.
            </p>
            <ul>
              {[
                "کلید API محدود به دامنه",
                "جلوگیری از ثبت تکراری با Idempotency-Key",
                "صف پایدار، تلاش مجدد و زمان انقضا",
                "ارسال متن ساده و HTML",
              ].map((t) => (
                <li key={t}>
                  <Check size={16} />
                  {t}
                </li>
              ))}
            </ul>
            <Link href={dashboardUrl} className="landing-button primary">
              ساخت کلید در پنل <KeyRound size={17} />
            </Link>
          </div>
          <div className="developer-code">
            <div className="code-window-header">
              <span className="window-dots">
                <i />
                <i />
                <i />
              </span>
              <span>send-message.http</span>
              <span className="code-language">HTTP</span>
            </div>
            <pre>{apiExample}</pre>
            <div className="code-response">
              <span className="signal-dot" />
              <span>202 Accepted</span>
              <code>{'{ "id": "message-id", "status": "queued" }'}</code>
            </div>
          </div>
        </section>
        <section className="landing-section install-section" id="install">
          <div className="install-copy" data-reveal>
            <span className="section-kicker">CLONE. CONFIGURE. CONNECT.</span>
            <h2>
              سرور شما،
              <br />
              <span>نقطه شروع است.</span>
            </h2>
            <p>
              نصب مستقلی بسازید که کنترلش با خودتان است. راهنمای مخزن، از اجرای
              محلی تا آماده‌سازی سرویس لینوکس را پوشش می‌دهد.
            </p>
            <div className="install-requirements">
              <span>
                <Server size={15} /> Node.js
              </span>
              <span>
                <Globe2 size={15} /> دامنه و DNS
              </span>
              <span>
                <ShieldCheck size={15} /> IP ثابت و TLS
              </span>
            </div>
            <a
              href={`${repo}#run-locally`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-button"
            >
              راهنمای کامل نصب <ExternalLink size={15} />
            </a>
          </div>
          <div className="install-terminal" data-reveal>
            <div className="install-terminal-header">
              <span>
                <Terminal size={17} /> راه‌اندازی محلی
              </span>
              <button
                onClick={() => void copyInstall()}
                aria-label="کپی دستورات نصب"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
                {copied ? "کپی شد" : "کپی"}
              </button>
            </div>
            <pre>{installation}</pre>
            <div className="install-terminal-note">
              <span className="signal-dot" /> نصب عمومی به تنظیم DNS، پورت‌ها،
              TLS و PTR نیاز دارد.
            </div>
          </div>
        </section>
        <section className="project-status" data-reveal>
          <span className="status-symbol">
            <Layers3 size={27} />
          </span>
          <div>
            <span className="section-kicker">OPEN SOURCE. IN PROGRESS.</span>
            <h3>شفاف درباره چیزی که ساخته‌ایم.</h3>
            <p>
              وب‌میل، چند دامنه، SMTP امن و API در نسخه فعلی وجود دارند. پروژه
              در توسعه فعال است؛ پیش از استفاده عمومی، محدودیت‌های امنیتی و
              عملیاتی را در مستندات بخوانید.
            </p>
          </div>
          <a
            href={`${repo}/blob/main/SECURITY.md`}
            target="_blank"
            rel="noopener noreferrer"
          >
            وضعیت و محدودیت‌ها <ArrowUpLeft size={17} />
          </a>
        </section>
        <section className="landing-section faq-section" id="faq">
          <div className="section-heading" data-reveal>
            <span className="section-kicker">A FEW THINGS TO KNOW</span>
            <h2>
              قبل از شروع،
              <br />
              <span>این‌ها را بدانید.</span>
            </h2>
            <p>پاسخ چند سؤال رایج درباره میزبانی ایمیل با PostaMail.</p>
            <a
              href={`${repo}/issues`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-button"
            >
              سؤال دیگری دارید؟ <ArrowUpLeft size={15} />
            </a>
          </div>
          <div className="faq-list" data-reveal>
            {faqs.map((f, i) => (
              <div
                className={`faq-item ${activeFaq === i ? "open" : ""}`}
                key={f.q}
              >
                <button
                  aria-expanded={activeFaq === i}
                  aria-controls={`faq-answer-${i}`}
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                >
                  {f.q}
                  <Plus size={19} />
                </button>
                <div
                  className="faq-answer"
                  id={`faq-answer-${i}`}
                  hidden={activeFaq !== i}
                >
                  <p>{f.a}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="landing-cta" data-reveal>
          <div className="cta-grid" aria-hidden="true" />
          <BrandMark size={75} />
          <span className="section-kicker">YOUR NEXT MESSAGE STARTS HERE</span>
          <h2>به فضای خودتان خوش آمدید.</h2>
          <p>اولین دامنه را متصل کنید و اولین ارتباط را بسازید.</p>
          <div className="hero-actions">
            <Link href={dashboardUrl} className="landing-button primary">
              باز کردن پنل <ArrowLeft size={18} />
            </Link>
            <a
              href={repo}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-button secondary"
            >
              <Github size={18} /> دریافت کد پروژه
            </a>
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="landing-footer-top">
          <div>
            <Brand />
            <p>
              ایمیل شما. زیرساخت شما.
              <br />
              ساخته‌شده برای میزبانی شخصی و توسعه آزاد.
            </p>
          </div>
          <div>
            <span>پروژه</span>
            <a href="#features">امکانات</a>
            <a href="#install">نصب و اجرا</a>
            <a href="#faq">سؤالات رایج</a>
          </div>
          <div>
            <span>توسعه‌دهندگان</span>
            <a href={repo} target="_blank" rel="noopener noreferrer">
              GitHub <ArrowUpLeft size={12} />
            </a>
            <a
              href={`${repo}/blob/main/README.md`}
              target="_blank"
              rel="noopener noreferrer"
            >
              مستندات
            </a>
            <a
              href={`${repo}/blob/main/CONTRIBUTING.md`}
              target="_blank"
              rel="noopener noreferrer"
            >
              مشارکت در توسعه
            </a>
          </div>
          <div className="footer-source">
            <span className="source-badge">
              <GitBranch size={16} /> Open source
            </span>
            <p>
              بدون وابستگی اجباری
              <br />
              به سرویس مرکزی PostaMail.
            </p>
          </div>
        </div>
        <div className="landing-footer-bottom">
          <span dir="ltr">
            © {new Date().getFullYear()} PostaMail · AGPL-3.0-only
          </span>
          <span>
            ساخته‌شده برای پیام‌هایی که اهمیت دارند. <Mail size={14} />
          </span>
        </div>
      </footer>
    </div>
  );
}
