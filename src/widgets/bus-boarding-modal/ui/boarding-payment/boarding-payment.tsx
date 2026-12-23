import { useEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";

import type { Event } from "@/entities/event";
import type { EventPassenger } from "@/entities/event-passenger";
import { PassengerPaymentsModal } from "@/features/register-payment";
import type { UserRole } from "@/shared/auth";
import { containTabKey, getFocusedElement } from "@/shared/lib";
import { LegacyThemeScope } from "@/shared/theme";

import { focusFirst } from "../../model";

type BoardingPaymentProps = Readonly<{
  event: Event;
  eventPassenger: EventPassenger;
  userRole: UserRole;
  /** Recebe o foco quando quem abriu sumiu: quitada a inscrição, a ficha perde o botão. */
  fallbackFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}>;

/**
 * O modal de pagamentos por cima do embarque. Ele não usa portal nem cuida do foco: renderizado
 * aqui dentro ficaria atrás desta tela, e o Tab andaria pelo que está coberto. O portal o põe por
 * último no documento, e o foco entra nele e volta para quem o abriu. É tela v1, e por isso fica no
 * `LegacyThemeScope`, no tema claro, até a fatia dele.
 */
export function BoardingPayment({ event, eventPassenger, userRole, fallbackFocusRef, onClose }: BoardingPaymentProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = getFocusedElement();
    const fallback = fallbackFocusRef.current;
    containerRef.current?.focus();

    return () => focusFirst(opener, fallback);
  }, [fallbackFocusRef]);

  return createPortal(
    <div
      ref={containerRef}
      tabIndex={-1}
      onKeyDown={(keyEvent) => containerRef.current && containTabKey(keyEvent, containerRef.current)}
    >
      <LegacyThemeScope>
        <PassengerPaymentsModal
          open
          onClose={onClose}
          event={event}
          eventPassenger={eventPassenger}
          userRole={userRole}
        />
      </LegacyThemeScope>
    </div>,
    document.body,
  );
}
