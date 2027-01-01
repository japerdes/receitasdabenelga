import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowUpRight,
  CheckCircle2,
  Facebook,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  UtensilsCrossed,
  Youtube,
} from 'lucide-react';
import { PAGE_INFO } from '../data/benelgaData';
import type { SiteWhatsAppSettings } from '../utils/catalogStore';
import { trackLeadConversion } from '../utils/analyticsEngine';
import { toThumb } from '../utils/media';
import { buildWhatsAppUrl, hasConfiguredWhatsApp } from '../utils/whatsappHelper';
import { useRecaptcha } from './RecaptchaProvider';

const TOPICS = [
  { id: 'Sugestão de Receita', label: 'Sugestão de Receita', Icon: UtensilsCrossed },
  { id: 'Dúvida Culinária', label: 'Dúvida Culinária', Icon: Sparkles },
  { id: 'Parceria / Evento', label: 'Parceria / Evento', Icon: Star },
  { id: 'Carinho para a Cláudia', label: 'Carinho para a Cláudia', Icon: Heart },
];

const DIRECT_CHANNELS = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    value: PAGE_INFO.phoneDisplay,
    meta: 'Conversa direta',
    href: PAGE_INFO.whatsappUrl,
    external: true,
    accent: 'var(--louro-green)',
    tint: 'color-mix(in srgb, var(--louro-green) 13%, transparent)',
    Icon: Phone,
  },
  {
    id: 'email',
    label: 'Email Oficial',
    value: PAGE_INFO.email,
    meta: 'Dúvidas & parcerias',
    href: `mailto:${PAGE_INFO.email}`,
    external: false,
    accent: 'var(--terracotta)',
    tint: 'color-mix(in srgb, var(--terracotta) 13%, transparent)',
    Icon: Mail,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    value: PAGE_INFO.handle,
    meta: `${PAGE_INFO.followersDisplay} seguidores`,
    href: PAGE_INFO.facebookUrl,
    external: true,
    accent: 'var(--rose)',
    tint: 'color-mix(in srgb, var(--rose) 14%, transparent)',
    Icon: Facebook,
  },
  {
    id: 'youtube',
    label: 'YouTube',
    value: '@receitasdabenelga1',
    meta: 'Receitas passo a passo',
    href: PAGE_INFO.youtubeUrl,
    external: true,
    accent: 'var(--rose-deep)',
    tint: 'color-mix(in srgb, var(--rose-deep) 13%, transparent)',
    Icon: Youtube,
  },
];

const MAX_MESSAGE = 500;
const COOLDOWN_MS = 15000;

interface FooterContactProps {
  whatsapp?: SiteWhatsAppSettings;
  onOpenPrivacy?: () => void;
  onManageCookies?: () => void;
}

