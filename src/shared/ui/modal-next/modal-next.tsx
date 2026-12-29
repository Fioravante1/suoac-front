"use client";

import { type ReactNode, type RefObject, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import {
  LayerDepthProvider,
  containTabKey,
  getFocusedElement,
  lockDocumentScroll,
  registerLayer,
  useIsClient,
  useLayerDepth,
} from "@/shared/lib";

import styles from "./modal-next.module.css";

/**
 * Como o modal se apresenta abaixo do desktop (`SUOAC Dashboard Mobile.dc.html`):
 *
 * - `sheet`: no celular sobe da borda inferior da tela, com alca; no tablet vira
 *   modal central de 540px. E o padrao de detalhes e acoes do painel.
 * - `wide`: no celular ocupa a tela inteira; no tablet vira modal central de 620px
 *   que acompanha a altura do conteudo ate 90vh. Para formularios e fluxos como
 *   Meu perfil, Alterar senha e Novo evento.
 * - `full`: ocupa a tela inteira nas tres larguras, com a cor da pagina e sem fundo escurecido,
 *   como o embarque do onibus. O conteudo e quem rola.
 *
 * No desktop do painel (a partir de 1280px) `sheet` e `wide` viram o modal central do
 * `SUOAC Dashboard v3.dc.html`: cresce com o conteudo, e quem rola e o fundo.
 *
 * O que muda de modal para modal no desenho vem de quem usa, por variaveis
 * declaradas na classe passada em `className`:
 *
 * - `--modal-next-width`: largura no desktop (480 a 1040px no desenho; padrao 540px);
 * - `--modal-next-tablet-width`: largura do sheet no tablet (padrao 540px);
 * - `--modal-next-radius`: raio no desktop (padrao `--suoac-radius-modal`);
 * - `--modal-next-sheet-max-height`: altura maxima do sheet no celular (padrao 92dvh);
 * - `--modal-next-enter`: entrada do `wide` no celular (padrao o sheet; a busca
 *   usa `--suoac-animation-modal-wide-in`).
 *
 * Variavel, e nao propriedade direta, porque uma regra da classe de quem usa
 * empata em especificidade com as deste modulo, e vence quem o bundler puser por
 * ultimo.
 */
export type ModalNextVariant = "sheet" | "wide" | "full";

/**
 * Estrutura interna do painel:
 *
 * - `default`: titulo, corpo e rodape fixos (o que todo modal do painel usa).
 * - `none`: sem cabecalho, corpo nem rodape; quem usa desenha o painel inteiro, como os modais
 *   de duas colunas do `v3` (formulario de evento, 1040px). Portal, scrim, trava de rolagem,
 *   armadilha de foco, `Esc` e retorno de foco continuam valendo, e `title` vira o `aria-label`
 *   do dialogo. Em `none`, o conteudo e filho direto de um painel flex de altura limitada no
 *   celular e no tablet: ele mesmo rola.
 */
export type ModalNextChrome = "default" | "none";

type ModalNextProps = Readonly<{
  open: boolean;
  onClose: () => void;
  title: string;
  /** Linha de apoio abaixo do titulo, com reticencias quando nao cabe. */
  subtitle?: string;
  /** Icone do cabecalho, ao lado do titulo, numa peca de 44x44px. */
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  variant?: ModalNextVariant;
  chrome?: ModalNextChrome;
  className?: string;
  /**
   * Para onde o foco volta ao fechar. Sem ele, volta a quem tinha o foco quando o
   * modal abriu — o que nao serve quando quem abriu some junto, como um item de menu.
   */
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

const VARIANT_CLASS: Record<ModalNextVariant, string> = {
  sheet: styles.sheet,
  wide: styles.wide,
  full: styles.full,
};

export function ModalNext({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  variant = "sheet",
  chrome = "default",
  className,
  returnFocusRef,
}: ModalNextProps) {
  const isClient = useIsClient();
  // Quantas camadas envolvem este modal: decide qual e o de cima na pilha, e e o que deixa um menu
  // aberto aqui dentro saber que esta sobre um modal.
  const depth = useLayerDepth();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [opener, setOpener] = useState<HTMLElement | null>(() => (open ? getFocusedElement() : null));
  const [wasOpen, setWasOpen] = useState(open);

  // Quem abriu e guardado ainda na renderizacao: um campo com `autoFocus` dentro
  // do modal toma o foco na montagem, antes de qualquer efeito rodar.
  const isOpening = open && !wasOpen;

  if (open !== wasOpen) setWasOpen(open);
  if (isOpening) setOpener(getFocusedElement());

  const close = useEffectEvent(onClose);
  const resolveReturnTarget = useEffectEvent(() => returnFocusRef?.current ?? opener);

  useEffect(() => {
    if (!open) return;

    return lockDocumentScroll();
  }, [open]);

  // Teclado ouvido no `document`, e nao no painel: o foco cai no `<body>` quando o
  // botao focado fica desabilitado ou some, e o `Esc` e o `Tab` precisam continuar
  // valendo. A pilha de camadas faz so o modal de cima reagir.
  useEffect(() => {
    const panel = panelRef.current;

    if (!open || !panel) return;

    const layer = registerLayer(depth);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!layer.isTopmost() || event.defaultPrevented || event.isComposing) return;

      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      containTabKey(event, panel);
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      layer.release();
    };
  }, [open, isClient, depth]);

  useEffect(() => {
    const panel = panelRef.current;

    if (!open || !panel) return;

    const returnTarget = resolveReturnTarget();

    // Respeita o `autoFocus` de quem usa; sem ele, o foco vai para o painel, e o
    // leitor de tela anuncia o titulo.
    if (!panel.contains(document.activeElement)) panel.focus();

    return () => {
      // No StrictMode, o React desmonta e remonta o efeito sem tirar o painel da
      // tela; devolver o foco ali roubaria o do campo com `autoFocus`. Por isso o
      // foco so volta depois que o painel saiu de fato do documento.
      queueMicrotask(() => {
        if (panel.isConnected || !returnTarget?.isConnected) return;
        // Outra camada tomou o foco, como o formulário que abre no mesmo clique que fecha o
        // sheet: devolver o foco ao gatilho o levaria para trás do fundo escurecido dela.
        if (document.activeElement?.closest('[aria-modal="true"]')) return;

        returnTarget.focus();
      });
    };
  }, [open, isClient]);

  if (!open || !isClient) return null;

  const isChromeless = chrome === "none";
  const hasHandle = variant === "sheet" && !isChromeless;
  // Sem icone nem subtitulo o cabecalho e so o titulo, como sempre foi.
  const hasHeading = Boolean(icon) || Boolean(subtitle);
  const titleElement = (
    <h2 id={titleId} className={styles.title}>
      {title}
    </h2>
  );

  return createPortal(
    <div className={styles.root} data-variant={variant}>
      <div className={styles.scrim} aria-hidden="true" onClick={onClose} />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={isChromeless ? title : undefined}
        aria-labelledby={isChromeless ? undefined : titleId}
        tabIndex={-1}
        className={[styles.panel, VARIANT_CLASS[variant], isChromeless && styles.chromeless, className]
          .filter(Boolean)
          .join(" ")}
      >
        {isChromeless && <LayerDepthProvider>{children}</LayerDepthProvider>}

        {hasHandle && (
          <div className={styles.handle} aria-hidden="true" onClick={onClose}>
            <span className={styles.handleBar} />
          </div>
        )}

        {!isChromeless && (
          <header className={styles.header}>
            {!hasHeading && titleElement}
            {hasHeading && (
              <div className={styles.heading}>
                {icon && (
                  <span className={styles.icon} aria-hidden="true">
                    {icon}
                  </span>
                )}
                <div className={styles.headingText}>
                  {titleElement}
                  {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
                </div>
              </div>
            )}
            <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Fechar">
              <X size={18} aria-hidden="true" />
            </button>
          </header>
        )}

        {!isChromeless && (
          <LayerDepthProvider>
            <div className={styles.body}>{children}</div>

            {footer && <footer className={styles.footer}>{footer}</footer>}
          </LayerDepthProvider>
        )}
      </div>
    </div>,
    document.body,
  );
}