export const FooterContact: React.FC<FooterContactProps> = ({
  whatsapp,
  onOpenPrivacy,
  onManageCookies,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { isReady, requestToken } = useRecaptcha();
  const [name, setName] = useState('');
  const [topic, setTopic] = useState(TOPICS[0].id);
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<'whatsapp' | 'messenger' | 'email'>('email');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'verified' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');
  const [lastSubmitAt, setLastSubmitAt] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot.trim() !== '') return;

    const cleanName = name.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setStatus('error');
      setFeedback('Indique o seu nome para a Cláudia saber quem escreve.');
      return;
    }
    if (cleanMessage.length < 8) {
      setStatus('error');
      setFeedback('Escreva uma mensagem ou pedido de receita um pouco mais completo.');
      return;
    }

    const now = Date.now();
    if (now - lastSubmitAt < COOLDOWN_MS) {
      const secs = Math.ceil((COOLDOWN_MS - (now - lastSubmitAt)) / 1000);
      setStatus('error');
      setFeedback(`Aguarde ${secs}s antes de enviar outra mensagem.`);
      return;
    }

    setSubmitting(true);
    setStatus('idle');
    setFeedback('');

    const token = await requestToken('contact_claudia');
    setSubmitting(false);

    if (!token && isReady) {
      setStatus('error');
      setFeedback('Não foi possível validar o envio agora. Tente novamente.');
      return;
    }

    setLastSubmitAt(Date.now());
    setStatus('verified');
    setFeedback('Mensagem pronta com carinho! Clique abaixo para enviar diretamente à Cláudia.');
    trackLeadConversion({ channel: 'form', intent: topic });
  };

  const hasWa = hasConfiguredWhatsApp(whatsapp);
  const composedText = `Olá Cláudia! Sou ${name.trim() || 'um leitor do blogue'} (${topic}):\n\n${message.trim()}`;
  const whatsappSendUrl =
    hasWa && whatsapp
      ? buildWhatsAppUrl(whatsapp, 'custom', { customText: composedText })
      : '';
  const messengerSendUrl = 'https://m.me/receitasdabenelga';
  const mailtoSendUrl = `mailto:${PAGE_INFO.email}?subject=${encodeURIComponent(
    `[Receitas da Benelga] ${topic} — ${name.trim()}`
  )}&body=${encodeURIComponent(composedText)}`;
  const primarySendUrl =
    channel === 'whatsapp' && whatsappSendUrl
      ? whatsappSendUrl
      : channel === 'messenger'
        ? messengerSendUrl
        : mailtoSendUrl;
  const resolvedChannels = DIRECT_CHANNELS.map((ch) => {
    if (ch.id !== 'whatsapp') return ch;
    if (hasWa && whatsapp) {
      return {
        ...ch,
        value: whatsapp.phoneDisplay || ch.value,
        href: buildWhatsAppUrl(whatsapp, 'general'),
      };
    }
    return {
      id: 'messenger',
      label: 'Messenger',
      value: PAGE_INFO.handle,
      meta: 'Mensagem na página',
      href: messengerSendUrl,
      external: true,
      accent: 'var(--louro-green)',
      tint: 'color-mix(in srgb, var(--louro-green) 13%, transparent)',
      Icon: MessageCircle,
    };
  });

  // Signature #7 — Split header + Fanned 4-channel cards + Postcard landing & Seal stamp
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.contact-masthead > div:first-child', {
          x: -28,
          opacity: 0,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.contact-origin-pill', {
          x: 28,
          scale: 0.95,
          opacity: 0,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.channel-card', {
          y: 36,
          rotate: (i: number) => (i - 1.5) * 2.4,
          opacity: 0,
          stagger: 0.08,
          duration: 0.72,
          ease: 'back.out(1.35)',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.contact-channels-grid',
            start: 'top 88%',
            once: true,
          },
        });

        gsap.from('.postcard-shell', {
          y: 42,
          rotate: -1.2,
          scale: 0.97,
          opacity: 0,
          duration: 0.82,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.postcard-shell',
            start: 'top 88%',
            once: true,
          },
        });

        gsap.from('.postcard-stamp', {
          scale: 1.32,
          rotate: -9,
          opacity: 0,
          duration: 0.55,
          delay: 0.2,
          ease: 'back.out(2.2)',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.postcard-shell',
            start: 'top 86%',
            once: true,
          },
        });

        gsap.from('.footer-section .gingham-rule', {
          scaleX: 0,
          transformOrigin: 'center center',
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '.footer-section .gingham-rule',
            start: 'top 95%',
            once: true,
          },
        });
      });
    }, section);

    return () => {
      mm.revert();
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  return (
    <footer id="contacto" className="footer-section" ref={sectionRef}>
      <div className="container">
        {/* 1. Balanced Editorial Contact Masthead */}
        <div className="contact-masthead">
          <div>
            <span className="eyebrow">♥ Fale com a Cozinha ♥</span>
            <h2 className="section-heading">
              Da nossa cozinha em <em>Ourém</em>
              <br />
              para a sua mesa
            </h2>
            <p className="section-lead">
              Tem uma dúvida sobre alguma receita, sugestão de prato tradicional ou pedido de
              parceria? Fale diretamente com <strong>{PAGE_INFO.creator}</strong> através dos
              canais oficiais abaixo.
            </p>
          </div>

          <div className="contact-origin-pill">
            <span className="contact-origin-icon">
              <MapPin size={20} />
            </span>
            <div>
              <small>Localização &amp; Origem</small>
              <strong>Ourém, Portugal</strong>
              <span>{PAGE_INFO.creator} • Raízes em Angola</span>
            </div>
          </div>
        </div>

        {/* 2. Sculpted 4-Column Direct Channel Cards */}
        <div className="contact-channels-grid">
          {resolvedChannels.map(({ id, label, value, meta, href, external, accent, tint, Icon }) => (
            <a
              key={id}
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
              className="channel-card"
              style={
                {
                  '--ch-accent': accent,
                  '--ch-tint': tint,
                } as React.CSSProperties
              }
              onClick={() =>
                trackLeadConversion({
                  channel:
                    id === 'whatsapp' || id === 'email' || id === 'facebook' || id === 'youtube'
                      ? id
                      : 'whatsapp',
                  intent: `footer_channel_${id}`,
                })
              }
            >
              <div className="channel-card-top">
                <span className="channel-card-icon">
                  <Icon size={20} />
                </span>
                <span className="channel-card-arrow" aria-hidden="true">
                  <ArrowUpRight size={16} />
                </span>
              </div>

              <div className="channel-card-body">
                <small className="channel-card-label">{label}</small>
                <strong className="channel-card-value" title={value}>
                  {value}
                </strong>
              </div>

              <span className="channel-card-meta">{meta}</span>
            </a>
          ))}
        </div>

        {/* 3. Editorial 2-Column "Postal da Cozinha" Card */}
        <div className="postcard-shell">
          <aside className="postcard-aside">
            <div className="postcard-stamp">
              <img
                src={toThumb(PAGE_INFO.avatar)}
                alt={PAGE_INFO.creator}
                className="postcard-avatar"
                loading="lazy"
                decoding="async"
              />
              <div>
                <span className="postcard-stamp-kicker">Postal da Cozinha</span>
                <strong className="postcard-stamp-loc">Ourém • Desde 2019</strong>
              </div>
            </div>

            <div className="postcard-photo-wrap">
              <img
                src="images/benelga/claudia-natal.webp"
                alt="Retrato original de Cláudia Marinela com uma travessa de espetadinhas"
                className="postcard-photo-card"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div>
              <h3 className="postcard-title">
                Escreva para o nosso <em>Caderno de Pedidos</em>
              </h3>
              <p className="postcard-copy" style={{ marginTop: '0.65rem' }}>
                Sente saudade de um prato de família ou quer tirar uma dúvida de tempero? A sua
                mensagem chega com carinho à mesa da Cláudia.
              </p>
            </div>

            <blockquote className="postcard-quote script-note">
              “Façam em casa, experimentem, e não se esqueçam de me contar o que acharam nos comentários!”
            </blockquote>

            <div className="postcard-trust">
              <span className="security-status-pill">
                <ShieldCheck size={13} />
                <span>Protegido por reCAPTCHA</span>
              </span>
            </div>
          </aside>

          <form onSubmit={handleSubmit} className="postcard-form" noValidate>
            {/* Invisible anti-bot honeypot kept silently under the hood */}
            <input
              type="text"
              name="website_hp"
              tabIndex={-1}
              autoComplete="off"
              className="hp-trap"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              aria-hidden="true"
            />

            <div className="form-field">
              <span>Sobre o que quer conversar?</span>
              <div className="topic-pill-group" role="radiogroup" aria-label="Assunto da mensagem">
                {TOPICS.map(({ id, label, Icon }) => {
                  const active = topic === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`topic-pill ${active ? 'active' : ''}`}
                      onClick={() => setTopic(id)}
                    >
                      <span className="topic-pill-icon">
                        <Icon size={15} />
                      </span>
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="form-field">
              <span>O seu nome</span>
              <div className="input-with-icon">
                <User size={16} className="input-lead-icon" />
                <input
                  type="text"
                  placeholder="Ex: Maria Silva"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  required
                />
              </div>
            </label>

            <div className="form-field">
              <div className="textarea-label-row">
                <label htmlFor="benelga-msg">A sua mensagem</label>
                <span className="char-counter">
                  {message.length} / {MAX_MESSAGE}
                </span>
              </div>
              <textarea
                id="benelga-msg"
                rows={4}
                className="postcard-textarea"
                placeholder="Conte que receita da Cláudia gostaria de ver aqui no blogue..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_MESSAGE}
                required
              />
            </div>

            <div className="postcard-submit-row">
              <div className="channel-switch" role="group" aria-label="Canal de envio preferido">
                {hasWa ? (
                  <button
                    type="button"
                    className={`channel-btn ${channel === 'whatsapp' ? 'active' : ''}`}
                    onClick={() => setChannel('whatsapp')}
                  >
                    <Phone size={14} />
                    <span>WhatsApp</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`channel-btn ${channel === 'messenger' ? 'active' : ''}`}
                    onClick={() => setChannel('messenger')}
                  >
                    <MessageCircle size={14} />
                    <span>Messenger</span>
                  </button>
                )}
                <button
                  type="button"
                  className={`channel-btn ${channel === 'email' ? 'active' : ''}`}
                  onClick={() => setChannel('email')}
                >
                  <Mail size={14} />
                  <span>Email</span>
                </button>
              </div>

              <button
                type="submit"
                className="btn-primary postcard-submit-btn"
                disabled={submitting}
              >
                <Send size={15} />
                <span>{submitting ? 'A preparar…' : 'Enviar Mensagem à Cláudia'}</span>
              </button>
            </div>

            {feedback && (
              <div
                className={`form-feedback ${status === 'verified' ? 'is-ok' : 'is-err'}`}
                role="status"
              >
                <div className="form-feedback-msg">
                  {status === 'verified' ? <CheckCircle2 size={17} /> : <ShieldCheck size={17} />}
                  <span>{feedback}</span>
                </div>
                {status === 'verified' && (
                  <a
                    href={primarySendUrl}
                    target={channel === 'email' ? undefined : '_blank'}
                    rel={channel === 'email' ? undefined : 'noreferrer'}
                    className="btn-primary form-send-now"
                    onClick={() => {
                      if (channel === 'messenger') {
                        void navigator.clipboard?.writeText(composedText).catch(() => undefined);
                      }
                      trackLeadConversion({
                        channel:
                          channel === 'whatsapp'
                            ? 'whatsapp'
                            : channel === 'messenger'
                              ? 'facebook'
                              : 'email',
                        intent: `postal_${topic}`,
                      });
                    }}
                  >
                    {channel === 'whatsapp' ? (
                      <Phone size={14} />
                    ) : channel === 'messenger' ? (
                      <MessageCircle size={14} />
                    ) : (
                      <Mail size={14} />
                    )}
                    <span>
                      Abrir{' '}
                      {channel === 'whatsapp'
                        ? 'WhatsApp'
                        : channel === 'messenger'
                          ? 'Messenger'
                          : 'Email'}
                    </span>
                  </a>
                )}
              </div>
            )}

            <p className="recaptcha-legal-note">
              Protegido por reCAPTCHA • Aplicam-se a{' '}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
                Privacidade
              </a>{' '}
              e os{' '}
              <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">
                Termos
              </a>{' '}
              da Google.
            </p>
          </form>
        </div>

        <div className="gingham-rule" style={{ marginTop: '2.5rem', borderRadius: '999px' }} />

        <div className="footer-bottom">
          <div>
            <strong>{PAGE_INFO.name}</strong> • Criado com amor por {PAGE_INFO.creator} • Fundado
            a {PAGE_INFO.founded}.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <a
              href="./privacidade.html"
              className="footer-link-btn"
              onClick={(e) => {
                if (onOpenPrivacy) {
                  e.preventDefault();
                  onOpenPrivacy();
                }
              }}
            >
              Privacidade &amp; Cookies
            </a>
            {onManageCookies && (
              <button
                type="button"
                className="footer-link-btn"
                onClick={onManageCookies}
              >
                Gerir Cookies
              </button>
            )}
            <span className="footer-shield-pill">
              <ShieldCheck size={13} /> Proteção reCAPTCHA
            </span>
            <span>
              Domínio: <strong>{PAGE_INFO.legacyDomain}</strong> • © {new Date().getFullYear()}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
